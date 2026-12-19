const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const problemRoutes = require('./routes/problemRoutes');
const { protect } = require('./middleware/authMiddleware');
const { serveUploadedPhoto } = require('./controllers/problemController');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const app = express();

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim());

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: '1mb' }));

// Uploaded photos are deliberately NOT served through express.static: that
// would expose every employee's evidence to unauthenticated requests.
// New uploads stream through GET /api/problems/:id/photos/:kind (ticket-
// scoped, JWT + visibility enforced). The route below keeps photos uploaded
// by earlier versions (whose DB records store "/uploads/<folder>/<file>")
// renderable under the same authorization rules.
app.get('/uploads/:folder/:filename', protect, serveUploadedPhoto);

app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'IT Support Desk API' });
});

app.use('/api/auth', authRoutes);
app.use('/api/problems', problemRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
