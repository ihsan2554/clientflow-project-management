const jwt = require('jsonwebtoken');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const { query } = require('../config/db');

/**
 * Verify the Bearer token and attach req.user (fresh from DB).
 */
async function authenticate(req, _res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) throw ApiError.unauthorized('Missing authentication token');

    let payload;
    try {
      payload = jwt.verify(token, env.jwt.secret);
    } catch (_e) {
      throw ApiError.unauthorized('Invalid or expired token');
    }

    const rows = await query(
      'SELECT id, name, email, role, department, phone, status, avatar_url, created_at FROM users WHERE id = ? LIMIT 1',
      [payload.sub]
    );
    if (!rows.length) throw ApiError.unauthorized('User no longer exists');
    if (rows[0].status !== 'active') throw ApiError.forbidden('Your account is inactive');

    req.user = rows[0];
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Restrict a route to one or more roles.
 * @param  {...('admin'|'manager'|'member')} roles
 */
function authorize(...roles) {
  return (req, _res, next) => {
    if (!req.user) return next(ApiError.unauthorized());
    if (roles.length && !roles.includes(req.user.role)) {
      return next(ApiError.forbidden());
    }
    next();
  };
}

module.exports = { authenticate, authorize };
