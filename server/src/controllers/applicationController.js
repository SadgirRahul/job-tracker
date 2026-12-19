const { matchedData } = require('express-validator');
const mongoose = require('mongoose');
const Application = require('../models/Application');
const AppError = require('../utils/AppError');

// The only fields a PATCH can change. "user" is left out on purpose.
const EDITABLE_FIELDS = ['company', 'role', 'status', 'appliedDate', 'followUpDate', 'jobLink', 'notes'];

// Read from the model, so the list of statuses lives in one place.
const STATUSES = Application.schema.path('status').enumValues;

// Escape regex special characters so a search value is matched literally.
function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// The same 404 whether the id is invalid, unknown or another user's, so the response
// never reveals that someone else's application exists.
async function findOwnApplication(req) {
  const { id } = req.params;
  const application = mongoose.isValidObjectId(id)
    ? await Application.findOne({ _id: id, user: req.user._id })
    : null;
  if (!application) throw new AppError(404, 'Application not found');
  return application;
}

// Midnight UTC of a date, because the API stores a chosen day as midnight UTC.
const startOfDay = (date) => new Date(date).setUTCHours(0, 0, 0, 0);

// Makes the next save() fail with a normal validation error (400) if the dates are in the
// wrong order. Call it after setting the dates, so a default or saved date is compared too.
function checkFollowUpDate(application) {
  const { appliedDate, followUpDate } = application;
  if (appliedDate && followUpDate && startOfDay(followUpDate) < startOfDay(appliedDate)) {
    application.invalidate('followUpDate', 'Follow-up date cannot be before the applied date');
  }
}

async function createApplication(req, res) {
  const { company, role, status, appliedDate, followUpDate, jobLink, notes } = req.body;
  // The owner is always the logged-in user; never take "user" from the body.
  const application = new Application({
    user: req.user._id,
    company,
    role,
    status,
    appliedDate,
    followUpDate,
    jobLink,
    notes,
  });
  checkFollowUpDate(application);
  await application.save();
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

// Numbers for the dashboard. Whether a follow-up is overdue depends on the user's time zone,
// which the API doesn't know, so the client works that out.
async function getStats(req, res) {
  const user = req.user._id;
  const [groups, followUps] = await Promise.all([
    Application.aggregate([{ $match: { user } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Application.find({
      user,
      followUpDate: { $ne: null }, // also leaves out applications without the field
      status: { $nin: ['Offer', 'Rejected'] },
    }).sort({ followUpDate: 1 }),
  ]);

  // The groups only include statuses that are in use, so start every status at zero.
  const byStatus = Object.fromEntries(STATUSES.map((status) => [status, 0]));
  let total = 0;
  for (const { _id: status, count } of groups) {
    byStatus[status] = count;
    total += count;
  }

  res.json({ total, byStatus, followUps });
}

async function getApplication(req, res) {
  res.json(await findOwnApplication(req));
}

async function updateApplication(req, res) {
  const application = await findOwnApplication(req);

  const body = req.body ?? {}; // undefined when the request has no body
  const sentFields = EDITABLE_FIELDS.filter((field) => field in body);
  // The validators turn a blank optional field into undefined, which removes it on save.
  for (const field of sentFields) application[field] = body[field];

  // Skipped when neither date was sent, so older records with bad dates can still be edited.
  if (sentFields.includes('appliedDate') || sentFields.includes('followUpDate')) {
    checkFollowUpDate(application);
  }

  await application.save();
  res.json(application);
}

async function deleteApplication(req, res) {
  const application = await findOwnApplication(req);
  await application.deleteOne();
  res.status(204).end();
}

module.exports = {
  createApplication,
  listApplications,
  getStats,
  getApplication,
  updateApplication,
  deleteApplication,
};
