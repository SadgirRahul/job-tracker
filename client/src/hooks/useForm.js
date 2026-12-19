import { useState } from 'react'
import { readApiError } from '../utils/apiErrors'

// The behaviour every form shares: field values, validation, submitting and API errors.
// `validate` returns { fieldName: message } and an empty object when the form is valid.
export function useForm({ initialValues, validate, onSubmit }) {
  const [values, setValues] = useState(initialValues)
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

  // Everything a FormField needs, e.g. <FormField label="Email" {...field('email')} />
  const field = (name) => ({ name, value: values[name], error: errors[name], onChange: handleChange })

  return { field, message, submitting, handleSubmit }
}
