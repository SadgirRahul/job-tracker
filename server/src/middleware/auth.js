const User = require('../models/User');
const AppError = require('../utils/AppError');
const { verifyToken } = require('../utils/token');

// Protects a route: requires "Authorization: Bearer <token>" and sets req.user.
async function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    throw new AppError(401, 'Please log in');
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    throw new AppError(401, 'Your session is invalid or has expired. Please log in again');
  }

  // The token can still be valid after the account has been deleted.
  const user = await User.findById(payload.id);
  if (!user) {
    throw new AppError(401, 'Please log in');
  }

  req.user = user;
  next();
}

module.exports = requireAuth;
