import Donation from '../models/Donation.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getPage, paginated } from '../utils/helpers.js';
import { notifyAdmins } from '../services/notification.js';

// Donor self-reports a donation. It stays "pending" until an administrator verifies it.
export const createDonation = asyncHandler(async (req, res) => {
  const d = await Donation.create({ donor: req.user._id, hospitalName: req.body.hospitalName, donationDate: req.body.donationDate, request: req.body.requestId });
  await notifyAdmins({ type: 'donation', title: 'Donation record awaiting verification', message: `${req.user.name} recorded a donation at ${d.hospitalName}.`, link: '/dashboard', dedupeKey: `donation:${d._id}` });
  res.status(201).json({ success: true, data: d });
});

export const donationHistory = asyncHandler(async (req, res) => {
  const pg = getPage(req.query);
  const filter = { donor: req.user._id };
  const [docs, total] = await Promise.all([Donation.find(filter).sort({ donationDate: -1 }).skip(pg.skip).limit(pg.limit), Donation.countDocuments(filter)]);
  res.json(paginated(docs, total, pg));
});
