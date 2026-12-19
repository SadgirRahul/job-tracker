import { useEffect, useRef } from 'react'

// A pop-up built on the browser's <dialog>, which keeps keyboard focus inside and closes on Esc.
// When it opens, the browser focuses the first control in it.
export default function Modal({ title, onClose, children }) {
  const ref = useRef(null)

  useEffect(() => {
    // In development, StrictMode runs effects twice, so check it isn't open already.
    if (!ref.current.open) ref.current.showModal()
  }, [])

  return (
    <dialog ref={ref} className="modal" aria-label={title} onClose={onClose}>
      <h2>{title}</h2>
      {children}
    </dialog>
  )
}
