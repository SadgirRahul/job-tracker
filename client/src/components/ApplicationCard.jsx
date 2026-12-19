import { STATUSES } from '../utils/applicationValidation'
import { formatDate } from '../utils/dates'

// One application, used by both the board and the list. `as` sets the element, and any
// extra props go onto it (the board uses them to make the card draggable).
export default function ApplicationCard({
  application,
  as: Element = 'li',
  showBadge,
  onMove,
  onEdit,
  onDelete,
  ...elementProps
}) {
  const { company, role, status, appliedDate, followUpDate, jobLink, notes } = application
  const name = `${role} at ${company}` // tells screen reader users which card a button belongs to

  return (
    <Element className="card application" {...elementProps}>
      <div className="application-top">
        <h3>{role}</h3>
        {showBadge && <span className={`badge badge-${status.toLowerCase()}`}>{status}</span>}
      </div>
      <p className="application-company">{company}</p>
      <p className="application-details">
        <span>Applied {formatDate(appliedDate)}</span>
        {followUpDate && <span>Follow up {formatDate(followUpDate)}</span>}
        {jobLink && (
          <a href={jobLink} target="_blank" rel="noreferrer">
            Job posting
          </a>
        )}
      </p>
      {notes && <p className="application-notes">{notes}</p>}

      <div className="application-actions">
        {/* Does the same as dragging, for phones and keyboards, where dragging doesn't work. */}
        <select
          aria-label={`Status of ${name}`}
          value={status}
          onChange={(event) => onMove(application, event.target.value)}
        >
          {STATUSES.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
        <button type="button" className="link-button" aria-label={`Edit ${name}`} onClick={() => onEdit(application)}>
          Edit
        </button>
        <button
          type="button"
          className="link-button link-button-danger"
          aria-label={`Delete ${name}`}
          onClick={() => onDelete(application)}
        >
          Delete
        </button>
      </div>
    </Element>
  )
}
