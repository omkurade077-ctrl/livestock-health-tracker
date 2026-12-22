const bcrypt = require('bcrypt');
const UserModel = require('../models/userModel');
const NotificationModel = require('../models/notificationModel');
const {
  isNonEmptyString,
  isValidEmail,
  isValidPhone,
  cleanString,
  sanitizePositiveInt
} = require('../middleware/validators');

const BCRYPT_ROUNDS = 12;

const AuthController = {
  async register(req, res, next) {
    try {
      const full_name = cleanString(req.body.full_name, 120);
      const email = cleanString(req.body.email, 150).toLowerCase();
      const phone_number = cleanString(req.body.phone_number, 25);
      const password = String(req.body.password || '');
      const confirm_password = String(req.body.confirm_password || '');
      const village = cleanString(req.body.village, 100);
      const district = cleanString(req.body.district, 100);
      const preferred_language = req.body.preferred_language === 'kn' ? 'kn' : 'en';

      if (!isNonEmptyString(full_name) || full_name.length < 2) {
        return res.status(400).json({ success: false, message: 'Full name must be at least 2 characters.' });
      }
      if (!isValidEmail(email)) {
        return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
      }
      if (!isValidPhone(phone_number)) {
        return res.status(400).json({ success: false, message: 'Please enter a valid phone number (7–15 digits).' });
      }
      if (password.length < 8) {
        return res.status(400).json({ success: false, message: 'Password must be at least 8 characters long.' });
      }
      if (password !== confirm_password) {
        return res.status(400).json({ success: false, message: 'Password and confirm password do not match.' });
      }
      if (!isNonEmptyString(village)) {
        return res.status(400).json({ success: false, message: 'Village name is required.' });
      }
      if (!isNonEmptyString(district)) {
        return res.status(400).json({ success: false, message: 'District name is required.' });
      }

      const existing = await UserModel.findByEmail(email);
      if (existing) {
        return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
      }

      const password_hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
      const userId = await UserModel.create({
        full_name,
        email,
        phone_number,
        password_hash,
        village,
        district,
        preferred_language
      });

      await NotificationModel.create({
        user_id: userId,
        notification_type: 'system',
        title: 'Welcome to Livestock Health Tracker',
        message: 'Your account is ready. Start by registering your animals and veterinary doctors.',
        priority: 'low'
      });

      req.session.regenerate((err) => {
        if (err) return next(err);
        req.session.userId = userId;
        req.session.userName = full_name;
        req.session.userEmail = email;
        req.session.save((saveErr) => {
          if (saveErr) return next(saveErr);
          return res.status(201).json({
            success: true,
            message: 'Registration successful! Redirecting to dashboard...',
            data: { id: userId, full_name, email, phone_number, village, district, preferred_language }
          });
        });
      });
    } catch (err) {
      return next(err);
    }
  },

  async login(req, res, next) {
    try {
      const email = cleanString(req.body.email, 150).toLowerCase();
      const password = String(req.body.password || '');

      if (!isValidEmail(email) || !password) {
        return res.status(400).json({ success: false, message: 'Please enter a valid email and password.' });
      }

      const user = await UserModel.findByEmail(email);
      if (!user) {
        return res.status(401).json({ success: false, message: 'Invalid email or password.' });
      }

      const match = await bcrypt.compare(password, user.password_hash);
      if (!match) {
        return res.status(401).json({ success: false, message: 'Invalid email or password.' });
      }

      req.session.regenerate((err) => {
        if (err) return next(err);
        req.session.userId = user.id;
        req.session.userName = user.full_name;
        req.session.userEmail = user.email;
        req.session.save((saveErr) => {
          if (saveErr) return next(saveErr);
          return res.json({
            success: true,
            message: 'Login successful!',
            data: {
              id: user.id,
              full_name: user.full_name,
              email: user.email,
              phone_number: user.phone_number,
              village: user.village,
              district: user.district,
              role: user.role,
              reminder_days_before: user.reminder_days_before,
              preferred_language: user.preferred_language || 'en'
            }
          });
        });
      });
    } catch (err) {
      return next(err);
    }
  },

  logout(req, res) {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ success: false, message: 'Could not log out. Please try again.' });
      }
      res.clearCookie('lht.sid');
      return res.json({ success: true, message: 'Logged out successfully.' });
    });
  },

  async me(req, res, next) {
    try {
      const user = await UserModel.findById(req.session.userId);
      if (!user) {
        req.session.destroy(() => {});
        return res.status(401).json({ success: false, message: 'Session expired. Please log in again.' });
      }
      return res.json({ success: true, data: user });
    } catch (err) {
      return next(err);
    }
  },

  async updateProfile(req, res, next) {
    try {
      const full_name = cleanString(req.body.full_name, 120);
      const phone_number = cleanString(req.body.phone_number, 25);
      const village = cleanString(req.body.village, 100);
      const district = cleanString(req.body.district, 100);
      const reminderDays = sanitizePositiveInt(req.body.reminder_days_before) || 7;
      const preferred_language = req.body.preferred_language === 'kn' ? 'kn' : 'en';

      if (!isNonEmptyString(full_name) || full_name.length < 2) {
        return res.status(400).json({ success: false, message: 'Full name must be at least 2 characters.' });
      }
      if (!isValidPhone(phone_number)) {
        return res.status(400).json({ success: false, message: 'Please enter a valid phone number.' });
      }
      if (!isNonEmptyString(village) || !isNonEmptyString(district)) {
        return res.status(400).json({ success: false, message: 'Village and district are required.' });
      }

      const clampedDays = Math.min(90, Math.max(1, reminderDays));
      await UserModel.updateProfile(req.session.userId, {
        full_name,
        phone_number,
        village,
        district,
        reminder_days_before: clampedDays,
        preferred_language
      });

      req.session.userName = full_name;
      req.session.preferredLanguage = preferred_language;
      const updated = await UserModel.findById(req.session.userId);
      return res.json({
        success: true,
        message: 'Profile settings updated successfully.',
        data: updated
      });
    } catch (err) {
      return next(err);
    }
  },

  async updateLanguage(req, res, next) {
    try {
      const lang = req.body && req.body.preferred_language;
      if (lang !== 'en' && lang !== 'kn') {
        return res.status(400).json({
          success: false,
          message: 'Please select a valid language (en or kn).'
        });
      }
      await UserModel.updateLanguage(req.session.userId, lang);
      req.session.preferredLanguage = lang;
      return res.json({
        success: true,
        message: lang === 'kn' ? 'ಭಾಷೆಯನ್ನು ಕನ್ನಡಕ್ಕೆ ಬದಲಾಯಿಸಲಾಗಿದೆ.' : 'Language preference updated to English.',
        data: { preferred_language: lang }
      });
    } catch (err) {
      return next(err);
    }
  },

  async changePassword(req, res, next) {
    try {
      const current_password = String(req.body.current_password || '');
      const new_password = String(req.body.new_password || '');
      const confirm_password = String(req.body.confirm_password || '');

      if (!current_password || !new_password) {
        return res.status(400).json({ success: false, message: 'Current and new passwords are required.' });
      }
      if (new_password.length < 8) {
        return res.status(400).json({ success: false, message: 'New password must be at least 8 characters long.' });
      }
      if (new_password !== confirm_password) {
        return res.status(400).json({ success: false, message: 'New password and confirmation do not match.' });
      }

      const user = await UserModel.findByIdWithPassword(req.session.userId);
      if (!user) {
        return res.status(404).json({ success: false, message: 'User not found.' });
      }

      const valid = await bcrypt.compare(current_password, user.password_hash);
      if (!valid) {
        return res.status(400).json({ success: false, message: 'Current password is incorrect.' });
      }

      const newHash = await bcrypt.hash(new_password, BCRYPT_ROUNDS);
      await UserModel.updatePassword(req.session.userId, newHash);

      return res.json({ success: true, message: 'Password updated successfully.' });
    } catch (err) {
      return next(err);
    }
  }
};

module.exports = AuthController;
