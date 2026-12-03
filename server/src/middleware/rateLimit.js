import rateLimit from 'express-rate-limit';

const json = (message) => ({ success: false, message });
export const apiLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 400, standardHeaders: true, legacyHeaders: false, message: json('Too many requests, please try again later') });
export const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30, standardHeaders: true, legacyHeaders: false, message: json('Too many attempts, please try again in 15 minutes') });
