import { useForm } from '../hooks/useForm'
import FormField from './FormField'

// The form behind both the login and register pages. They differ only in
// their fields, their validation rules and what happens on submit.
export default function AuthForm({ title, submitLabel, fields, validate, onSubmit, children }) {
  const initialValues = Object.fromEntries(fields.map((f) => [f.name, '']))
  const { field, message, submitting, handleSubmit } = useForm({ initialValues, validate, onSubmit })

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
        {fields.map(({ name, ...props }) => (
          <FormField key={name} {...props} {...field(name)} />
        ))}
        <button type="submit" className="button" disabled={submitting}>
          {submitting ? 'Please wait...' : submitLabel}
        </button>
        {children}
      </form>
    </main>
  )
}
