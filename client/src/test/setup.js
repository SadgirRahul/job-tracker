// Adds DOM matchers like toBeInTheDocument() to Vitest's expect().
import '@testing-library/jest-dom/vitest'

// jsdom doesn't support opening a <dialog>, so tests use this simple version.
HTMLDialogElement.prototype.showModal = function () {
  this.open = true
}
