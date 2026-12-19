const { validationResult } = require('express-validator');

// Goes after a list of validation rules. Stops the request with a 400 if any rule failed.
function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  res.status(400).json({
    message: 'Validation failed',
    errors: result.array({ onlyFirstError: true }).map((e) => ({ field: e.path, message: e.msg })),
  });
}

module.exports = validate;
