const express = require('express');
const router = express.Router();
const DoctorController = require('../controllers/doctorController');
const { requireAuthAPI } = require('../middleware/auth');

router.use(requireAuthAPI);
router.get('/', DoctorController.list);
router.get('/:id', DoctorController.getById);
router.post('/', DoctorController.create);
router.put('/:id', DoctorController.update);
router.delete('/:id', DoctorController.remove);

module.exports = router;
