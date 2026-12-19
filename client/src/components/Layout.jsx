import { Link, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

// The header shown above every page for logged-in users.
export default function Layout() {
  const { user, logout } = useAuth()

  return (
    <>
      <header className="header">
        <Link to="/" className="header-title">
          Job Tracker
        </Link>
        <span className="header-user">{user.name}</span>
        <button type="button" className="button button-secondary" onClick={logout}>
          Log out
        </button>
      </header>
      <Outlet />
    </>
  )
}
