const AnimalModel = require('../models/animalModel');
const HealthRecordModel = require('../models/healthRecordModel');
const VaccinationModel = require('../models/vaccinationModel');
const NotificationModel = require('../models/notificationModel');
const {
  ANIMAL_TYPES,
  GENDERS,
  HEALTH_STATUSES,
  isNonEmptyString,
  isValidDate,
  sanitizePositiveInt,
  cleanString,
  cleanNullableString,
  todayISO,
  calculateAgeFromDOB
} = require('../middleware/validators');

const AnimalController = {
  async list(req, res, next) {
    try {
      const search = cleanString(req.query.search, 100);
      const type = ANIMAL_TYPES.includes(req.query.type) ? req.query.type : '';
      const status = HEALTH_STATUSES.includes(req.query.status) ? req.query.status : '';
      const animals = await AnimalModel.findAll(req.session.userId, { search, type, status });
      return res.json({ success: true, data: animals });
    } catch (err) {
      return next(err);
    }
  },

  async getById(req, res, next) {
    try {
      const id = sanitizePositiveInt(req.params.id);
      if (!id) {
        return res.status(400).json({ success: false, message: 'Invalid animal ID.' });
      }
      const animal = await AnimalModel.findById(req.session.userId, id);
      if (!animal) {
        return res.status(404).json({ success: false, message: 'Animal not found.' });
      }
      return res.json({ success: true, data: animal });
    } catch (err) {
      return next(err);
    }
  },

  async getProfile(req, res, next) {
    try {
      const id = sanitizePositiveInt(req.params.id);
      if (!id) {
        return res.status(400).json({ success: false, message: 'Invalid animal ID.' });
      }
      const animal = await AnimalModel.findById(req.session.userId, id);
      if (!animal) {
        return res.status(404).json({ success: false, message: 'Animal not found.' });
      }
      const [healthRecords, vaccinations] = await Promise.all([
        HealthRecordModel.findByAnimalChronological(req.session.userId, id),
        VaccinationModel.findByAnimal(req.session.userId, id)
      ]);

      return res.json({
        success: true,
        data: {
          animal,
          healthRecords,
          vaccinations
        }
      });
    } catch (err) {
      return next(err);
    }
  },

  async create(req, res, next) {
    try {
      const userId = req.session.userId;
      const animal_name = cleanString(req.body.animal_name, 100);
      const animal_type = cleanString(req.body.animal_type, 30);
      const breed = cleanString(req.body.breed, 100);
      const gender = cleanString(req.body.gender, 20);
      const date_of_birth = isValidDate(req.body.date_of_birth) ? req.body.date_of_birth.trim() : null;
      let age = cleanNullableString(req.body.age, 50);
      const weightRaw = req.body.weight_kg !== '' && req.body.weight_kg !== undefined && req.body.weight_kg !== null ? Number(req.body.weight_kg) : null;
      const color = cleanNullableString(req.body.color, 60);
      const tag_number = cleanString(req.body.tag_number, 60);
      const owner_name = cleanString(req.body.owner_name, 120);
      const health_status = HEALTH_STATUSES.includes(req.body.health_status) ? req.body.health_status : 'Healthy';
      const registration_date = isValidDate(req.body.registration_date) ? req.body.registration_date.trim() : todayISO();
      const notes = cleanNullableString(req.body.notes, 2000);

      if (!isNonEmptyString(animal_name)) {
        return res.status(400).json({ success: false, message: 'Animal name is required.' });
      }
      if (!ANIMAL_TYPES.includes(animal_type)) {
        return res.status(400).json({ success: false, message: 'Please select a valid animal type.' });
      }
      if (!isNonEmptyString(breed)) {
        return res.status(400).json({ success: false, message: 'Breed is required.' });
      }
      if (!GENDERS.includes(gender)) {
        return res.status(400).json({ success: false, message: 'Please select a valid gender.' });
      }
      if (!isNonEmptyString(tag_number)) {
        return res.status(400).json({ success: false, message: 'Identification / tag number is required.' });
      }
      if (!isNonEmptyString(owner_name)) {
        return res.status(400).json({ success: false, message: 'Owner name is required.' });
      }
      if (weightRaw !== null && (Number.isNaN(weightRaw) || weightRaw < 0 || weightRaw > 5000)) {
        return res.status(400).json({ success: false, message: 'Weight must be a valid number between 0 and 5000 kg.' });
      }
      if (!age && date_of_birth) {
        age = calculateAgeFromDOB(date_of_birth);
      }

      const duplicateTag = await AnimalModel.findByTag(userId, tag_number);
      if (duplicateTag) {
        return res.status(409).json({ success: false, message: `Tag number "${tag_number}" is already registered.` });
      }

      const animal_code = await AnimalModel.generateAnimalCode();
      const insertId = await AnimalModel.create(userId, {
        animal_code,
        animal_name,
        animal_type,
        breed,
        gender,
        age,
        date_of_birth,
        weight_kg: weightRaw,
        color,
        tag_number,
        owner_name,
        health_status,
        registration_date,
        notes
      });

      await NotificationModel.create({
        user_id: userId,
        animal_id: insertId,
        notification_type: 'animal_activity',
        title: 'New Animal Registered',
        message: `${animal_name} (${animal_code}, ${animal_type}) was added to your herd.`,
        priority: 'low'
      });

      const created = await AnimalModel.findById(userId, insertId);
      return res.status(201).json({
        success: true,
        message: `Animal "${animal_name}" registered with ID ${animal_code}.`,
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
        return res.status(400).json({ success: false, message: 'Invalid animal ID.' });
      }
      const existing = await AnimalModel.findById(userId, id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Animal not found.' });
      }

      const animal_name = cleanString(req.body.animal_name, 100);
      const animal_type = cleanString(req.body.animal_type, 30);
      const breed = cleanString(req.body.breed, 100);
      const gender = cleanString(req.body.gender, 20);
      const date_of_birth = isValidDate(req.body.date_of_birth) ? req.body.date_of_birth.trim() : null;
      let age = cleanNullableString(req.body.age, 50);
      const weightRaw = req.body.weight_kg !== '' && req.body.weight_kg !== undefined && req.body.weight_kg !== null ? Number(req.body.weight_kg) : null;
      const color = cleanNullableString(req.body.color, 60);
      const tag_number = cleanString(req.body.tag_number, 60);
      const owner_name = cleanString(req.body.owner_name, 120);
      const health_status = HEALTH_STATUSES.includes(req.body.health_status) ? req.body.health_status : existing.health_status;
      const registration_date = isValidDate(req.body.registration_date) ? req.body.registration_date.trim() : existing.registration_date;
      const notes = cleanNullableString(req.body.notes, 2000);

      if (!isNonEmptyString(animal_name) || !ANIMAL_TYPES.includes(animal_type) || !isNonEmptyString(breed) || !GENDERS.includes(gender) || !isNonEmptyString(tag_number) || !isNonEmptyString(owner_name)) {
        return res.status(400).json({ success: false, message: 'Please fill all required animal fields accurately.' });
      }
      if (weightRaw !== null && (Number.isNaN(weightRaw) || weightRaw < 0 || weightRaw > 5000)) {
        return res.status(400).json({ success: false, message: 'Weight must be a valid number between 0 and 5000 kg.' });
      }
      if (!age && date_of_birth) {
        age = calculateAgeFromDOB(date_of_birth);
      }

      const duplicateTag = await AnimalModel.findByTag(userId, tag_number, id);
      if (duplicateTag) {
        return res.status(409).json({ success: false, message: `Tag number "${tag_number}" is already used by another animal.` });
      }

      await AnimalModel.update(userId, id, {
        animal_name,
        animal_type,
        breed,
        gender,
        age,
        date_of_birth,
        weight_kg: weightRaw,
        color,
        tag_number,
        owner_name,
        health_status,
        registration_date,
        notes
      });

      const updated = await AnimalModel.findById(userId, id);
      return res.json({
        success: true,
        message: 'Animal details updated successfully.',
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
        return res.status(400).json({ success: false, message: 'Invalid animal ID.' });
      }
      const existing = await AnimalModel.findById(userId, id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Animal not found.' });
      }

      await AnimalModel.delete(userId, id);
      await NotificationModel.create({
        user_id: userId,
        notification_type: 'animal_activity',
        title: 'Animal Removed',
        message: `${existing.animal_name} (${existing.animal_code}) and its linked records were deleted.`,
        priority: 'medium'
      });

      return res.json({ success: true, message: 'Animal deleted successfully.' });
    } catch (err) {
      return next(err);
    }
  }
};

module.exports = AnimalController;
