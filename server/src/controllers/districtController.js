import Donor from '../models/Donor.js';
import Doctor from '../models/Doctor.js';
import BloodRequest from '../models/BloodRequest.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { DISTRICTS, districtSlug } from '../utils/districts.js';
import { startOfToday } from '../utils/helpers.js';

const toMap = (rows) => Object.fromEntries(rows.map((r) => [r._id, r]));

// Public: how many listed donors/doctors each of the 38 districts has (live from MongoDB)
export const districtOverview = asyncHandler(async (_req, res) => {
  const [donors, doctors] = await Promise.all([
    Donor.aggregate([
      { $match: { consentToContact: true } },
      { $lookup: { from: 'users', localField: 'user', foreignField: '_id', as: 'u', pipeline: [{ $project: { status: 1 } }] } },
      { $match: { 'u.status': 'active' } },
      { $group: { _id: '$district', donors: { $sum: 1 }, availableDonors: { $sum: { $cond: ['$isAvailable', 1, 0] } } } },
    ]),
    Doctor.aggregate([{ $match: { isActive: true } }, { $group: { _id: '$district', doctors: { $sum: 1 } } }]),
  ]);
  const dm = toMap(donors); const cm = toMap(doctors);
  res.json({ success: true, data: DISTRICTS.map((name) => ({ name, slug: districtSlug(name), donors: dm[name]?.donors || 0, availableDonors: dm[name]?.availableDonors || 0, doctors: cm[name]?.doctors || 0 })) });
});

// Admin: full totals (including non-listed profiles) split into demo vs real
export const adminDistrictStats = asyncHandler(async (_req, res) => {
  const [donors, doctors, requests] = await Promise.all([
    Donor.aggregate([{ $group: { _id: '$district', total: { $sum: 1 }, demo: { $sum: { $cond: ['$isDemo', 1, 0] } } } }]),
    Doctor.aggregate([{ $group: { _id: '$district', total: { $sum: 1 }, demo: { $sum: { $cond: ['$isDemo', 1, 0] } }, active: { $sum: { $cond: ['$isActive', 1, 0] } } } }]),
    BloodRequest.aggregate([{ $match: { status: 'Active', requiredDate: { $gte: startOfToday() } } }, { $group: { _id: '$district', n: { $sum: 1 } } }]),
  ]);
  const dm = toMap(donors); const cm = toMap(doctors); const rm = toMap(requests);
  res.json({ success: true, data: DISTRICTS.map((name) => ({
    name,
    donors: dm[name]?.total || 0, demoDonors: dm[name]?.demo || 0, realDonors: (dm[name]?.total || 0) - (dm[name]?.demo || 0),
    doctors: cm[name]?.total || 0, demoDoctors: cm[name]?.demo || 0, realDoctors: (cm[name]?.total || 0) - (cm[name]?.demo || 0), activeDoctors: cm[name]?.active || 0,
    activeRequests: rm[name]?.n || 0,
  })) });
});
