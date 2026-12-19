const express = require('express');
const {
  createApplication,
  listApplications,
  getStats,
  getApplication,
  updateApplication,
  deleteApplication,
} = require('../controllers/applicationController');
const requireAuth = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createRules, updateRules, listRules } = require('../validators/applicationValidators');

const router = express.Router();

// Every application route needs a logged-in user.
router.use(requireAuth);

router.post('/', createRules, validate, createApplication);
router.get('/', listRules, validate, listApplications);
router.get('/stats', getStats); // must come before /:id, which would treat "stats" as an id
router.get('/:id', getApplication);
router.patch('/:id', updateRules, validate, updateApplication);
router.delete('/:id', deleteApplication);

module.exports = router;
