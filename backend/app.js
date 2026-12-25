const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const { serveLegacyPhoto } = require('./services/photos');
const { optionalAuth } = require('./middleware/authMiddleware');

const app = express();

// Middleware
app.use(cors({
  origin: (origin, callback) => {
    const configured = (process.env.CLIENT_ORIGINS || 'http://localhost:3000,http://localhost:3001').split(',').map(v => v.trim());
    if (!origin || configured.includes(origin) || /^http:\/\/localhost:\d+$/.test(origin)) return callback(null, true);
    return callback(new Error('Origin not allowed'));
  },
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(['/api', '/uploads'], (req, res, next) => {
  if (req.path !== '/health' && mongoose.connection.readyState !== 1) {
    return res.status(503).json({ message: 'Database unavailable. Please try again shortly.' });
  }
  next();
});
app.get('/uploads/:filename', optionalAuth, serveLegacyPhoto);

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/complaints', require('./routes/complaints'));
app.use('/api/stats', require('./routes/stats'));
app.use('/api/ai', require('./routes/ai'));

app.use('/api/staff', require('./routes/staff'));

app.get('/api/health', async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) throw new Error('Disconnected');
    await mongoose.connection.db.command({ ping: 1 }, { timeoutMS: 3000 });
    res.json({ status: 'ok', database: 'connected', timestamp: new Date().toISOString() });
  } catch {
    res.status(503).json({ status: 'unavailable', database: 'unreachable' });
  }
});

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.status === 400 || ['CastError', 'ValidationError', 'URIError'].includes(err.name)) {
    return res.status(400).json({ message: 'Invalid request.' });
  }
  if (err.status === 413) return res.status(413).json({ message: 'Request too large.' });
  if (err.status === 415) return res.status(415).json({ message: 'Unsupported request format.' });
  if (err.code === 11000) return res.status(409).json({ message: 'Record already exists.' });
  console.error('Request failed', err.name, err.code);
  res.status(500).json({ message: 'Internal server error.' });
});

module.exports = app;
