// The same rules as the API (server/src/validators/authValidators.js), checked here
// first so the user gets an answer straight away. The API still makes the final decision.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function checkEmail(email) {
  if (!email.trim()) return 'Email is required'
  if (!EMAIL.test(email.trim())) return 'Email is not valid'
}

function checkNewPassword(password) {
  if (!password) return 'Password is required'
  if (password.length < 8) return 'Password must be at least 8 characters'
  // Measured in bytes because that is how bcrypt limits it.
  if (new TextEncoder().encode(password).length > 72) return 'Password is too long (72 bytes at most)'
}

function checkName(name) {
  if (!name.trim()) return 'Name is required'
  if (name.trim().length > 50) return 'Name cannot be longer than 50 characters'
}

// Keeps only the fields that have a problem, so an empty object means the form is valid.
const onlyErrors = (checks) => Object.fromEntries(Object.entries(checks).filter(([, message]) => message))

export const validateLogin = ({ email, password }) =>
  onlyErrors({ email: checkEmail(email), password: password ? undefined : 'Password is required' })

export const validateRegister = ({ name, email, password }) =>
  onlyErrors({ name: checkName(name), email: checkEmail(email), password: checkNewPassword(password) })
