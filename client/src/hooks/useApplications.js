import { useEffect, useState } from 'react'
import { fetchApplications, updateApplication } from '../api/applications'
import { readApiError } from '../utils/apiErrors'

// Loads the applications that match the filters, and loads them again when the filters change.
export function useApplications({ search, status, sort }) {
  const [applications, setApplications] = useState(null) // null until the first load finishes
  const [loadError, setLoadError] = useState('')
  const [reloads, setReloads] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    fetchApplications({ search, status, sort }, controller.signal)
      .then((list) => {
        setApplications(list)
        setLoadError('')
      })
      .catch((error) => {
        // Cancelled below because the filters changed again, so it isn't a real error.
        if (!controller.signal.aborted) setLoadError(readApiError(error).message)
      })
    // Cancelling stops a slow, older answer from replacing a newer one.
    return () => controller.abort()
  }, [search, status, sort, reloads])

  const reload = () => setReloads((count) => count + 1)

  const setStatusOf = (id, newStatus) =>
    setApplications((list) => list.map((item) => (item._id === id ? { ...item, status: newStatus } : item)))

  // Moves the card straight away, so dragging feels instant, and puts it back if saving fails.
  async function moveApplication(application, newStatus) {
    setStatusOf(application._id, newStatus)
    try {
      await updateApplication(application._id, { status: newStatus })
    } catch (error) {
      setStatusOf(application._id, application.status)
      throw error
    }
    if (status) reload() // it may no longer match the status filter
  }

  return { applications, loadError, reload, moveApplication }
}
