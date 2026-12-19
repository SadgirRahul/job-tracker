import { Link, useLocation } from 'react-router-dom'
import AuthForm from '../components/AuthForm'
import { useAuth } from '../context/AuthContext'
import { validateRegister } from '../utils/authValidation'

const fields = [
  { name: 'name', label: 'Name', type: 'text', autoComplete: 'name' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { name: 'password', label: 'Password (at least 8 characters)', type: 'password', autoComplete: 'new-password' },
]

export default function RegisterPage() {
  const { register } = useAuth()
  const { state } = useLocation()

  return (
    <AuthForm
      title="Create an account"
      submitLabel="Register"
      fields={fields}
      validate={validateRegister}
      onSubmit={register}
    >
      <p>
        Already have an account?{' '}
        <Link to="/login" state={state}>
          Log in
        </Link>
      </p>
    </AuthForm>
  )
}
