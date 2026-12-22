const DoctorModel = require('../models/doctorModel');
const NotificationModel = require('../models/notificationModel');
const {
  isNonEmptyString,
  isValidEmail,
  isValidPhone,
  sanitizePositiveInt,
  cleanString,
  cleanNullableString
} = require('../middleware/validators');

const DoctorController = {
  async list(req, res, next) {
    try {
      const search = cleanString(req.query.search, 100);
      const doctors = await DoctorModel.findAll(req.session.userId, search);
      return res.json({ success: true, data: doctors });
    } catch (err) {
      return next(err);
    }
  },

  async getById(req, res, next) {
    try {
      const id = sanitizePositiveInt(req.params.id);
      if (!id) {
        return res.status(400).json({ success: false, message: 'Invalid doctor ID.' });
      }
      const doctor = await DoctorModel.findById(req.session.userId, id);
      if (!doctor) {
        return res.status(404).json({ success: false, message: 'Veterinary doctor not found.' });
      }
      return res.json({ success: true, data: doctor });
    } catch (err) {
      return next(err);
    }
  },

  async create(req, res, next) {
    try {
      const userId = req.session.userId;
      const doctor_name = cleanString(req.body.doctor_name, 120);
      const qualification = cleanString(req.body.qualification, 150);
      const phone_number = cleanString(req.body.phone_number, 25);
      const email = cleanNullableString(req.body.email, 150);
      const address = cleanNullableString(req.body.address, 1000);
      const specialization = cleanNullableString(req.body.specialization, 150);

      if (!isNonEmptyString(doctor_name) || !isNonEmptyString(qualification)) {
        return res.status(400).json({ success: false, message: 'Doctor name and qualification are required.' });
      }
      if (!isValidPhone(phone_number)) {
        return res.status(400).json({ success: false, message: 'Please enter a valid phone number.' });
      }
      if (email && !isValidEmail(email)) {
        return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
      }

      const insertId = await DoctorModel.create(userId, {
        doctor_name,
        qualification,
        phone_number,
        email,
        address,
        specialization
      });

      await NotificationModel.create({
        user_id: userId,
        notification_type: 'doctor_activity',
        title: 'Veterinary Doctor Added',
        message: `${doctor_name} (${qualification}) was added to your directory.`,
        priority: 'low'
      });

      const created = await DoctorModel.findById(userId, insertId);
      return res.status(201).json({
        success: true,
        message: 'Veterinary doctor added successfully.',
        data: created
      });
    } catch (err) {
      return next(err);
    }
  },

  async update(req, res, next) {
    try {
      const userId = req.session.userId;
      const id = sanitizePositiveInt(req.params.id);
      if (!id) {
        return res.status(400).json({ success: false, message: 'Invalid doctor ID.' });
      }
      const existing = await DoctorModel.findById(userId, id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Veterinary doctor not found.' });
      }

      const doctor_name = cleanString(req.body.doctor_name, 120);
      const qualification = cleanString(req.body.qualification, 150);
      const phone_number = cleanString(req.body.phone_number, 25);
      const email = cleanNullableString(req.body.email, 150);
      const address = cleanNullableString(req.body.address, 1000);
      const specialization = cleanNullableString(req.body.specialization, 150);

      if (!isNonEmptyString(doctor_name) || !isNonEmptyString(qualification) || !isValidPhone(phone_number)) {
        return res.status(400).json({ success: false, message: 'Doctor name, qualification, and valid phone number are required.' });
      }
      if (email && !isValidEmail(email)) {
        return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
      }

      await DoctorModel.update(userId, id, {
        doctor_name,
        qualification,
        phone_number,
        email,
        address,
        specialization
      });

      const updated = await DoctorModel.findById(userId, id);
      return res.json({
        success: true,
        message: 'Doctor details updated successfully.',
        data: updated
      });
    } catch (err) {
      return next(err);
    }
  },

  async remove(req, res, next) {
    try {
      const userId = req.session.userId;
      const id = sanitizePositiveInt(req.params.id);
      if (!id) {
        return res.status(400).json({ success: false, message: 'Invalid doctor ID.' });
      }
      const existing = await DoctorModel.findById(userId, id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Veterinary doctor not found.' });
      }
      await DoctorModel.delete(userId, id);
      return res.json({ success: true, message: 'Veterinary doctor removed successfully.' });
    } catch (err) {
      return next(err);
    }
  }
};

module.exports = DoctorController;
