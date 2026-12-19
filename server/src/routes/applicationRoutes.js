const express = require('express');
const { body } = require('express-validator');
const Application = require('../models/Application');
const requireAuth = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

// Mirrors the Application model: company/role required (non-empty, max 100),
// status one of the model enum values, jobLink only http/https, notes max 2000.
const createRules = [
  body('company')
    .isString().withMessage('Company is required').bail()
    .trim()
    .notEmpty().withMessage('Company is required').bail()
    .isLength({ max: 100 }).withMessage('Company cannot be longer than 100 characters'),
  body('role')
    .isString().withMessage('Role is required').bail()
    .trim()
    .notEmpty().withMessage('Role is required').bail()
    .isLength({ max: 100 }).withMessage('Role cannot be longer than 100 characters'),
  body('status')
    .optional()
    .isIn(['Applied', 'OA', 'Interview', 'Offer', 'Rejected'])
    .withMessage('Invalid status'),
  body('jobLink')
    .optional()
    .isString().withMessage('Job link must be a valid http or https URL').bail()
    .matches(/^https?:\/\//i).withMessage('Job link must be a valid http or https URL'),
  body('notes')
    .optional()
    .isString().withMessage('Notes must be a string').bail()
    .isLength({ max: 2000 }).withMessage('Notes cannot be longer than 2000 characters'),
];

// Escape regex special characters so a search value is matched literally.
function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

router.post('/', requireAuth, createRules, validate, async (req, res) => {
  const { company, role, status, jobLink, notes } = req.body;
  // The owner is always the logged-in user; never take "user" from the body.
  const application = await Application.create({
    user: req.user._id,
    company,
    role,
    status,
    jobLink,
    notes,
  });
  res.status(201).json(application);
});

router.get('/', requireAuth, async (req, res) => {
  const { status, search, sort = 'newest' } = req.query;

  if (sort !== 'newest' && sort !== 'oldest') {
    return res.status(400).json({ message: 'Invalid sort parameter. Use newest or oldest.' });
  }

  const userId = req.user._id;
  const filter = { user: userId };
  if (status) filter.status = status;

  let query = Application.find(filter);

  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    query = query.or([{ company: { $regex: regex } }, { role: { $regex: regex } }]);
  }

  const sortOrder = sort === 'newest' ? -1 : 1;
  const applications = await query.sort({ appliedDate: sortOrder });
  res.json(applications);
});

module.exports = router;
