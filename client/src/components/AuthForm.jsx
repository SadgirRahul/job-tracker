import { useState } from 'react'
import { readApiError } from '../utils/apiErrors'
import FormField from './FormField'

// The form behind both the login and register pages. They differ only in
// their fields, their validation rules and what happens on submit.
export default function AuthForm({ title, submitLabel, fields, validate, onSubmit, children }) {
  const [values, setValues] = useState(() => Object.fromEntries(fields.map((f) => [f.name, ''])))
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function handleChange(event) {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const problems = validate(values)
    setErrors(problems)
    setMessage('')
    if (Object.keys(problems).length > 0) return

    setSubmitting(true)
    try {
      await onSubmit(values)
    } catch (error) {
      const apiError = readApiError(error)
      setErrors(apiError.fields)
      setMessage(apiError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="container auth">
      {/* noValidate turns off the browser's own pop-ups so our messages are shown instead. */}
      <form className="card" onSubmit={handleSubmit} noValidate>
        <h1>{title}</h1>
        {message && (
          <p className="form-error" role="alert">
            {message}
          </p>
        )}
        {fields.map((field) => (
          <FormField
            key={field.name}
            {...field}
            value={values[field.name]}
            error={errors[field.name]}
            onChange={handleChange}
          />
        ))}
        <button type="submit" className="button" disabled={submitting}>
          {submitting ? 'Please wait...' : submitLabel}
        </button>
        {children}
      </form>
    </main>
  )
}
