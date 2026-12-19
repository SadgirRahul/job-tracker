import { useId } from 'react'

// A label, a control and its error message. `as` picks the control: input, select or textarea.
// The aria attributes let screen readers announce the error together with the control.
export default function FormField({ label, error, as: Control = 'input', ...controlProps }) {
  const id = useId() // unique, so two forms on one page can both have a "status" field
  const errorId = `${id}-error`

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <Control
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        {...controlProps}
      />
      {error && (
        <p id={errorId} className="field-error">
          {error}
        </p>
      )}
    </div>
  )
}
