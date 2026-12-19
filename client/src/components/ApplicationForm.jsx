import { useForm } from '../hooks/useForm'
import { STATUSES, validateApplication } from '../utils/applicationValidation'
import { dateForInput, todayForInput } from '../utils/dates'
import FormField from './FormField'

// Used for both adding and editing. Pass `application` to edit an existing one.
export default function ApplicationForm({ application, onSubmit, onCancel }) {
  const { field, message, submitting, handleSubmit } = useForm({
    initialValues: {
      company: application?.company ?? '',
      role: application?.role ?? '',
      status: application?.status ?? 'Applied',
      appliedDate: application ? dateForInput(application.appliedDate) : todayForInput(),
      followUpDate: dateForInput(application?.followUpDate),
      jobLink: application?.jobLink ?? '',
      notes: application?.notes ?? '',
    },
    validate: validateApplication,
    onSubmit,
  })

  return (
    <form onSubmit={handleSubmit} noValidate>
      {message && (
        <p className="form-error" role="alert">
          {message}
        </p>
      )}
      <div className="form-grid">
        <FormField label="Company" {...field('company')} />
        <FormField label="Role" {...field('role')} />
        <FormField label="Status" as="select" {...field('status')}>
          {STATUSES.map((status) => (
            <option key={status}>{status}</option>
          ))}
        </FormField>
        <FormField label="Applied date" type="date" {...field('appliedDate')} />
        <FormField label="Follow-up date (optional)" type="date" {...field('followUpDate')} />
        <FormField label="Job link (optional)" type="url" placeholder="https://" {...field('jobLink')} />
      </div>
      <FormField label="Notes (optional)" as="textarea" rows="3" {...field('notes')} />
      <div className="actions">
        <button type="submit" className="button" disabled={submitting}>
          {submitting ? 'Saving...' : 'Save'}
        </button>
        <button type="button" className="button button-secondary" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  )
}
