import { useCallback, useEffect, useState } from 'react'
import api, { setUnauthorizedHandler } from '../api/client'
import { clearToken, getToken, saveToken } from '../utils/tokenStorage'
import { AuthContext } from './AuthContext'

// Holds the logged-in user and shares it with the whole app.
export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  // 'loading' while a saved token is being checked, 'offline' if that check couldn't reach the API.
  const [status, setStatus] = useState(() => (getToken() ? 'loading' : 'ready'))

  const logout = useCallback(() => {
    clearToken()
    setUser(null)
  }, [])

  useEffect(() => setUnauthorizedHandler(logout), [logout])

  // After a page refresh only the token is left, so ask the API who it belongs to.
  useEffect(() => {
    if (status !== 'loading') return

    let ignore = false
    api
      .get('/auth/me')
      .then((res) => {
        if (ignore) return
        setUser(res.data.user)
        setStatus('ready')
      })
      .catch((error) => {
        if (ignore) return
        // On a 401 the interceptor has already logged the user out. For anything else, such as
        // the server being down, keep the token so the user can retry without logging in again.
        setStatus(error.response?.status === 401 ? 'ready' : 'offline')
      })
    return () => {
      ignore = true
    }
  }, [status])

  async function startSession(path, details) {
    const { data } = await api.post(path, details)
    saveToken(data.token)
    setUser(data.user)
  }

  const login = (details) => startSession('/auth/login', details)
  const register = (details) => startSession('/auth/register', details)

  if (status === 'loading') {
    return <p className="container">Loading...</p>
  }

  if (status === 'offline') {
    return (
      <main className="container">
        <p role="alert">Cannot reach the server. Check your connection and try again.</p>
        <button type="button" className="button" onClick={() => setStatus('loading')}>
          Try again
        </button>
      </main>
    )
  }

  return <AuthContext value={{ user, login, register, logout }}>{children}</AuthContext>
}
