import { useEffect, useState } from 'react'
import api from '../api/client'

// Temporary landing page that proves the client can reach the API.
// Replace it with the real dashboard once auth and applications are built.
export default function HomePage() {
  const [health, setHealth] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get('/health')
      .then((res) => setHealth(res.data))
      .catch(() => setError('Cannot reach the API. Is the server running on port 4000?'))
  }, [])

  return (
    <main className="container">
      <h1>Job Application Tracker</h1>
      <p>Track every application from "Applied" to "Offer".</p>

      {error && <p className="status status-error">{error}</p>}
      {!error && !health && <p className="status">Checking API...</p>}
      {health && (
        <p className="status status-ok">
          API: {health.status} | Database: {health.db}
        </p>
      )}
    </main>
  )
}
