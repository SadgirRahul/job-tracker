import { Link } from 'react-router-dom'
import { useStats } from '../hooks/useStats'
import { STATUSES } from '../utils/applicationValidation'
import { dateForInput, formatDate, todayForInput } from '../utils/dates'

export default function DashboardPage() {
  const { stats, loadError, reload } = useStats()

  function renderStats() {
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
    if (!stats) return <p>Loading...</p>
    if (stats.total === 0) {
      return (
        <p>
          No applications yet. <Link to="/">Add your first one on the board</Link>
        </p>
      )
    }
    return (
      <>
        <Totals total={stats.total} applied={stats.byStatus.Applied} />
        <StatusBars byStatus={stats.byStatus} />
        <FollowUps followUps={stats.followUps} />
      </>
    )
  }

  return (
    <main className="container">
      <h1 className="dashboard-title">Dashboard</h1>
      {renderStats()}
    </main>
  )
}

// Only shown when there is at least one application, so this never divides by zero.
function Totals({ total, applied }) {
  const responseRate = Math.round(((total - applied) / total) * 100)

  return (
    <dl className="totals">
      <div className="card">
        <dt>Total applications</dt>
        <dd className="total-value">{total}</dd>
      </div>
      <div className="card">
        <dt>Response rate</dt>
        <dd className="total-value">{responseRate}%</dd>
        <dd>No longer at “Applied”</dd>
      </div>
    </dl>
  )
}

function StatusBars({ byStatus }) {
  const largest = Math.max(...Object.values(byStatus))

  return (
    <section className="card dashboard-section" aria-labelledby="by-status">
      <h2 id="by-status">By status</h2>
      <ul className="bars">
        {STATUSES.map((status) => (
          <li key={status}>
            <span>{status}</span>
            <span
              className={`bar bar-${status.toLowerCase()}`}
              style={{ width: `${(byStatus[status] / largest) * 100}%` }}
              aria-hidden="true"
            />
            <span className="bar-count">{byStatus[status]}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

// YYYY-MM-DD dates sort correctly as plain text.
function dueLabel(followUpDate, today) {
  const date = dateForInput(followUpDate)
  if (date < today) return 'Overdue'
  return date === today ? 'Due today' : 'Upcoming'
}

// The API sends the earliest first, so overdue ones are already at the top.
function FollowUps({ followUps }) {
  const today = todayForInput()

  return (
    <section className="dashboard-section" aria-labelledby="follow-ups">
      <h2 id="follow-ups">Follow-ups</h2>
      {followUps.length === 0 ? (
        <p>No follow-ups planned.</p>
      ) : (
        <ul className="applications">
          {followUps.map(({ _id, role, company, status, followUpDate }) => {
            const label = dueLabel(followUpDate, today)
            return (
              <li key={_id} className="card application">
                <div className="application-top">
                  <h3>{role}</h3>
                  <span className={`badge badge-${label.toLowerCase().replace(' ', '-')}`}>{label}</span>
                </div>
                <p className="application-company">{company}</p>
                <p className="application-details">
                  <span>Follow up {formatDate(followUpDate)}</span>
                  <span>{status}</span>
                </p>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
