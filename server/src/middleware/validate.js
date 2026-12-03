import { ApiError } from '../utils/ApiError.js';

export const validate = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    const details = result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
    return next(new ApiError(400, details[0]?.message || 'Validation failed', details));
  }
  req[source] = result.data;
  next();
};

// Strips MongoDB operator keys ($ne, $gt, ...) from user input to block NoSQL injection
export function sanitize(req, _res, next) {
  const clean = (obj) => {
    if (!obj || typeof obj !== 'object') return;
    for (const key of Object.keys(obj)) {
      if (key.startsWith('$') || key.includes('.')) delete obj[key];
      else clean(obj[key]);
    }
  };
  clean(req.body);
  clean(req.query);
  clean(req.params);
  next();
}
