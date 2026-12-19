const User = require('../models/User');
const AppError = require('../utils/AppError');
const { signToken } = require('../utils/token');

// Express 5 passes errors thrown in async handlers to the error handler, so no try/catch is needed.

async function register(req, res) {
  const { name, email, password } = req.body;
  // A duplicate email fails on the unique index and becomes a 409 in the error handler.
  const user = await User.create({ name, email, password });
  res.status(201).json({ token: signToken(user.id), user });
}

async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');

  // Same message for both cases, so the response doesn't reveal which emails have accounts.
  if (!user || !(await user.comparePassword(password))) {
    throw new AppError(401, 'Incorrect email or password');
  }

  res.json({ token: signToken(user.id), user });
}

// Lets the client restore the logged-in user after a page refresh.
function me(req, res) {
  res.json({ user: req.user });
}

module.exports = { register, login, me };
