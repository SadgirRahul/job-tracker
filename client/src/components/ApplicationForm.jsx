import { useForm } from '../hooks/useForm'
import { STATUSES, validateApplication } from '../utils/applicationValidation'
import { todayForInput } from '../utils/dates'
import FormField from './FormField'

export default function ApplicationForm({ onSubmit, onCancel }) {
  const { field, message, submitting, handleSubmit } = useForm({
    initialValues: {
      company: '',
      role: '',
      status: 'Applied',
      appliedDate: todayForInput(),
      followUpDate: '',
      jobLink: '',
      notes: '',
    },
    validate: validateApplication,
    onSubmit,
  })

  return (
    <form className="card" onSubmit={handleSubmit} noValidate aria-label="Add application">
      <h2>Add application</h2>
      {message && (
        <p className="form-error" role="alert">
          {message}
        </p>
      )}
      <div className="form-grid">
        <FormField label="Company" autoFocus {...field('company')} />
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
