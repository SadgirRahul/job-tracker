import { useEffect, useState } from 'react'
import { createApplication, fetchApplications } from '../api/applications'
import ApplicationCard from '../components/ApplicationCard'
import ApplicationForm from '../components/ApplicationForm'
import FormField from '../components/FormField'
import { useDebouncedValue } from '../hooks/useDebouncedValue'
import { readApiError } from '../utils/apiErrors'
import { STATUSES } from '../utils/applicationValidation'

const NO_FILTERS = { search: '', status: '', sort: 'newest' }

export default function ApplicationsPage() {
  const [applications, setApplications] = useState(null) // null until the first load finishes
  const [filters, setFilters] = useState(NO_FILTERS)
  const [loadError, setLoadError] = useState('')
  const [reloads, setReloads] = useState(0) // adding 1 fetches the list again
  const [adding, setAdding] = useState(false)
  const [notice, setNotice] = useState('')

  const { status, sort } = filters
  const search = useDebouncedValue(filters.search)

  // The API does the filtering and sorting, so the list is fetched again when they change.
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

  function handleFilterChange(event) {
    const { name, value } = event.target
    setFilters((current) => ({ ...current, [name]: value }))
  }

  async function handleAdd(details) {
    const added = await createApplication(details)
    setAdding(false)
    setNotice(`Added ${added.role} at ${added.company}.`)
    setFilters(NO_FILTERS) // otherwise a filter could hide the new application
    setReloads((count) => count + 1)
  }

  const filtered = search || status

  return (
    <main className="container">
      <div className="page-top">
        <h1>My applications</h1>
        {!adding && (
          <button
            type="button"
            className="button"
            onClick={() => {
              setAdding(true)
              setNotice('')
            }}
          >
            Add application
          </button>
        )}
      </div>

      <p role="status" className="notice">
        {notice}
      </p>
      {adding && <ApplicationForm onSubmit={handleAdd} onCancel={() => setAdding(false)} />}

      <div className="filters" role="search">
        <FormField
          label="Search"
          type="search"
          name="search"
          placeholder="Company or role"
          value={filters.search}
          onChange={handleFilterChange}
        />
        <FormField label="Show" as="select" name="status" value={status} onChange={handleFilterChange}>
          <option value="">All statuses</option>
          {STATUSES.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </FormField>
        <FormField label="Sort by" as="select" name="sort" value={sort} onChange={handleFilterChange}>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </FormField>
      </div>

      {loadError && (
        <div role="alert">
          <p className="form-error">{loadError}</p>
          <button type="button" className="button" onClick={() => setReloads((count) => count + 1)}>
            Try again
          </button>
        </div>
      )}
      {!loadError && !applications && <p>Loading...</p>}
      {!loadError && applications?.length === 0 && (
        <p>{filtered ? 'No applications match your search.' : 'No applications yet. Add your first one.'}</p>
      )}
      {!loadError && applications?.length > 0 && (
        <ul className="applications">
          {applications.map((application) => (
            <ApplicationCard key={application._id} application={application} />
          ))}
        </ul>
      )}
    </main>
  )
}
