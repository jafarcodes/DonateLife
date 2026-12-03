import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export const signToken = (user) => jwt.sign({ id: user._id, role: user.role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
export const sha256 = (v) => crypto.createHash('sha256').update(v).digest('hex');
export const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const ciExact = (s) => new RegExp(`^${escapeRegex(String(s).trim())}$`, 'i');

export function getPage(query) {
  const page = Math.max(parseInt(query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit) || 10, 1), 50);
  return { page, limit, skip: (page - 1) * limit };
}
export const paginated = (data, total, { page, limit }) => ({
  success: true,
  data,
  pagination: { page, limit, total, pages: Math.max(Math.ceil(total / limit), 1) },
});

// Privacy: public coordinates are rounded to 2 decimals (~1 km). Exact addresses are never stored.
export const roundCoord = (n) => (typeof n === 'number' && Number.isFinite(n) ? Math.round(n * 100) / 100 : undefined);

export function distanceKm(a, b) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}
export const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
