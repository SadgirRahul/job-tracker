import { useState } from 'react'
import { createApplication, deleteApplication, updateApplication } from '../api/applications'
import ApplicationCard from '../components/ApplicationCard'
import ApplicationFilters from '../components/ApplicationFilters'
import ApplicationForm from '../components/ApplicationForm'
import DeleteConfirm from '../components/DeleteConfirm'
import Modal from '../components/Modal'
import PipelineBoard from '../components/PipelineBoard'
import { useApplications } from '../hooks/useApplications'
import { useDebouncedValue } from '../hooks/useDebouncedValue'
import { readApiError } from '../utils/apiErrors'

const NO_FILTERS = { search: '', status: '', sort: 'newest' }

export default function ApplicationsPage() {
  const [view, setView] = useState('board') // 'board' or 'list'
  const [filters, setFilters] = useState(NO_FILTERS)
  const [dialog, setDialog] = useState(null) // { type: 'add' | 'edit' | 'delete', application }
  const [notice, setNotice] = useState({ text: '', isError: false })

  const search = useDebouncedValue(filters.search)
  // The board always shows every status, one per column.
  const status = view === 'list' ? filters.status : ''
  const { applications, loadError, reload, moveApplication } = useApplications({
    search,
    status,
    sort: filters.sort,
  })

  const closeDialog = () => setDialog(null)

  function finish(text) {
    closeDialog()
    setNotice({ text, isError: false })
    reload()
  }

  async function handleAdd(details) {
    const added = await createApplication(details)
    setFilters(NO_FILTERS) // otherwise a filter could hide the new application
    finish(`Added ${added.role} at ${added.company}.`)
  }

  async function handleEdit(details) {
    const updated = await updateApplication(dialog.application._id, details)
    finish(`Saved ${updated.role} at ${updated.company}.`)
  }

  async function handleDelete() {
    const { _id, role, company } = dialog.application
    await deleteApplication(_id)
    finish(`Deleted ${role} at ${company}.`)
  }

  async function handleMove(application, newStatus) {
    const name = `${application.role} at ${application.company}`
    try {
      await moveApplication(application, newStatus)
      setNotice({ text: `Moved ${name} to ${newStatus}.`, isError: false })
    } catch (error) {
      setNotice({ text: `Could not move ${name}. ${readApiError(error).message}`, isError: true })
    }
  }

  const cardActions = {
    onMove: handleMove,
    onEdit: (application) => setDialog({ type: 'edit', application }),
    onDelete: (application) => setDialog({ type: 'delete', application }),
  }

  function renderApplications() {
    if (loadError) {
      return (
        <div role="alert">
          <p className="form-error">{loadError}</p>
          <button type="button" className="button" onClick={reload}>
            Try again
          </button>
        </div>
      )
    }
    if (!applications) return <p>Loading...</p>
    if (applications.length === 0) {
      return (
        <p>{search || status ? 'No applications match your search.' : 'No applications yet. Add your first one.'}</p>
      )
    }
    if (view === 'board') return <PipelineBoard applications={applications} {...cardActions} />
    return (
      <ul className="applications">
        {applications.map((application) => (
          <ApplicationCard key={application._id} application={application} showBadge {...cardActions} />
        ))}
      </ul>
    )
  }

  return (
    <main className="container container-wide">
      <div className="page-top">
        <h1>My applications</h1>
        <div className="view-switch" role="group" aria-label="View">
          <button type="button" aria-pressed={view === 'board'} onClick={() => setView('board')}>
            Board
          </button>
          <button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')}>
            List
          </button>
        </div>
        <button type="button" className="button" onClick={() => setDialog({ type: 'add' })}>
          Add application
        </button>
      </div>

      {/* Always on the page, so screen readers announce the text when it changes. */}
      <p role="status" className={`notice ${notice.isError ? 'notice-error' : ''}`}>
        {notice.text}
      </p>

      <ApplicationFilters filters={filters} onChange={setFilters} showStatus={view === 'list'} />
      {renderApplications()}

      {dialog?.type === 'add' && (
        <Modal title="Add application" onClose={closeDialog}>
          <ApplicationForm onSubmit={handleAdd} onCancel={closeDialog} />
        </Modal>
      )}
      {dialog?.type === 'edit' && (
        <Modal title="Edit application" onClose={closeDialog}>
          <ApplicationForm application={dialog.application} onSubmit={handleEdit} onCancel={closeDialog} />
        </Modal>
      )}
      {dialog?.type === 'delete' && (
        <Modal title="Delete application?" onClose={closeDialog}>
          <DeleteConfirm application={dialog.application} onConfirm={handleDelete} onCancel={closeDialog} />
        </Modal>
      )}
    </main>
  )
}
