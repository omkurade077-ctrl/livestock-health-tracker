const HealthRecordModel = require('../models/healthRecordModel');
const AnimalModel = require('../models/animalModel');
const DoctorModel = require('../models/doctorModel');
const NotificationModel = require('../models/notificationModel');
const {
  HEALTH_STATUSES,
  isNonEmptyString,
  isValidDate,
  sanitizePositiveInt,
  cleanString,
  cleanNullableString
} = require('../middleware/validators');

const HealthController = {
  async list(req, res, next) {
    try {
      const search = cleanString(req.query.search, 100);
      const status = HEALTH_STATUSES.includes(req.query.status) ? req.query.status : '';
      const startDate = isValidDate(req.query.startDate) ? req.query.startDate : '';
      const endDate = isValidDate(req.query.endDate) ? req.query.endDate : '';
      const animalId = sanitizePositiveInt(req.query.animalId);

      const records = await HealthRecordModel.findAll(req.session.userId, {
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
        return res.status(400).json({ success: false, message: 'Invalid health record ID.' });
      }
      const record = await HealthRecordModel.findById(req.session.userId, id);
      if (!record) {
        return res.status(404).json({ success: false, message: 'Health record not found.' });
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
      const examination_date = isValidDate(req.body.examination_date) ? req.body.examination_date.trim() : '';
      const symptoms = cleanString(req.body.symptoms, 2000);
      const disease_name = cleanNullableString(req.body.disease_name, 150);
      const diagnosis = cleanString(req.body.diagnosis, 2000);
      const treatment_given = cleanString(req.body.treatment_given, 2000);
      const medicines_prescribed = cleanNullableString(req.body.medicines_prescribed, 2000);
      const health_status = HEALTH_STATUSES.includes(req.body.health_status) ? req.body.health_status : '';
      const next_checkup_date = isValidDate(req.body.next_checkup_date) ? req.body.next_checkup_date.trim() : null;
      const additional_notes = cleanNullableString(req.body.additional_notes, 2000);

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
      if (!isNonEmptyString(doctor_name)) {
        return res.status(400).json({ success: false, message: 'Veterinary doctor name is required.' });
      }
      if (!examination_date) {
        return res.status(400).json({ success: false, message: 'Valid examination date is required.' });
      }
      if (!isNonEmptyString(symptoms) || !isNonEmptyString(diagnosis) || !isNonEmptyString(treatment_given)) {
        return res.status(400).json({ success: false, message: 'Symptoms, diagnosis, and treatment are required.' });
      }
      if (!health_status) {
        return res.status(400).json({ success: false, message: 'Please select a valid health status.' });
      }

      const insertId = await HealthRecordModel.create(userId, {
        animal_id,
        doctor_id,
        doctor_name,
        examination_date,
        symptoms,
        disease_name,
        diagnosis,
        treatment_given,
        medicines_prescribed,
        health_status,
        next_checkup_date,
        additional_notes
      });

      // Keep animal's current health status synchronized with the latest record
      await AnimalModel.updateHealthStatus(userId, animal_id, health_status);

      await NotificationModel.create({
        user_id: userId,
        animal_id,
        notification_type: 'health_record',
        title: `Health Record Added: ${animal.animal_name}`,
        message: `${disease_name || 'Examination'} recorded on ${examination_date} — Status: ${health_status}.`,
        priority: health_status === 'Sick' ? 'high' : health_status === 'Under Treatment' ? 'medium' : 'low',
        due_date: next_checkup_date
      });

      const created = await HealthRecordModel.findById(userId, insertId);
      return res.status(201).json({
        success: true,
        message: 'Health record saved successfully.',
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
        return res.status(400).json({ success: false, message: 'Invalid health record ID.' });
      }
      const existing = await HealthRecordModel.findById(userId, id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Health record not found.' });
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

      const examination_date = isValidDate(req.body.examination_date) ? req.body.examination_date.trim() : '';
      const symptoms = cleanString(req.body.symptoms, 2000);
      const disease_name = cleanNullableString(req.body.disease_name, 150);
      const diagnosis = cleanString(req.body.diagnosis, 2000);
      const treatment_given = cleanString(req.body.treatment_given, 2000);
      const medicines_prescribed = cleanNullableString(req.body.medicines_prescribed, 2000);
      const health_status = HEALTH_STATUSES.includes(req.body.health_status) ? req.body.health_status : '';
      const next_checkup_date = isValidDate(req.body.next_checkup_date) ? req.body.next_checkup_date.trim() : null;
      const additional_notes = cleanNullableString(req.body.additional_notes, 2000);

      if (!isNonEmptyString(doctor_name) || !examination_date || !isNonEmptyString(symptoms) || !isNonEmptyString(diagnosis) || !isNonEmptyString(treatment_given) || !health_status) {
        return res.status(400).json({ success: false, message: 'Please fill all required health record fields.' });
      }

      await HealthRecordModel.update(userId, id, {
        animal_id,
        doctor_id,
        doctor_name,
        examination_date,
        symptoms,
        disease_name,
        diagnosis,
        treatment_given,
        medicines_prescribed,
        health_status,
        next_checkup_date,
        additional_notes
      });

      await AnimalModel.updateHealthStatus(userId, animal_id, health_status);

      const updated = await HealthRecordModel.findById(userId, id);
      return res.json({
        success: true,
        message: 'Health record updated successfully.',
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
        return res.status(400).json({ success: false, message: 'Invalid health record ID.' });
      }
      const existing = await HealthRecordModel.findById(userId, id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Health record not found.' });
      }
      await HealthRecordModel.delete(userId, id);
      return res.json({ success: true, message: 'Health record deleted successfully.' });
    } catch (err) {
      return next(err);
    }
  }
};

module.exports = HealthController;
