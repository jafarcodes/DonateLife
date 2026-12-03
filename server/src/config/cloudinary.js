import { v2 as cloudinary } from 'cloudinary';
import { env } from './env.js';

export const cloudinaryConfigured = Boolean(env.cloudinary.cloud_name && env.cloudinary.api_key && env.cloudinary.api_secret);
if (cloudinaryConfigured) cloudinary.config({ ...env.cloudinary, secure: true });
export default cloudinary;
