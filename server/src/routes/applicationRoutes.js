const express = require('express');
const { createApplication, listApplications } = require('../controllers/applicationController');
const requireAuth = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createRules, listRules } = require('../validators/applicationValidators');

const router = express.Router();

// Every application route needs a logged-in user.
router.use(requireAuth);

router.post('/', createRules, validate, createApplication);
router.get('/', listRules, validate, listApplications);

module.exports = router;
