import { useState } from 'react'
import { STATUSES } from '../utils/applicationValidation'
import ApplicationCard from './ApplicationCard'

// One column per status. Dropping a card on a column gives it that status.
// Uses the browser's own drag and drop, so no extra library is needed.
export default function PipelineBoard({ applications, onMove, ...cardActions }) {
  const [target, setTarget] = useState(null) // the column a card is being dragged over

  function handleDrop(event, status) {
    event.preventDefault()
    setTarget(null)
    const id = event.dataTransfer.getData('text/plain')
    // Nothing matches if something other than a card was dropped here.
    const application = applications.find((item) => item._id === id)
    if (application && application.status !== status) onMove(application, status)
  }

  return (
    <div className="board">
      {STATUSES.map((status) => {
        const cards = applications.filter((item) => item.status === status)
        return (
          <section
            key={status}
            aria-label={status}
            className={`column ${target === status ? 'column-target' : ''}`}
            onDragOver={(event) => {
              event.preventDefault() // browsers refuse drops unless this is called
              setTarget(status)
            }}
            onDragLeave={(event) => {
              // Also fires when moving onto a card inside the column, which isn't leaving it.
              if (!event.currentTarget.contains(event.relatedTarget)) setTarget(null)
            }}
            onDrop={(event) => handleDrop(event, status)}
          >
            <h2 className={`column-title column-title-${status.toLowerCase()}`}>
              {status} <span className="column-count">{cards.length}</span>
            </h2>
            {cards.map((application) => (
              <ApplicationCard
                key={application._id}
                as="article"
                application={application}
                onMove={onMove}
                {...cardActions}
                draggable
                onDragStart={(event) => {
                  event.dataTransfer.setData('text/plain', application._id)
                  event.dataTransfer.effectAllowed = 'move'
                }}
                onDragEnd={() => setTarget(null)}
              />
            ))}
          </section>
        )
      })}
    </div>
  )
}
