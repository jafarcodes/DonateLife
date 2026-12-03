import { asyncHandler } from '../utils/asyncHandler.js';
import { findMatchingDonors } from '../services/matching.js';

export const matchDonors = asyncHandler(async (req, res) => {
  const data = await findMatchingDonors(req.query);
  res.json({ success: true, data, disclaimer: 'These are potential donors only. Medical suitability must be confirmed by qualified healthcare professionals.' });
});
