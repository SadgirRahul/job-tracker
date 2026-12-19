// Today in the user's own time zone, as YYYY-MM-DD for a date input.
// toISOString() would use UTC, which is still yesterday in India until 5:30 am.
export function todayForInput() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

// An ISO date from the API as YYYY-MM-DD for a date input, or '' if there isn't one.
export const dateForInput = (value) => (value ? value.slice(0, 10) : '')

// The API stores a chosen day as midnight UTC, so it is shown in UTC too.
// Otherwise people west of London would see the day before.
export const formatDate = (value) =>
  new Date(value).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
