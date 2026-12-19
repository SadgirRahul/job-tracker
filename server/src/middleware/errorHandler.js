const AppError = require('../utils/AppError');

// Reached only when no route matched the request.
function notFound(req, res, next) {
  next(new AppError(404, `Route not found: ${req.method} ${req.path}`));
}

// Every error in the app ends up here, so all error responses have the same shape.
// Express recognises an error handler by its four arguments, so `next` must stay.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // A Mongoose schema rule failed.
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      message: 'Validation failed',
      errors: Object.values(err.errors).map((e) => ({ field: e.path, message: e.message })),
    });
  }

  // MongoDB refused a duplicate value in a unique field.
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'value';
    return res.status(409).json({ message: `That ${field} is already in use` });
  }

  // AppError, plus Express's own errors such as malformed JSON (400) or a body that is too large (413).
  if (err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ message: err.message });
  }

  // A bug or an outage: log the details, but don't show them to the user.
  console.error(err);
  res.status(500).json({ message: 'Something went wrong. Please try again' });
}

module.exports = { notFound, errorHandler };
