import Doctor, { SPECIALTIES } from '../models/Doctor.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getPage, paginated, ciExact, escapeRegex } from '../utils/helpers.js';

const PUBLIC_SELECT = '-seedKey -user';
const SORTS = { name: { name: 1 }, experience: { experienceYears: -1, name: 1 }, fee: { consultationFee: 1, name: 1 }, newest: { createdAt: -1 } };

export function doctorFilter(query, { admin = false } = {}) {
  const { specialty, city, district, q, available, day, demo, verified } = query;
  const filter = admin ? {} : { isActive: true };
  if (specialty && SPECIALTIES.includes(String(specialty))) filter.specialty = String(specialty);
  if (district) filter.district = ciExact(district);
  if (city) filter.city = new RegExp(escapeRegex(String(city).slice(0, 60)), 'i');
  if (available === 'true') filter.isAvailable = true;
  if (day && ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].includes(String(day))) filter.availableDays = String(day);
  if (verified === 'true') filter.isVerified = true;
  if (demo === 'true') filter.isDemo = true;
  if (demo === 'false') filter.isDemo = { $ne: true };
  if (q) { const rx = new RegExp(escapeRegex(String(q).slice(0, 60)), 'i'); filter.$or = [{ name: rx }, { hospitalName: rx }, { city: rx }]; }
  return filter;
}

export const listDoctors = asyncHandler(async (req, res) => {
  const pg = getPage(req.query);
  const filter = doctorFilter(req.query);
  const [docs, total] = await Promise.all([
    Doctor.find(filter).sort(SORTS[req.query.sort] || SORTS.name).skip(pg.skip).limit(pg.limit).select(PUBLIC_SELECT),
    Doctor.countDocuments(filter),
  ]);
  res.json(paginated(docs, total, pg));
});

// Options for the filter dropdowns (specialties actually present)
export const doctorFilters = asyncHandler(async (_req, res) => {
  const specialties = await Doctor.distinct('specialty', { isActive: true });
  res.json({ success: true, data: { specialties: SPECIALTIES.filter((s) => specialties.includes(s)) } });
});

export const getDoctor = asyncHandler(async (req, res) => {
  const d = await Doctor.findOne({ _id: req.params.id, isActive: true }).select(PUBLIC_SELECT);
  if (!d) throw new ApiError(404, 'Doctor not found');
  res.json({ success: true, data: d });
});

// ---- the doctor's own profile ----
export const getOwnProfile = asyncHandler(async (req, res) => {
  const d = await Doctor.findOne({ user: req.user._id }).select('-seedKey');
  if (!d) throw new ApiError(404, 'Doctor profile not found');
  res.json({ success: true, data: d });
});

export const updateOwnProfile = asyncHandler(async (req, res) => {
  const d = await Doctor.findOne({ user: req.user._id });
  if (!d) throw new ApiError(404, 'Doctor profile not found');
  Object.assign(d, req.body); // schema: only whitelisted professional fields; verification/active/demo flags cannot be set here
  await d.save();
  res.json({ success: true, data: d });
});

export const updateOwnAvailability = asyncHandler(async (req, res) => {
  const d = await Doctor.findOneAndUpdate({ user: req.user._id }, req.body, { new: true, runValidators: true });
  if (!d) throw new ApiError(404, 'Doctor profile not found');
  res.json({ success: true, data: d });
});

// ---- admin ----
export const adminListDoctors = asyncHandler(async (req, res) => {
  const pg = getPage(req.query);
  const filter = doctorFilter(req.query, { admin: true });
  if (req.query.active === 'true') filter.isActive = true;
  if (req.query.active === 'false') filter.isActive = false;
  const [docs, total] = await Promise.all([
    Doctor.find(filter).sort(SORTS[req.query.sort] || SORTS.name).skip(pg.skip).limit(pg.limit).select('-seedKey'),
    Doctor.countDocuments(filter),
  ]);
  res.json(paginated(docs, total, pg));
});
export const createDoctor = asyncHandler(async (req, res) => res.status(201).json({ success: true, data: await Doctor.create(req.body) }));
export const updateDoctor = asyncHandler(async (req, res) => {
  const d = await Doctor.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!d) throw new ApiError(404, 'Doctor not found');
  res.json({ success: true, data: d });
});
export const setDoctorVerified = asyncHandler(async (req, res) => {
  const d = await Doctor.findByIdAndUpdate(req.params.id, { isVerified: req.body.verified }, { new: true });
  if (!d) throw new ApiError(404, 'Doctor not found');
  res.json({ success: true, data: d });
});
export const setDoctorActive = asyncHandler(async (req, res) => {
  const d = await Doctor.findByIdAndUpdate(req.params.id, { isActive: req.body.active }, { new: true });
  if (!d) throw new ApiError(404, 'Doctor not found');
  res.json({ success: true, data: d });
});
export const deleteDoctor = asyncHandler(async (req, res) => {
  const d = await Doctor.findByIdAndDelete(req.params.id);
  if (!d) throw new ApiError(404, 'Doctor not found');
  res.json({ success: true, message: 'Doctor deleted' });
});
