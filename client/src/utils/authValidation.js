import { checkRequiredText, onlyErrors } from './validation'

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

export const validateLogin = ({ email, password }) =>
  onlyErrors({ email: checkEmail(email), password: password ? undefined : 'Password is required' })

export const validateRegister = ({ name, email, password }) =>
  onlyErrors({
    name: checkRequiredText(name, 'Name', 50),
    email: checkEmail(email),
    password: checkNewPassword(password),
  })
