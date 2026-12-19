const { body, query } = require('express-validator');
const Application = require('../models/Application');

// Read from the model, so the list of statuses lives in one place.
const STATUSES = Application.schema.path('status').enumValues;

// Forms send "" for fields left blank. Turning it into undefined means "not provided",
// so the optional() rule skips the remaining checks and the model's defaults apply.
const blankToUndefined = (value) => (value === '' ? undefined : value);

const requiredText = (field, label, max) =>
  body(field)
    .isString().withMessage(`${label} is required`).bail()
    .trim()
    .notEmpty().withMessage(`${label} is required`).bail()
    .isLength({ max }).withMessage(`${label} cannot be longer than ${max} characters`);

const optionalDate = (field, label) =>
  body(field)
    .optional()
    .isString().withMessage(`${label} must be a valid date (YYYY-MM-DD)`).bail()
    .trim()
    .customSanitizer(blankToUndefined)
    // strict also rejects dates that don't exist, such as 30 February.
    .isISO8601({ strict: true }).withMessage(`${label} must be a valid date (YYYY-MM-DD)`);

// The same for creating and updating.
const sharedRules = [
  body('status')
    .optional()
    .isString().withMessage('Invalid status').bail()
    .isIn(STATUSES).withMessage('Invalid status'),
  optionalDate('followUpDate', 'Follow-up date'),
  body('jobLink')
    .optional()
    .isString().withMessage('Job link must be a valid http or https URL').bail()
    .trim()
    .customSanitizer(blankToUndefined)
    .matches(/^https?:\/\//i).withMessage('Job link must be a valid http or https URL'),
  body('notes')
    .optional()
    .isString().withMessage('Notes must be a string').bail()
    .trim()
    .customSanitizer(blankToUndefined)
    .isLength({ max: 2000 }).withMessage('Notes cannot be longer than 2000 characters'),
];

const createRules = [
  requiredText('company', 'Company', 100),
  requiredText('role', 'Role', 100),
  optionalDate('appliedDate', 'Applied date'),
  ...sharedRules,
];

// Here optional() means a field can be left out, but not sent blank.
const updateRules = [
  requiredText('company', 'Company', 100).optional(),
  requiredText('role', 'Role', 100).optional(),
  // Must come before optionalDate, which turns a blank date into "not provided".
  body('appliedDate').optional().notEmpty({ ignore_whitespace: true }).withMessage('Applied date is required'),
  optionalDate('appliedDate', 'Applied date'),
  ...sharedRules,
];

// A repeated parameter (?search=a&search=b) arrives as an array, which isString() rejects.
const queryText = (field) =>
  query(field)
    .optional()
    .isString().withMessage(`Use ${field} only once`).bail()
    .trim()
    .customSanitizer(blankToUndefined);

const listRules = [
  queryText('status').isIn(STATUSES).withMessage('Invalid status'),
  queryText('search'),
  queryText('sort').isIn(['newest', 'oldest']).withMessage('Sort must be newest or oldest'),
];

module.exports = { createRules, updateRules, listRules };
