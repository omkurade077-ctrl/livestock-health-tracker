const VaccinationModel = require('../models/vaccinationModel');
const DoctorModel = require('../models/doctorModel');
const NotificationModel = require('../models/notificationModel');
const {
  isNonEmptyString,
  isValidDate,
  sanitizePositiveInt,
  cleanString,
  cleanNullableString,
  todayISO
} = require('../middleware/validators');

const ReminderController = {
  async list(req, res, next) {
    try {
      const userId = req.session.userId;
      const [reminders, notifications, unreadCount] = await Promise.all([
        VaccinationModel.getReminders(userId),
        NotificationModel.getRecent(userId, 20),
        NotificationModel.getUnreadCount(userId)
      ]);

      return res.json({
        success: true,
        data: {
          overdue: reminders.overdue,
          due7Days: reminders.due7Days,
          due30Days: reminders.due30Days,
          counts: {
            overdue: reminders.overdue.length,
            due7Days: reminders.due7Days.length,
            due30Days: reminders.due30Days.length,
            total: reminders.overdue.length + reminders.due7Days.length + reminders.due30Days.length
          },
          notifications,
          unreadCount
        }
      });
    } catch (err) {
      return next(err);
    }
  },

  /**
   * Marks an upcoming/overdue vaccination reminder as completed.
   * Optionally logs the newly administered dose (preserving full vaccination history)
   * with a user-entered recommended next due date (never auto-generated).
   */
  async markCompleted(req, res, next) {
    try {
      const userId = req.session.userId;
      const id = sanitizePositiveInt(req.params.id);
      if (!id) {
        return res.status(400).json({ success: false, message: 'Invalid reminder ID.' });
      }

      const existing = await VaccinationModel.findById(userId, id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Vaccination reminder not found.' });
      }

      await VaccinationModel.markReminderCompleted(userId, id);

      const logNewDose = req.body.log_new_dose !== false;
      let newRecord = null;

      if (logNewDose) {
        const vaccination_date = isValidDate(req.body.vaccination_date) ? req.body.vaccination_date.trim() : todayISO();
        const next_due_date = isValidDate(req.body.next_due_date) ? req.body.next_due_date.trim() : null;
        const vaccine_dose = cleanString(req.body.vaccine_dose || existing.vaccine_dose, 80);
        const doctor_id = sanitizePositiveInt(req.body.doctor_id) || existing.doctor_id;
        let doctor_name = cleanString(req.body.doctor_name || existing.doctor_name, 120);
        const notes = cleanNullableString(req.body.notes, 2000);

        if (doctor_id) {
          const doc = await DoctorModel.findById(userId, doctor_id);
          if (doc) doctor_name = doc.doctor_name;
        }
        if (!isNonEmptyString(doctor_name)) doctor_name = existing.doctor_name;

        const newId = await VaccinationModel.create(userId, {
          animal_id: existing.animal_id,
          doctor_id,
          doctor_name,
          vaccine_name: existing.vaccine_name,
          disease_prevented: existing.disease_prevented,
          vaccination_date,
          next_due_date,
          vaccine_dose,
          is_reminder_completed: 0,
          notes: notes || `Completed scheduled reminder for ${existing.vaccine_name}.`
        });
        newRecord = await VaccinationModel.findById(userId, newId);
      }

      await NotificationModel.create({
        user_id: userId,
        animal_id: existing.animal_id,
        vaccination_id: newRecord ? newRecord.id : existing.id,
        notification_type: 'vaccination_reminder',
        title: `Reminder Completed: ${existing.vaccine_name}`,
        message: `${existing.animal_name} (${existing.animal_code}) vaccination marked as completed.`,
        priority: 'low'
      });

      return res.json({
        success: true,
        message: 'Vaccination reminder marked as completed.',
        data: { completedId: id, newRecord }
      });
    } catch (err) {
      return next(err);
    }
  },

  async markNotificationsRead(req, res, next) {
    try {
      await NotificationModel.markAllRead(req.session.userId);
      return res.json({ success: true, message: 'All notifications marked as read.' });
    } catch (err) {
      return next(err);
    }
  }
};

module.exports = ReminderController;
