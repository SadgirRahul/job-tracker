const jwt = require('jsonwebtoken');

// The token only holds the user's id. It is signed, not encrypted,
// so nothing secret should ever be put inside it.
function signToken(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

// Throws if the token was changed, has expired or was signed with another secret.
function verifyToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
}

module.exports = { signToken, verifyToken };
