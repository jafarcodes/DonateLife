import { ApiError } from '../utils/ApiError.js';
import { isProd } from '../config/env.js';

export const notFound = (req, _res, next) => next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));

export function errorHandler(err, _req, res, _next) {
  let status = err.status || 500;
  let message = err.message || 'Server error';
  if (err.name === 'ValidationError') { status = 400; message = Object.values(err.errors).map((e) => e.message).join(', '); }
  if (err.name === 'CastError') { status = 400; message = 'Invalid identifier'; }
  if (err.code === 11000) { status = 409; message = 'A record with this value already exists'; }
  if (err.name === 'MulterError') { status = 400; message = err.message; }
  if (status >= 500) { console.error(err); if (isProd) message = 'Something went wrong'; }
  res.status(status).json({ success: false, message, ...(err.details ? { details: err.details } : {}) });
}
