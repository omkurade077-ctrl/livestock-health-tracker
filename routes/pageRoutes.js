const express = require('express');
const path = require('path');
const router = express.Router();
const { requireAuthPage, redirectIfAuth } = require('../middleware/auth');

const viewsDir = path.join(__dirname, '..', 'views');

function sendView(res, fileName) {
  return res.sendFile(path.join(viewsDir, fileName));
}

// Root redirect
router.get('/', (req, res) => {
  if (req.session && req.session.userId) {
    return res.redirect('/dashboard');
  }
  return res.redirect('/login');
});

// Public Auth Pages
router.get('/login', redirectIfAuth, (req, res) => sendView(res, 'login.html'));
router.get('/register', redirectIfAuth, (req, res) => sendView(res, 'register.html'));

// Protected Application Pages
router.get('/dashboard', requireAuthPage, (req, res) => sendView(res, 'dashboard.html'));
router.get('/animals', requireAuthPage, (req, res) => sendView(res, 'animals.html'));
router.get('/animals/:id', requireAuthPage, (req, res) => sendView(res, 'animal-profile.html'));
router.get('/health-records', requireAuthPage, (req, res) => sendView(res, 'health-records.html'));
router.get('/vaccinations', requireAuthPage, (req, res) => sendView(res, 'vaccinations.html'));
router.get('/reminders', requireAuthPage, (req, res) => sendView(res, 'reminders.html'));
router.get('/doctors', requireAuthPage, (req, res) => sendView(res, 'doctors.html'));
router.get('/reports', requireAuthPage, (req, res) => sendView(res, 'reports.html'));
router.get('/settings', requireAuthPage, (req, res) => sendView(res, 'settings.html'));

module.exports = router;
