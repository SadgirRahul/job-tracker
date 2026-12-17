const mongoose = require('mongoose');

/**
 * Opens the Mongoose connection. Called once at startup by server.js.
 * Tests don't call this: they connect to an in-memory MongoDB instead (see tests/helpers/db.js).
 */
async function connectDB(uri) {
  if (!uri) {
    throw new Error('MONGO_URI is not set. Copy .env.example to .env and fill it in.');
  }

  await mongoose.connect(uri);
  console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
}

module.exports = connectDB;
