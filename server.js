const path = require('path');
const express = require('express');
const session = require('express-session');
const MySQLStore = require('express-mysql-session')(session);
const helmet = require('helmet');
const crypto = require('crypto');
require('dotenv').config();

const { pool, testConnection } = require('./config/database');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const animalRoutes = require('./routes/animalRoutes');
const healthRoutes = require('./routes/healthRoutes');
const vaccinationRoutes = require('./routes/vaccinationRoutes');
const reminderRoutes = require('./routes/reminderRoutes');
const doctorRoutes = require('./routes/doctorRoutes');
const reportRoutes = require('./routes/reportRoutes');
const pageRoutes = require('./routes/pageRoutes');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

// Security headers (configured to allow local assets & inline SVG data URIs)
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'blob:'],
        connectSrc: ["'self'"]
      }
    }
  })
);

// Body parsing
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Session store backed by MySQL
const sessionStore = new MySQLStore(
  {
    clearExpired: true,
    checkExpirationInterval: 15 * 60 * 1000,
    expiration: 24 * 60 * 60 * 1000,
    createDatabaseTable: true,
    schema: {
      tableName: 'sessions',
      columnNames: {
        session_id: 'session_id',
        expires: 'expires',
        data: 'data'
      }
    }
  },
  pool
);

sessionStore.on('error', (err) => {
  console.error('[SESSION STORE]', err.message);
});

const sessionSecret =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

if (!process.env.SESSION_SECRET && isProd) {
  console.warn('[WARN] SESSION_SECRET is not set. Generating a temporary secret; set SESSION_SECRET in .env for persistent sessions.');
}

app.set('trust proxy', 1);
app.use(
  session({
    name: 'lht.sid',
    secret: sessionSecret,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.SESSION_COOKIE_SECURE === 'true',
      maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
  })
);

// Static files & local vendor assets (offline-ready Chart.js)
app.use(express.static(path.join(__dirname, 'public')));
app.use('/vendor/chart.js', express.static(path.join(__dirname, 'node_modules', 'chart.js', 'dist')));

// Health check endpoint
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    return res.json({ status: 'ok', database: 'connected' });
  } catch (err) {
    return res.status(503).json({ status: 'degraded', database: 'disconnected' });
  }
});

// REST API routes
app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/animals', animalRoutes);
app.use('/api/health-records', healthRoutes);
app.use('/api/vaccinations', vaccinationRoutes);
app.use('/api/reminders', reminderRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/reports', reportRoutes);

// HTML Page routes
app.use('/', pageRoutes);

// Error handlers
app.use(notFoundHandler);
app.use(errorHandler);

// Start server
async function startServer() {
  await testConnection();
  app.listen(PORT, () => {
    console.log(`========================================================`);
    console.log(` Livestock Health Recorder & Vaccination Tracker`);
    console.log(` Running at: http://localhost:${PORT}`);
    console.log(`========================================================`);
  });
}

if (require.main === module) {
  startServer();
}

module.exports = app;
