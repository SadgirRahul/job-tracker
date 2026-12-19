import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

// Pages for logged-in users. Anyone else goes to the login page, which remembers where they were going.
export function ProtectedRoute() {
  const { user } = useAuth()
  const location = useLocation()
  return user ? <Outlet /> : <Navigate to="/login" replace state={{ from: location }} />
}

// The login and register pages. Once the user is logged in, this sends them on,
// so the forms don't need to redirect themselves.
export function GuestRoute() {
  const { user } = useAuth()
  const location = useLocation()
  return user ? <Navigate to={location.state?.from ?? '/'} replace /> : <Outlet />
}
