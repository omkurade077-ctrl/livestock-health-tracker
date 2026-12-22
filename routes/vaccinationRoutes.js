const express = require('express');
const router = express.Router();
const VaccinationController = require('../controllers/vaccinationController');
const { requireAuthAPI } = require('../middleware/auth');

router.use(requireAuthAPI);
router.get('/', VaccinationController.list);
router.get('/:id', VaccinationController.getById);
router.post('/', VaccinationController.create);
router.put('/:id', VaccinationController.update);
router.delete('/:id', VaccinationController.remove);

module.exports = router;
