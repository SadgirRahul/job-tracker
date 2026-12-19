// An error we expect (wrong password, not found...), with the HTTP status to send.
// Anything else that gets thrown is treated as a bug and returned as a 500.
class AppError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

module.exports = AppError;
