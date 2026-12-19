import { useState } from 'react'
import { readApiError } from '../utils/apiErrors'

export default function DeleteConfirm({ application, onConfirm, onCancel }) {
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(false)

  async function handleDelete() {
    setDeleting(true)
    setError('')
    try {
      await onConfirm()
    } catch (err) {
      setError(readApiError(err).message)
      setDeleting(false)
    }
  }

  return (
    <>
      <p>
        {application.role} at {application.company} will be deleted. This can't be undone.
      </p>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="actions">
        {/* Cancel comes first so it gets the focus, and pressing Enter by accident deletes nothing. */}
        <button type="button" className="button button-secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className="button button-danger" onClick={handleDelete} disabled={deleting}>
          {deleting ? 'Deleting...' : 'Delete'}
        </button>
      </div>
    </>
  )
}
