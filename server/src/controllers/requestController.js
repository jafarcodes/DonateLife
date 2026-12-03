import BloodRequest from '../models/BloodRequest.js';
import ContactRequest from '../models/ContactRequest.js';
import Donor from '../models/Donor.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getPage, paginated, ciExact, startOfToday } from '../utils/helpers.js';
import { notify } from '../services/notification.js';
import { geocodePlace } from '../services/geocode.js';

const isOwnerOrAdmin = (req, r) => req.user && (req.user.role === 'admin' || String(r.requester) === String(req.user._id));

function publicView(r, { full = false } = {}) {
  const o = r.toObject ? r.toObject() : r;
  const { contactPhone, contactName, patientRef, adminNote, ...rest } = o;
  return full ? o : rest;
}

async function notifyMatchingDonors(request) {
  const donors = await Donor.find({ bloodGroup: request.bloodGroup, isAvailable: true, verificationStatus: 'verified', consentToContact: true, district: ciExact(request.district) }).limit(200).select('user');
  await Promise.all(donors.map((d) => notify(d.user, {
    type: 'new_request',
    title: `${request.urgency === 'Emergency' ? 'Emergency: ' : ''}${request.bloodGroup} blood needed in ${request.city}`,
    message: `${request.unitsRequested} unit(s) requested at ${request.hospitalName} by ${new Date(request.requiredDate).toDateString()}. Respond only if you choose to; a medical professional will confirm suitability.`,
    link: `/requests/${request._id}`,
    dedupeKey: `request:${request._id}:active`,
  })));
}

export const createRequest = asyncHandler(async (req, res) => {
  const u = req.user;
  const trusted = u.role === 'admin' || (u.role === 'hospital' && u.isApproved);
  const location = await geocodePlace(req.body);
  const doc = await BloodRequest.create({ ...req.body, requester: u._id, location, status: trusted ? 'Active' : 'Pending' });
  if (doc.status === 'Active') await notifyMatchingDonors(doc);
  res.status(201).json({ success: true, data: doc });
});

export const listRequests = asyncHandler(async (req, res) => {
  const pg = getPage(req.query);
  const { bloodGroup, city, district, urgency, emergency, mine } = req.query;
  const filter = {};
  if (mine === 'true') {
    if (!req.user) throw new ApiError(401, 'Authentication required');
    filter.requester = req.user._id;
  } else {
    filter.status = 'Active';
    filter.requiredDate = { $gte: startOfToday() }; // expired requests drop off the public board automatically
  }
  if (bloodGroup) filter.bloodGroup = String(bloodGroup);
  if (city) filter.city = ciExact(city);
  if (district) filter.district = ciExact(district);
  if (urgency) filter.urgency = String(urgency);
  if (emergency === 'true') filter.urgency = 'Emergency';
  const [docs, total] = await Promise.all([
    BloodRequest.find(filter).sort({ urgency: -1, requiredDate: 1, createdAt: -1 }).skip(pg.skip).limit(pg.limit),
    BloodRequest.countDocuments(filter),
  ]);
  res.json(paginated(docs.map((d) => publicView(d, { full: mine === 'true' })), total, pg));
});

export const getRequest = asyncHandler(async (req, res) => {
  const r = await BloodRequest.findById(req.params.id);
  if (!r) throw new ApiError(404, 'Request not found');
  const owner = isOwnerOrAdmin(req, r);
  if (r.status !== 'Active' && !owner) throw new ApiError(404, 'Request not found');
  let full = owner;
  if (!full && req.user?.role === 'donor') full = Boolean(await ContactRequest.exists({ request: r._id, donor: req.user._id, initiatedBy: 'donor' })); // contact shown only after the donor opts in
  res.json({ success: true, data: publicView(r, { full }) });
});

export const updateRequest = asyncHandler(async (req, res) => {
  const r = await BloodRequest.findById(req.params.id);
  if (!r) throw new ApiError(404, 'Request not found');
  if (!isOwnerOrAdmin(req, r)) throw new ApiError(403, 'You can only edit your own requests');
  if (req.user.role !== 'admin' && !['Pending', 'Under Review'].includes(r.status)) throw new ApiError(400, 'Only pending requests can be edited');
  Object.assign(r, req.body);
  if (['city', 'district', 'state'].some((k) => req.body[k])) r.location = (await geocodePlace(r)) || r.location;
  await r.save();
  res.json({ success: true, data: r });
});

const OWNER_TRANSITIONS = { Pending: ['Cancelled'], 'Under Review': ['Cancelled'], Active: ['Fulfilled', 'Cancelled'] };

export const updateStatus = asyncHandler(async (req, res) => {
  const r = await BloodRequest.findById(req.params.id);
  if (!r) throw new ApiError(404, 'Request not found');
  const admin = req.user.role === 'admin';
  if (!admin) {
    if (!isOwnerOrAdmin(req, r)) throw new ApiError(403, 'Not allowed');
    if (!OWNER_TRANSITIONS[r.status]?.includes(req.body.status)) throw new ApiError(400, `Cannot change status from ${r.status} to ${req.body.status}`);
  }
  const wasActive = r.status === 'Active';
  r.status = req.body.status;
  if (admin && req.body.adminNote !== undefined) r.adminNote = req.body.adminNote;
  await r.save();
  if (r.status === 'Active' && !wasActive) await notifyMatchingDonors(r);
  if (String(r.requester) !== String(req.user._id)) {
    await notify(r.requester, { type: 'status_update', title: `Request ${r.status}`, message: `Your ${r.bloodGroup} request at ${r.hospitalName} is now "${r.status}".${r.adminNote ? ` Note: ${r.adminNote}` : ''}`, link: '/dashboard', dedupeKey: `status:${r._id}:${r.status}` });
  }
  res.json({ success: true, data: r });
});

export const deleteRequest = asyncHandler(async (req, res) => {
  const r = await BloodRequest.findById(req.params.id);
  if (!r) throw new ApiError(404, 'Request not found');
  if (!isOwnerOrAdmin(req, r)) throw new ApiError(403, 'Not allowed');
  if (req.user.role !== 'admin' && !['Pending', 'Cancelled', 'Rejected'].includes(r.status)) throw new ApiError(400, 'Cancel the request before deleting it');
  await r.deleteOne();
  res.json({ success: true, message: 'Request deleted' });
});

// A donor voluntarily responds; this shares their contact with the requester but does NOT mark any donation complete.
export const respondToRequest = asyncHandler(async (req, res) => {
  const r = await BloodRequest.findById(req.params.id);
  if (!r || r.status !== 'Active') throw new ApiError(404, 'Request is not active');
  const donor = await Donor.findOne({ user: req.user._id });
  if (!donor) throw new ApiError(400, 'Create your donor profile first');
  const existing = await ContactRequest.findOne({ seeker: r.requester, donor: req.user._id, request: r._id });
  if (existing) throw new ApiError(409, 'You already responded to this request');
  const cr = await ContactRequest.create({ seeker: r.requester, donor: req.user._id, request: r._id, initiatedBy: 'donor', status: 'accepted', message: req.body.message });
  await notify(r.requester, { type: 'donation_response', title: 'A donor responded to your request', message: `${req.user.name} (${donor.bloodGroup}) is willing to help. Open your dashboard to see their contact details. Hospital staff must confirm suitability.`, link: '/dashboard', dedupeKey: `response:${r._id}:${req.user._id}` });
  res.status(201).json({ success: true, data: cr, requestContact: { contactName: r.contactName, contactPhone: r.contactPhone } });
});
