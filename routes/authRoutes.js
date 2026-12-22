const express = require('express');
const router = express.Router();
const AuthController = require('../controllers/authController');
const { requireAuthAPI } = require('../middleware/auth');

router.post('/register', AuthController.register);
router.post('/login', AuthController.login);
router.post('/logout', AuthController.logout);
router.get('/me', requireAuthAPI, AuthController.me);
router.put('/profile', requireAuthAPI, AuthController.updateProfile);
router.put('/language', requireAuthAPI, AuthController.updateLanguage);
router.put('/password', requireAuthAPI, AuthController.changePassword);

module.exports = router;
