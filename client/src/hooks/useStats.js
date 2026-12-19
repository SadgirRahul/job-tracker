import { useEffect, useState } from 'react'
import { fetchStats } from '../api/applications'
import { readApiError } from '../utils/apiErrors'

// Loads the numbers and follow-ups for the dashboard.
export function useStats() {
  const [stats, setStats] = useState(null) // null until the first load finishes
  const [loadError, setLoadError] = useState('')
  const [reloads, setReloads] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    fetchStats(controller.signal)
      .then((result) => {
        setStats(result)
        setLoadError('')
      })
      .catch((error) => {
        // Cancelled below because the user left the page, so it isn't a real error.
        if (!controller.signal.aborted) setLoadError(readApiError(error).message)
      })
    return () => controller.abort()
  }, [reloads])

  const reload = () => setReloads((count) => count + 1)

  return { stats, loadError, reload }
}
