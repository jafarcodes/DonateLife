import User from '../models/User.js';
import cloudinary, { cloudinaryConfigured } from '../config/cloudinary.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { userView } from './authController.js';

export const getProfile = asyncHandler(async (req, res) => res.json({ success: true, data: userView(req.user) }));

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, notificationPrefs } = req.body;
  if (name) req.user.name = name;
  if (phone) req.user.phone = phone;
  if (notificationPrefs) req.user.notificationPrefs = { ...req.user.notificationPrefs.toObject(), ...notificationPrefs };
  await req.user.save();
  res.json({ success: true, data: userView(req.user) });
});

export const uploadPhotoHandler = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'No image uploaded');
  if (!cloudinaryConfigured) throw new ApiError(503, 'Image uploads are not configured on this server');
  const url = await new Promise((resolve, reject) => {
    cloudinary.uploader.upload_stream({ folder: 'donatelife/profiles', transformation: [{ width: 400, height: 400, crop: 'fill' }] }, (err, r) => (err ? reject(err) : resolve(r.secure_url))).end(req.file.buffer);
  });
  req.user.photoUrl = url;
  await req.user.save();
  res.json({ success: true, data: userView(req.user) });
});
