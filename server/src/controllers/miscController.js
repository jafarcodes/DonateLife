import Hospital from '../models/Hospital.js';
import Complaint from '../models/Complaint.js';
import User from '../models/User.js';
import Donor from '../models/Donor.js';
import BloodRequest from '../models/BloodRequest.js';
import Donation from '../models/Donation.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { roundCoord, ciExact } from '../utils/helpers.js';
import { notifyAdmins } from '../services/notification.js';

export const publicStats = asyncHandler(async (_req, res) => {
  const [donors, availableDonors, fulfilled, activeRequests, hospitals, verifiedDonations] = await Promise.all([
    Donor.countDocuments({ consentToContact: true }), Donor.countDocuments({ consentToContact: true, isAvailable: true }),
    BloodRequest.countDocuments({ status: 'Fulfilled' }), BloodRequest.countDocuments({ status: 'Active' }),
    Hospital.countDocuments({ isActive: true }), Donation.countDocuments({ status: 'verified' }),
  ]);
  res.json({ success: true, data: { donors, availableDonors, fulfilled, activeRequests, hospitals, verifiedDonations } });
});

const hospitalDoc = ({ lat, lng, ...rest }) => ({ ...rest, ...(lat != null && lng != null ? { location: { lat, lng } } : {}) });
export const listHospitals = asyncHandler(async (req, res) => {
  const filter = { isActive: true };
  if (req.query.city) filter.city = ciExact(req.query.city);
  if (req.query.district) filter.district = ciExact(req.query.district);
  res.json({ success: true, data: await Hospital.find(filter).sort({ name: 1 }).limit(200) });
});
export const adminListHospitals = asyncHandler(async (_req, res) => res.json({ success: true, data: await Hospital.find().sort({ name: 1 }).limit(300) }));
export const createHospital = asyncHandler(async (req, res) => res.status(201).json({ success: true, data: await Hospital.create(hospitalDoc(req.body)) }));
export const updateHospital = asyncHandler(async (req, res) => {
  const h = await Hospital.findByIdAndUpdate(req.params.id, hospitalDoc(req.body), { new: true, runValidators: true });
  if (!h) throw new ApiError(404, 'Hospital not found');
  res.json({ success: true, data: h });
});
export const deleteHospital = asyncHandler(async (req, res) => {
  const h = await Hospital.findByIdAndDelete(req.params.id);
  if (!h) throw new ApiError(404, 'Hospital not found');
  res.json({ success: true, message: 'Hospital deleted' });
});

export const createComplaint = asyncHandler(async (req, res) => {
  const c = await Complaint.create({ ...req.body, user: req.user._id, name: req.user.name, email: req.user.email });
  await notifyAdmins({ type: 'system', title: 'New complaint', message: c.subject, link: '/dashboard', dedupeKey: `complaint-new:${c._id}` });
  res.status(201).json({ success: true, data: c });
});
export const contactForm = asyncHandler(async (req, res) => {
  await Complaint.create({ ...req.body, category: 'contact' });
  res.status(201).json({ success: true, message: 'Thanks! We have received your message.' });
});
