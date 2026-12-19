import { formatDate } from '../utils/dates'

export default function ApplicationCard({ application }) {
  const { company, role, status, appliedDate, followUpDate, jobLink, notes } = application

  return (
    <li className="card application">
      <div className="application-top">
        <h2>{role}</h2>
        <span className={`badge badge-${status.toLowerCase()}`}>{status}</span>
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
    </li>
  )
}
