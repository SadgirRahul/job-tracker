import { checkRequiredText, onlyErrors } from './validation'

// The same order and values as the API (server/src/models/Application.js).
export const STATUSES = ['Applied', 'OA', 'Interview', 'Offer', 'Rejected']

function checkJobLink(link) {
  const text = link.trim()
  if (text && !(/^https?:\/\//i.test(text) && URL.canParse(text))) {
    return 'Job link must be a full address starting with http:// or https://'
  }
}

export const validateApplication = ({ company, role, appliedDate, followUpDate, jobLink, notes }) =>
  onlyErrors({
    company: checkRequiredText(company, 'Company', 100),
    role: checkRequiredText(role, 'Role', 100),
    appliedDate: appliedDate ? undefined : 'Applied date is required',
    // YYYY-MM-DD dates sort correctly as plain text.
    followUpDate:
      followUpDate && followUpDate < appliedDate ? 'Follow-up date cannot be before the applied date' : undefined,
    jobLink: checkJobLink(jobLink),
    notes: notes.trim().length > 2000 ? 'Notes cannot be longer than 2000 characters' : undefined,
  })
