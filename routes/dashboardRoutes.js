const express = require('express');
const router = express.Router();
const DashboardController = require('../controllers/dashboardController');
const { requireAuthAPI } = require('../middleware/auth');

router.use(requireAuthAPI);
router.get('/', DashboardController.getOverview);

module.exports = router;
