const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const mongoose = require('mongoose');
const authRoutes = require('./routes/authRoutes');
const applicationRoutes = require('./routes/applicationRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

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

app.use('/api/auth', authRoutes);
app.use('/api/applications', applicationRoutes);

// These must come after every route.
app.use(notFound);
app.use(errorHandler);

module.exports = app;
