// Helpers shared by the form validation files.

// Keeps only the fields that have a problem, so an empty object means the form is valid.
export const onlyErrors = (checks) =>
  Object.fromEntries(Object.entries(checks).filter(([, message]) => message))

export function checkRequiredText(value, label, max) {
  const text = value.trim()
  if (!text) return `${label} is required`
  if (text.length > max) return `${label} cannot be longer than ${max} characters`
}
