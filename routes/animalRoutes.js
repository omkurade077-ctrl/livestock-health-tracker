const express = require('express');
const router = express.Router();
const AnimalController = require('../controllers/animalController');
const { requireAuthAPI } = require('../middleware/auth');

router.use(requireAuthAPI);
router.get('/', AnimalController.list);
router.get('/:id/profile', AnimalController.getProfile);
router.get('/:id', AnimalController.getById);
router.post('/', AnimalController.create);
router.put('/:id', AnimalController.update);
router.delete('/:id', AnimalController.remove);

module.exports = router;
