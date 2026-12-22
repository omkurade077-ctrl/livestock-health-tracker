const express = require('express');
const router = express.Router();
const HealthController = require('../controllers/healthController');
const { requireAuthAPI } = require('../middleware/auth');

router.use(requireAuthAPI);
router.get('/', HealthController.list);
router.get('/:id', HealthController.getById);
router.post('/', HealthController.create);
router.put('/:id', HealthController.update);
router.delete('/:id', HealthController.remove);

module.exports = router;
