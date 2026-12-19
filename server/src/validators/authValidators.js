const { body } = require('express-validator');

// isString() comes first so objects like { "$gt": "" } can never reach a database query.
// bail() stops at the first failed rule for a field.
const email = body('email')
  .isString().withMessage('Email is required').bail()
  .trim()
  .isEmail().withMessage('Email is not valid')
  .toLowerCase();

const registerRules = [
  body('name')
    .isString().withMessage('Name is required').bail()
    .trim()
    .notEmpty().withMessage('Name is required').bail()
    .isLength({ max: 50 }).withMessage('Name cannot be longer than 50 characters'),
  email,
  body('password')
    .isString().withMessage('Password is required').bail()
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters').bail()
    // bcrypt ignores everything after 72 bytes, so longer passwords are refused.
    .isByteLength({ max: 72 }).withMessage('Password is too long (72 bytes at most)'),
];

// Login only checks that a password was sent. Whether it is right is up to the controller.
const loginRules = [
  email,
  body('password')
    .isString().withMessage('Password is required').bail()
    .notEmpty().withMessage('Password is required'),
];

module.exports = { registerRules, loginRules };
