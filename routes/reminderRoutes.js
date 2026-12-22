const express = require('express');
const router = express.Router();
const ReminderController = require('../controllers/reminderController');
const { requireAuthAPI } = require('../middleware/auth');

router.use(requireAuthAPI);
router.get('/', ReminderController.list);
router.post('/:id/complete', ReminderController.markCompleted);
router.post('/notifications/read', ReminderController.markNotificationsRead);

module.exports = router;
