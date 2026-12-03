import User from '../models/User.js';
import Donor from '../models/Donor.js';
import BloodRequest from '../models/BloodRequest.js';
import Donation from '../models/Donation.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const overview = asyncHandler(async (_req, res) => {
  const since = new Date(); since.setMonth(since.getMonth() - 5); since.setDate(1); since.setHours(0, 0, 0, 0);
  const [donorsByGroup, requestsByStatus, requestsByUrgency, monthly, usersByRole, verifiedDonations] = await Promise.all([
    Donor.aggregate([{ $group: { _id: '$bloodGroup', count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
    BloodRequest.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    BloodRequest.aggregate([{ $group: { _id: '$urgency', count: { $sum: 1 } } }]),
    BloodRequest.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: { y: { $year: '$createdAt' }, m: { $month: '$createdAt' } }, requests: { $sum: 1 } } }, { $sort: { '_id.y': 1, '_id.m': 1 } }]),
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
    Donation.countDocuments({ status: 'verified' }),
  ]);
  res.json({ success: true, data: {
    donorsByGroup: donorsByGroup.map((d) => ({ name: d._id, value: d.count })),
    requestsByStatus: requestsByStatus.map((d) => ({ name: d._id, value: d.count })),
    requestsByUrgency: requestsByUrgency.map((d) => ({ name: d._id, value: d.count })),
    usersByRole: usersByRole.map((d) => ({ name: d._id, value: d.count })),
    monthlyRequests: monthly.map((d) => ({ name: `${d._id.y}-${String(d._id.m).padStart(2, '0')}`, requests: d.requests })),
    verifiedDonations,
  } });
});
