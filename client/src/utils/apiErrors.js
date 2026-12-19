// Turns a failed request into { message, fields } that a form can show.
// The API sends { message, errors: [{ field, message }] }.
export function readApiError(error) {
  const data = error.response?.data
  if (!data?.message) {
    return { message: 'Cannot reach the server. Check your connection and try again.', fields: {} }
  }

  const fields = Object.fromEntries((data.errors || []).map((e) => [e.field, e.message]))
  return { message: data.message, fields }
}
