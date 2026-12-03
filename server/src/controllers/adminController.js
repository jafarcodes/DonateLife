import User from '../models/User.js';
import Donor from '../models/Donor.js';
import BloodRequest from '../models/BloodRequest.js';
import Donation from '../models/Donation.js';
import Complaint from '../models/Complaint.js';
import Notification from '../models/Notification.js';
import Doctor from '../models/Doctor.js';
import { searchDonors } from './donorController.js';
import { DEMO_EMAILS } from '../utils/demoAccounts.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getPage, paginated, escapeRegex, ciExact } from '../utils/helpers.js';
import { notify } from '../services/notification.js';

export const dashboard = asyncHandler(async (_req, res) => {
  const [users, donors, activeRequests, fulfilled, pendingVerification, pendingDonations, pendingRequests, openComplaints, doctors, unverifiedDoctors] = await Promise.all([
    User.countDocuments(), Donor.countDocuments(), BloodRequest.countDocuments({ status: 'Active' }), BloodRequest.countDocuments({ status: 'Fulfilled' }),
    Donor.countDocuments({ verificationStatus: 'pending' }), Donation.countDocuments({ status: 'pending' }),
    BloodRequest.countDocuments({ status: { $in: ['Pending', 'Under Review'] } }), Complaint.countDocuments({ status: { $ne: 'resolved' } }),
    Doctor.countDocuments(), Doctor.countDocuments({ isVerified: false, isActive: true }),
  ]);
  res.json({ success: true, data: { users, donors, activeRequests, fulfilled, pendingVerification, pendingDonations, pendingRequests, openComplaints, doctors, unverifiedDoctors } });
});

export const listUsers = asyncHandler(async (req, res) => {
  const pg = getPage(req.query);
  const { q, role, status } = req.query;
  const filter = {};
  if (role) filter.role = String(role);
  if (status) filter.status = String(status);
  if (req.query.demo === 'true') filter.isDemo = true;
  if (req.query.demo === 'false') filter.isDemo = { $ne: true };
  if (q) { const rx = new RegExp(escapeRegex(q), 'i'); filter.$or = [{ name: rx }, { email: rx }]; }
  const [users, total] = await Promise.all([User.find(filter).sort({ createdAt: -1 }).skip(pg.skip).limit(pg.limit).lean(), User.countDocuments(filter)]);
  const donors = await Donor.find({ user: { $in: users.map((u) => u._id) } }).select('user bloodGroup city verificationStatus').lean();
  const map = Object.fromEntries(donors.map((d) => [String(d.user), d]));
  res.json(paginated(users.map(({ passwordHash, ...u }) => ({ ...u, donor: map[String(u._id)] || null })), total, pg));
});

// Verifies a donor profile, or approves a hospital account
export const verifyUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  const status = req.body.status;
  if (user.role === 'donor') {
    const donor = await Donor.findOneAndUpdate({ user: user._id }, { verificationStatus: status }, { new: true });
    if (!donor) throw new ApiError(404, 'Donor profile not found');
  } else if (user.role === 'hospital') {
    user.isApproved = status === 'verified';
    await user.save();
  } else throw new ApiError(400, 'Only donors and hospitals can be verified');
  await notify(user._id, { type: 'verification', title: `Account ${status}`, message: `Your ${user.role === 'donor' ? 'donor profile' : 'hospital account'} was ${status} by an administrator.`, link: '/dashboard', dedupeKey: `verify-result:${user._id}:${status}:${Date.now() / 3.6e6 | 0}` });
  res.json({ success: true, message: `User ${status}` });
});

export const suspendUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  if (user.role === 'admin') throw new ApiError(400, 'Administrator accounts cannot be suspended here');
  user.status = req.body.suspended ? 'suspended' : 'active';
  await user.save();
  res.json({ success: true, data: { id: user._id, status: user.status } });
});

export const listRequests = asyncHandler(async (req, res) => {
  const pg = getPage(req.query);
  const filter = {};
  if (req.query.status) filter.status = String(req.query.status);
  if (req.query.urgency) filter.urgency = String(req.query.urgency);
  if (req.query.district) filter.district = ciExact(req.query.district);
  if (req.query.demo === 'true') filter.isDemo = true;
  if (req.query.demo === 'false') filter.isDemo = { $ne: true };
  if (req.query.q) { const rx = new RegExp(escapeRegex(req.query.q), 'i'); filter.$or = [{ hospitalName: rx }, { city: rx }, { district: rx }]; }
  const [docs, total] = await Promise.all([BloodRequest.find(filter).sort({ createdAt: -1 }).skip(pg.skip).limit(pg.limit).populate('requester', 'name email role'), BloodRequest.countDocuments(filter)]);
  res.json(paginated(docs, total, pg));
});

