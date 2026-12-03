import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { demoAccessOk } from '../utils/demoAccounts.js';
import { asyncHandler } from '../utils/asyncHandler.js';

async function resolveUser(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  try {
    const payload = jwt.verify(header.slice(7), env.jwtSecret);
    const user = await User.findById(payload.id);
    return user;
  } catch {
    return null;
  }
}

export const protect = asyncHandler(async (req, _res, next) => {
  const user = await resolveUser(req);
  if (!user) throw new ApiError(401, 'Authentication required');
  if (user.status === 'suspended') throw new ApiError(403, 'Your account has been suspended');
  if (!demoAccessOk(user)) throw new ApiError(403, 'Demo accounts are disabled in production');
  req.user = user;
  next();
});

export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const user = await resolveUser(req);
  if (user && user.status === 'active') req.user = user;
  next();
});

export const authorize = (...roles) => (req, _res, next) => {
  if (!req.user || !roles.includes(req.user.role)) return next(new ApiError(403, 'You do not have permission to perform this action'));
  next();
};
