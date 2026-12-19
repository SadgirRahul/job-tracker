import { Link, useLocation } from 'react-router-dom'
import AuthForm from '../components/AuthForm'
import { useAuth } from '../context/AuthContext'
import { validateLogin } from '../utils/authValidation'

const fields = [
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { name: 'password', label: 'Password', type: 'password', autoComplete: 'current-password' },
]

export default function LoginPage() {
  const { login } = useAuth()
  const { state } = useLocation()

  return (
    <AuthForm title="Log in" submitLabel="Log in" fields={fields} validate={validateLogin} onSubmit={login}>
      <p>
        New here?{' '}
        <Link to="/register" state={state}>
          Create an account
        </Link>
      </p>
    </AuthForm>
  )
}
