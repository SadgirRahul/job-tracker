const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const mongoose = require('mongoose');

// The Express app is built here and exported WITHOUT calling listen().
// server.js starts it for real; tests import it directly and drive it with Supertest.
const app = express();

app.use(helmet()); // sets secure HTTP headers
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json({ limit: '10kb' })); // parse JSON bodies, reject very large ones

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev')); // log each request in the terminal (kept quiet during tests)
}

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  });
});

// TODO: mount feature routes here, e.g.
//   app.use('/api/auth', authRoutes);
//   app.use('/api/applications', applicationRoutes);

// TODO: add a 404 handler for unknown routes and a central error handler (in middleware/).
//   Express 5 forwards errors from async route handlers to the error handler automatically.

module.exports = app;
