const mongoose = require('mongoose');

const STATUSES = ['Applied', 'OA', 'Interview', 'Offer', 'Rejected'];

// Only http/https links are allowed. This blocks values such as "javascript:..."
// that would be unsafe when the client shows the link.
function isHttpUrl(value) {
  if (!value) return true; // the field is optional
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

const applicationSchema = new mongoose.Schema(
  {
    // The owner. Every query must filter by this so users only see their own data.
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User is required'],
    },
    company: {
      type: String,
      required: [true, 'Company is required'],
      trim: true,
      maxlength: [100, 'Company cannot be longer than 100 characters'],
    },
    role: {
      type: String,
      required: [true, 'Role is required'],
      trim: true,
      maxlength: [100, 'Role cannot be longer than 100 characters'],
    },
    status: {
      type: String,
      enum: { values: STATUSES, message: '{VALUE} is not a valid status' },
      default: 'Applied',
    },
    appliedDate: {
      type: Date,
      default: Date.now, // the function itself, so it runs for each new record
    },
    followUpDate: Date,
    jobLink: {
      type: String,
      trim: true,
      validate: [isHttpUrl, 'Job link must be a valid http or https URL'],
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [2000, 'Notes cannot be longer than 2000 characters'],
    },
  },
  { timestamps: true }
);

// Supports the main list: one user's applications, newest first.
applicationSchema.index({ user: 1, appliedDate: -1 });

module.exports = mongoose.model('Application', applicationSchema);
