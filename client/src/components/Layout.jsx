import { Link, NavLink, Outlet } from 'react-router-dom'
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
        {/* NavLink sets aria-current="page" on the current page's link, which the CSS also uses. */}
        <nav className="header-nav" aria-label="Main">
          <NavLink to="/" end>
            Board
          </NavLink>
          <NavLink to="/dashboard">Dashboard</NavLink>
        </nav>
        <span className="header-user">{user.name}</span>
        <button type="button" className="button button-secondary" onClick={logout}>
          Log out
        </button>
      </header>
      <Outlet />
    </>
  )
}
