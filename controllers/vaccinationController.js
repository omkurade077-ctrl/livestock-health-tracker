const VaccinationModel = require('../models/vaccinationModel');
const AnimalModel = require('../models/animalModel');
const DoctorModel = require('../models/doctorModel');
const NotificationModel = require('../models/notificationModel');
const {
  isNonEmptyString,
  isValidDate,
  sanitizePositiveInt,
  cleanString,
  cleanNullableString
} = require('../middleware/validators');

const VALID_STATUS_FILTERS = ['Completed', 'Upcoming', 'Overdue'];

const VaccinationController = {
  async list(req, res, next) {
    try {
      const search = cleanString(req.query.search, 100);
      const status = VALID_STATUS_FILTERS.includes(req.query.status) ? req.query.status : '';
      const startDate = isValidDate(req.query.startDate) ? req.query.startDate : '';
      const endDate = isValidDate(req.query.endDate) ? req.query.endDate : '';
      const animalId = sanitizePositiveInt(req.query.animalId);

      const records = await VaccinationModel.findAll(req.session.userId, {
        search,
        status,
        startDate,
        endDate,
        animalId
      });
      return res.json({ success: true, data: records });
    } catch (err) {
      return next(err);
    }
  },

  async getById(req, res, next) {
    try {
      const id = sanitizePositiveInt(req.params.id);
      if (!id) {
        return res.status(400).json({ success: false, message: 'Invalid vaccination ID.' });
      }
      const record = await VaccinationModel.findById(req.session.userId, id);
      if (!record) {
        return res.status(404).json({ success: false, message: 'Vaccination record not found.' });
      }
      return res.json({ success: true, data: record });
    } catch (err) {
      return next(err);
    }
  },

  async create(req, res, next) {
    try {
      const userId = req.session.userId;
      const animal_id = sanitizePositiveInt(req.body.animal_id);
      const doctor_id = sanitizePositiveInt(req.body.doctor_id);
      let doctor_name = cleanString(req.body.doctor_name, 120);
      const vaccine_name = cleanString(req.body.vaccine_name, 150);
      const disease_prevented = cleanString(req.body.disease_prevented, 150);
      const vaccination_date = isValidDate(req.body.vaccination_date) ? req.body.vaccination_date.trim() : '';
      const next_due_date = isValidDate(req.body.next_due_date) ? req.body.next_due_date.trim() : null;
      const vaccine_dose = cleanString(req.body.vaccine_dose, 80);
      const notes = cleanNullableString(req.body.notes, 2000);

      if (!animal_id) {
        return res.status(400).json({ success: false, message: 'Please select an animal.' });
      }
      const animal = await AnimalModel.findById(userId, animal_id);
      if (!animal) {
        return res.status(404).json({ success: false, message: 'Selected animal not found.' });
      }

      if (doctor_id) {
        const doc = await DoctorModel.findById(userId, doctor_id);
        if (!doc) {
          return res.status(404).json({ success: false, message: 'Selected veterinary doctor not found.' });
        }
        doctor_name = doc.doctor_name;
      }

      if (!isNonEmptyString(vaccine_name) || !isNonEmptyString(disease_prevented) || !vaccination_date || !isNonEmptyString(vaccine_dose) || !isNonEmptyString(doctor_name)) {
        return res.status(400).json({ success: false, message: 'Animal, vaccine name, disease prevented, vaccination date, dose, and doctor are required.' });
      }

      const insertId = await VaccinationModel.create(userId, {
        animal_id,
        doctor_id,
        doctor_name,
        vaccine_name,
        disease_prevented,
        vaccination_date,
        next_due_date,
        vaccine_dose,
        is_reminder_completed: 0,
        notes
      });

      const created = await VaccinationModel.findById(userId, insertId);

      await NotificationModel.create({
        user_id: userId,
        animal_id,
        vaccination_id: insertId,
        notification_type: 'vaccination_activity',
        title: `Vaccination Recorded: ${vaccine_name}`,
        message: `${animal.animal_name} (${animal.animal_code}) vaccinated on ${vaccination_date}${next_due_date ? `. Next due: ${next_due_date}.` : '.'}`,
        priority: created.vaccination_status === 'Overdue' ? 'high' : created.vaccination_status === 'Upcoming' ? 'medium' : 'low',
        due_date: next_due_date
      });

      return res.status(201).json({
        success: true,
        message: 'Vaccination record added successfully.',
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
        return res.status(400).json({ success: false, message: 'Invalid vaccination ID.' });
      }
      const existing = await VaccinationModel.findById(userId, id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Vaccination record not found.' });
      }

      const animal_id = sanitizePositiveInt(req.body.animal_id) || existing.animal_id;
      const animal = await AnimalModel.findById(userId, animal_id);
      if (!animal) {
        return res.status(404).json({ success: false, message: 'Selected animal not found.' });
      }

      const doctor_id = sanitizePositiveInt(req.body.doctor_id);
      let doctor_name = cleanString(req.body.doctor_name, 120);
      if (doctor_id) {
        const doc = await DoctorModel.findById(userId, doctor_id);
        if (!doc) {
          return res.status(404).json({ success: false, message: 'Selected veterinary doctor not found.' });
        }
        doctor_name = doc.doctor_name;
      }

      const vaccine_name = cleanString(req.body.vaccine_name, 150);
      const disease_prevented = cleanString(req.body.disease_prevented, 150);
      const vaccination_date = isValidDate(req.body.vaccination_date) ? req.body.vaccination_date.trim() : '';
      const next_due_date = isValidDate(req.body.next_due_date) ? req.body.next_due_date.trim() : null;
      const vaccine_dose = cleanString(req.body.vaccine_dose, 80);
      const notes = cleanNullableString(req.body.notes, 2000);
      const is_reminder_completed =
        req.body.is_reminder_completed !== undefined
          ? (req.body.is_reminder_completed ? 1 : 0)
          : existing.is_reminder_completed;

      if (!isNonEmptyString(vaccine_name) || !isNonEmptyString(disease_prevented) || !vaccination_date || !isNonEmptyString(vaccine_dose) || !isNonEmptyString(doctor_name)) {
        return res.status(400).json({ success: false, message: 'Please fill all required vaccination fields.' });
      }

      await VaccinationModel.update(userId, id, {
        animal_id,
        doctor_id,
        doctor_name,
        vaccine_name,
        disease_prevented,
        vaccination_date,
        next_due_date,
        vaccine_dose,
        is_reminder_completed,
        notes
      });

      const updated = await VaccinationModel.findById(userId, id);
      return res.json({
        success: true,
        message: 'Vaccination record updated successfully.',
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
        return res.status(400).json({ success: false, message: 'Invalid vaccination ID.' });
      }
      const existing = await VaccinationModel.findById(userId, id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Vaccination record not found.' });
      }
      await VaccinationModel.delete(userId, id);
      return res.json({ success: true, message: 'Vaccination record deleted successfully.' });
    } catch (err) {
      return next(err);
    }
  }
};

module.exports = VaccinationController;
