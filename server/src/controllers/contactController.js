import ContactRequest from '../models/ContactRequest.js';
import Donor from '../models/Donor.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { notify } from '../services/notification.js';

// Seeker -> donor contact request. Nothing is sent to the donor's phone/email; they decide whether to accept.
export const createContactRequest = asyncHandler(async (req, res) => {
  const donor = await Donor.findOne({ _id: req.body.donorId, consentToContact: true });
  if (!donor) throw new ApiError(404, 'Donor not found or not accepting contact');
  if (String(donor.user) === String(req.user._id)) throw new ApiError(400, 'You cannot contact yourself');
  const exists = await ContactRequest.findOne({ seeker: req.user._id, donor: donor.user, request: req.body.requestId });
  if (exists) throw new ApiError(409, 'You have already sent a contact request to this donor');
  const cr = await ContactRequest.create({ seeker: req.user._id, donor: donor.user, request: req.body.requestId, initiatedBy: 'seeker', message: req.body.message });
  await notify(donor.user, { type: 'contact_request', title: 'Someone would like to contact you', message: `${req.user.name} sent you a contact request for a blood donation. You can accept or decline from your dashboard.`, link: '/dashboard', dedupeKey: `contact:${cr._id}` });
  res.status(201).json({ success: true, data: cr });
});

export const listContactRequests = asyncHandler(async (req, res) => {
  const asDonor = req.user.role === 'donor';
  const docs = await ContactRequest.find(asDonor ? { donor: req.user._id } : { seeker: req.user._id })
    .sort({ createdAt: -1 }).limit(50)
    .populate('seeker', 'name').populate('donor', 'name phone email').populate('request', 'bloodGroup hospitalName city').lean();
  const donors = asDonor ? [] : await Donor.find({ user: { $in: docs.map((d) => d.donor?._id) } }).select('user bloodGroup showPhone').lean();
  const byUser = Object.fromEntries(donors.map((d) => [String(d.user), d]));
  const data = docs.map((d) => {
    if (asDonor) return { ...d, seeker: { name: d.seeker?.name } , donor: undefined };
    const accepted = d.status === 'accepted';
    const dp = byUser[String(d.donor?._id)];
    // contact details are revealed only after the donor accepted/initiated
    return { ...d, donor: { name: d.donor?.name, bloodGroup: dp?.bloodGroup, ...(accepted ? { phone: d.donor?.phone, email: d.donor?.email } : {}) } };
  });
  res.json({ success: true, data });
});

export const decideContactRequest = asyncHandler(async (req, res) => {
  const cr = await ContactRequest.findOne({ _id: req.params.id, donor: req.user._id });
  if (!cr) throw new ApiError(404, 'Contact request not found');
  if (cr.status !== 'pending') throw new ApiError(400, 'Already answered');
  cr.status = req.body.status;
  await cr.save();
  await notify(cr.seeker, { type: 'contact_request', title: `Contact request ${cr.status}`, message: cr.status === 'accepted' ? `${req.user.name} accepted. Their contact details are now visible in your dashboard.` : `${req.user.name} is unable to help right now.`, link: '/dashboard', dedupeKey: `contact-decision:${cr._id}` });
  res.json({ success: true, data: cr });
});
