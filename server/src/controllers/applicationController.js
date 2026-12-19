const { matchedData } = require('express-validator');
const Application = require('../models/Application');

// Escape regex special characters so a search value is matched literally.
function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function createApplication(req, res) {
  const { company, role, status, appliedDate, followUpDate, jobLink, notes } = req.body;
  // The owner is always the logged-in user; never take "user" from the body.
  const application = await Application.create({
    user: req.user._id,
    company,
    role,
    status,
    appliedDate,
    followUpDate,
    jobLink,
    notes,
  });
  res.status(201).json(application);
}

async function listApplications(req, res) {
  // Express 5 rebuilds req.query each time it is read, so values cleaned by the
  // validators are only available through matchedData().
  const { status, search, sort = 'newest' } = matchedData(req, { locations: ['query'] });

  const filter = { user: req.user._id };
  if (status) filter.status = status;
  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ company: regex }, { role: regex }];
  }

  const applications = await Application.find(filter).sort({ appliedDate: sort === 'newest' ? -1 : 1 });
  res.json(applications);
}

module.exports = { createApplication, listApplications };
