const express = require('express');
const router = express.Router();
const ReportController = require('../controllers/reportController');
const { requireAuthAPI } = require('../middleware/auth');

router.use(requireAuthAPI);
router.get('/:type/csv', ReportController.exportCsv);
router.get('/:type', ReportController.getReport);

module.exports = router;