export const listDonations = asyncHandler(async (req, res) => {
  const pg = getPage(req.query);
  const filter = req.query.status ? { status: String(req.query.status) } : {};
  const [docs, total] = await Promise.all([Donation.find(filter).sort({ createdAt: -1 }).skip(pg.skip).limit(pg.limit).populate('donor', 'name email'), Donation.countDocuments(filter)]);
  res.json(paginated(docs, total, pg));
});

export const verifyDonation = asyncHandler(async (req, res) => {
  const d = await Donation.findById(req.params.id);
  if (!d) throw new ApiError(404, 'Donation record not found');
  if (d.status !== 'pending') throw new ApiError(400, 'This record was already reviewed');
  d.status = req.body.status; d.verifiedBy = req.user._id; d.verifiedAt = new Date(); d.verificationNote = req.body.note;
  await d.save();
  if (d.status === 'verified') {
    const donor = await Donor.findOne({ user: d.donor });
    if (donor && (!donor.lastDonationDate || donor.lastDonationDate < d.donationDate)) { donor.lastDonationDate = d.donationDate; await donor.save(); }
  }
  await notify(d.donor, { type: 'donation', title: `Donation record ${d.status}`, message: `Your donation at ${d.hospitalName} was ${d.status}.${d.verificationNote ? ` Note: ${d.verificationNote}` : ''}`, link: '/dashboard', dedupeKey: `donation-result:${d._id}` });
  res.json({ success: true, data: d });
});

export const listComplaints = asyncHandler(async (req, res) => {
  const pg = getPage(req.query);
  const filter = req.query.status ? { status: String(req.query.status) } : {};
  const [docs, total] = await Promise.all([Complaint.find(filter).sort({ createdAt: -1 }).skip(pg.skip).limit(pg.limit).populate('user', 'name email'), Complaint.countDocuments(filter)]);
  res.json(paginated(docs, total, pg));
});

export const updateComplaint = asyncHandler(async (req, res) => {
  const c = await Complaint.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!c) throw new ApiError(404, 'Complaint not found');
  if (c.user && req.body.adminResponse) await notify(c.user, { type: 'system', title: 'Update on your complaint', message: req.body.adminResponse, link: '/dashboard', dedupeKey: `complaint:${c._id}:${c.status}` });
  res.json({ success: true, data: c });
});

export const monitorNotifications = asyncHandler(async (req, res) => {
  const pg = getPage(req.query);
  const [docs, total, byType] = await Promise.all([
    Notification.find().sort({ createdAt: -1 }).skip(pg.skip).limit(pg.limit).populate('user', 'name role'),
    Notification.countDocuments(),
    Notification.aggregate([{ $group: { _id: '$type', count: { $sum: 1 } } }]),
  ]);
  res.json({ ...paginated(docs, total, pg), byType });
});

const ageOf = (dob) => (dob ? Math.floor((Date.now() - new Date(dob).getTime()) / 31557600000) : null);

// Admin view of donors, filterable by district / blood group / status / demo flag
export const listDonorsAdmin = asyncHandler(async (req, res) => {
  const pg = getPage(req.query);
  const { rows, total } = await searchDonors({ query: req.query, pg, publicOnly: false });
  res.json(paginated(rows.map((d) => ({
    _id: d._id, userId: d.user._id, name: d.user.name, email: d.user.email, phone: d.user.phone, accountStatus: d.user.status,
    bloodGroup: d.bloodGroup, district: d.district, city: d.city, isAvailable: d.isAvailable, verificationStatus: d.verificationStatus,
    consentToContact: d.consentToContact, age: ageOf(d.dateOfBirth), gender: d.gender || null, lastDonationDate: d.lastDonationDate, isDemo: Boolean(d.isDemo),
  })), total, pg));
});

// Demo data management: hide/show every demo profile at once (never touches real users or the demo login accounts)
export const demoSummary = asyncHandler(async (_req, res) => {
  const [users, donors, doctors, requests, hiddenDoctors, hiddenUsers] = await Promise.all([
    User.countDocuments({ isDemo: true }), Donor.countDocuments({ isDemo: true }), Doctor.countDocuments({ isDemo: true }), BloodRequest.countDocuments({ isDemo: true }),
    Doctor.countDocuments({ isDemo: true, isActive: false }), User.countDocuments({ isDemo: true, status: 'suspended' }),
  ]);
  res.json({ success: true, data: { users, donors, doctors, requests, hiddenDoctors, hiddenUsers } });
});

export const setDemoActive = asyncHandler(async (req, res) => {
  const keep = (await User.find({ email: { $in: DEMO_EMAILS } }).select('_id')).map((u) => u._id);
  const [u, d] = await Promise.all([
    User.updateMany({ isDemo: true, _id: { $nin: keep } }, { status: req.body.active ? 'active' : 'suspended' }),
    Doctor.updateMany({ isDemo: true, user: { $nin: keep } }, { isActive: req.body.active }),
  ]);
  res.json({ success: true, data: { usersUpdated: u.modifiedCount, doctorsUpdated: d.modifiedCount } });
});
