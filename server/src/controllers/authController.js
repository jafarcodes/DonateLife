import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Donor from '../models/Donor.js';
import Doctor from '../models/Doctor.js';
import PasswordResetToken from '../models/PasswordResetToken.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { signToken, sha256, roundCoord } from '../utils/helpers.js';
import { geocodePlace } from '../services/geocode.js';
import { sendEmail } from '../services/email.js';
import { env } from '../config/env.js';
import { DEMO_ACCOUNTS, demoAccessOk, demoEnabled, demoRolesAvailable } from '../utils/demoAccounts.js';

export const userView = (u) => ({ id: u._id, name: u.name, email: u.email, phone: u.phone, role: u.role, status: u.status, isApproved: u.isApproved, isDemo: Boolean(u.isDemo), photoUrl: u.photoUrl, notificationPrefs: u.notificationPrefs, createdAt: u.createdAt });

export async function buildDonorDoc(userId, d) {
  const { lat, lng, ...rest } = d;
  let location = lat != null && lng != null ? { lat: roundCoord(lat), lng: roundCoord(lng) } : undefined;
  if (!location) location = await geocodePlace(d);
  return { ...rest, user: userId, ...(location ? { location } : {}) };
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, phone, password, role, donor, doctor } = req.body;
  if (await User.exists({ email })) throw new ApiError(409, 'An account with this email already exists');
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ name, email, phone, passwordHash, role, isApproved: role !== 'hospital' });
  try {
    if (role === 'donor') await Donor.create(await buildDonorDoc(user._id, donor));
    if (role === 'doctor') await Doctor.create({ ...doctor, user: user._id, name: /^dr\.?\s/i.test(name) ? name : `Dr. ${name}` });
  } catch (e) { await User.deleteOne({ _id: user._id }); throw e; }
  res.status(201).json({ success: true, data: { token: signToken(user), user: userView(user) } });
});

export const login = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select('+passwordHash');
  const ok = user && (await bcrypt.compare(req.body.password, user.passwordHash));
  if (!ok) throw new ApiError(401, 'Invalid email or password');
  if (user.status === 'suspended') throw new ApiError(403, 'Your account has been suspended. Contact support.');
  if (!demoAccessOk(user)) throw new ApiError(403, 'Demo accounts are disabled in production');
  res.json({ success: true, data: { token: signToken(user), user: userView(user) } });
});

// JWTs are stateless; the client discards the token. Endpoint exists for a consistent API and future token blacklisting.
export const logout = (_req, res) => res.json({ success: true, message: 'Logged out' });

export const me = asyncHandler(async (req, res) => {
  const donor = req.user.role === 'donor' ? await Donor.findOne({ user: req.user._id }).select('+dateOfBirth +gender +address') : null;
  const doctor = req.user.role === 'doctor' ? await Doctor.findOne({ user: req.user._id }).select('-seedKey') : null;
  res.json({ success: true, data: { user: userView(req.user), donor, doctor } });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const generic = { success: true, message: 'If an account exists for that email, a reset link has been sent.' };
  const user = await User.findOne({ email: req.body.email });
  if (!user || user.status !== 'active') return res.json(generic);
  await PasswordResetToken.deleteMany({ user: user._id });
  const token = crypto.randomBytes(32).toString('hex');
  await PasswordResetToken.create({ user: user._id, tokenHash: sha256(token), expiresAt: new Date(Date.now() + 30 * 60 * 1000) });
  await sendEmail({ to: user.email, subject: 'DonateLife password reset', text: `Reset your password (valid for 30 minutes):\n${env.clientUrls[0]}/reset-password?token=${token}\n\nIf you did not request this, ignore this email.` });
  res.json(generic);
});

export const resetPassword = asyncHandler(async (req, res) => {
  const record = await PasswordResetToken.findOne({ tokenHash: sha256(req.body.token), expiresAt: { $gt: new Date() } });
  if (!record) throw new ApiError(400, 'Reset link is invalid or has expired');
  await User.updateOne({ _id: record.user }, { passwordHash: await bcrypt.hash(req.body.password, 12) });
  await PasswordResetToken.deleteMany({ user: record.user });
  res.json({ success: true, message: 'Password updated. You can now log in.' });
});

// ---- demo login (development / explicitly-enabled demo only; the demo admin never works in production) ----
export const demoStatus = (_req, res) => res.json({ success: true, data: { enabled: demoEnabled(), roles: demoEnabled() ? demoRolesAvailable() : [] } });

export const demoLogin = asyncHandler(async (req, res) => {
  const account = DEMO_ACCOUNTS[req.body.role];
  if (!demoEnabled() || !demoRolesAvailable().includes(req.body.role)) throw new ApiError(404, 'Demo login is not available');
  const user = await User.findOne({ email: account.email, isDemo: true });
  if (!user) throw new ApiError(404, 'Demo accounts are not set up yet. Run: npm run seed');
  if (user.status === 'suspended') throw new ApiError(403, 'This demo account is suspended');
  res.json({ success: true, data: { token: signToken(user), user: userView(user) } });
});
