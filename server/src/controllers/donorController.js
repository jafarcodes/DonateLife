import Donor from '../models/Donor.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getPage, paginated, ciExact, escapeRegex, roundCoord } from '../utils/helpers.js';
import { toPublicDonor } from '../services/matching.js';
import { buildDonorDoc } from './authController.js';
import { geocodePlace } from '../services/geocode.js';
import { notifyAdmins } from '../services/notification.js';

export const createProfile = asyncHandler(async (req, res) => {
  if (await Donor.exists({ user: req.user._id })) throw new ApiError(409, 'Donor profile already exists');
  const donor = await Donor.create(await buildDonorDoc(req.user._id, req.body));
  res.status(201).json({ success: true, data: donor });
});

export const getOwnProfile = asyncHandler(async (req, res) => {
  const donor = await Donor.findOne({ user: req.user._id }).select('+dateOfBirth +gender +address');
  if (!donor) throw new ApiError(404, 'Donor profile not found');
  res.json({ success: true, data: donor });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const donor = await Donor.findOne({ user: req.user._id });
  if (!donor) throw new ApiError(404, 'Donor profile not found');
  const { lat, lng, ...body } = req.body;
  const placeChanged = ['city', 'district', 'state'].some((k) => body[k] && body[k] !== donor[k]);
  Object.assign(donor, body);
  if (lat != null && lng != null) donor.location = { lat: roundCoord(lat), lng: roundCoord(lng) };
  else if (placeChanged) donor.location = await geocodePlace(donor); // re-geocode only when the place changed
  if (placeChanged && donor.verificationStatus === 'verified') donor.verificationStatus = 'pending';
  await donor.save();
  res.json({ success: true, data: donor });
});

export const setAvailability = asyncHandler(async (req, res) => {
  const donor = await Donor.findOneAndUpdate({ user: req.user._id }, { isAvailable: req.body.isAvailable }, { new: true });
  if (!donor) throw new ApiError(404, 'Donor profile not found');
  res.json({ success: true, data: donor });
});

export const requestVerification = asyncHandler(async (req, res) => {
  const donor = await Donor.findOne({ user: req.user._id });
  if (!donor) throw new ApiError(404, 'Donor profile not found');
  if (donor.verificationStatus === 'verified') throw new ApiError(400, 'Profile is already verified');
  donor.verificationStatus = 'pending';
  await donor.save();
  await notifyAdmins({ type: 'verification', title: 'Donor verification requested', message: `${req.user.name} requested donor verification.`, link: '/dashboard', dedupeKey: `verify:${donor._id}:${Date.now() / 3.6e6 | 0}` });
  res.json({ success: true, data: donor });
});

const SORTS = {
  newest: { 'donor.updatedAt': -1 },
  name: { 'user.name': 1 },
  lastDonation: { 'donor.lastDonationDate': 1, 'user.name': 1 }, // longest since last donation first; people who never donated first
};

/**
 * Shared search pipeline for the public directory and the admin list.
 * Filters: district, bloodGroup, city (partial), availability, verified, name (partial). Sorting + pagination via $facet.
 */
export async function searchDonors({ query, pg, publicOnly }) {
  const { bloodGroup, city, district, available, verified, q, sort, demo, verification } = query;
  const match = {};
  if (publicOnly) match.consentToContact = true;
  if (bloodGroup) match.bloodGroup = String(bloodGroup);
  if (district) match.district = ciExact(district);
  if (city) match.city = new RegExp(escapeRegex(String(city).slice(0, 60)), 'i');
  if (available === 'true') match.isAvailable = true;
  if (verified === 'true') match.verificationStatus = 'verified';
  if (verification) match.verificationStatus = String(verification);
  if (demo === 'true') match.isDemo = true;
  if (demo === 'false') match.isDemo = { $ne: true };

  const userMatch = publicOnly ? { 'user.status': 'active' } : {};
  if (q) { const rx = new RegExp(escapeRegex(String(q).slice(0, 60)), 'i'); userMatch.$or = [{ 'user.name': rx }, ...(publicOnly ? [] : [{ 'user.email': rx }]), { city: rx }]; }
  if (query.status && !publicOnly) userMatch['user.status'] = String(query.status);

  const userFields = publicOnly ? { name: 1, photoUrl: 1, status: 1 } : { name: 1, email: 1, phone: 1, photoUrl: 1, status: 1, isDemo: 1 };
  const [out] = await Donor.aggregate([
    { $match: match },
    { $lookup: { from: 'users', localField: 'user', foreignField: '_id', as: 'user', pipeline: [{ $project: userFields }] } },
    { $unwind: '$user' },
    { $match: userMatch },
    { $addFields: { donor: '$$ROOT' } },
    { $sort: SORTS[sort] || SORTS.newest },
    { $facet: { rows: [{ $skip: pg.skip }, { $limit: pg.limit }, { $replaceRoot: { newRoot: '$donor' } }], total: [{ $count: 'n' }] } },
  ]);
  return { rows: out.rows, total: out.total[0]?.n || 0 };
}

// Public directory: only donors who consented to be contacted. No phone/email/DOB/age/gender/address is ever returned here.
export const listDonors = asyncHandler(async (req, res) => {
  const pg = getPage(req.query);
  const { rows, total } = await searchDonors({ query: req.query, pg, publicOnly: true });
  res.json(paginated(rows.map(toPublicDonor), total, pg));
});

export const getDonor = asyncHandler(async (req, res) => {
  const d = await Donor.findOne({ _id: req.params.id, consentToContact: true }).populate({ path: 'user', match: { status: 'active' }, select: 'name photoUrl' }).lean();
  if (!d || !d.user) throw new ApiError(404, 'Donor not found');
  res.json({ success: true, data: toPublicDonor(d) });
});
