const AnimalModel = require('../models/animalModel');
const HealthRecordModel = require('../models/healthRecordModel');
const VaccinationModel = require('../models/vaccinationModel');
const NotificationModel = require('../models/notificationModel');

const DashboardController = {
  async getOverview(req, res, next) {
    try {
      const userId = req.session.userId;

      const [animalStats, vaccinationStats, recentHealthRecords, reminders, recentActivities, unreadCount] =
        await Promise.all([
          AnimalModel.getStats(userId),
          VaccinationModel.getStats(userId),
          HealthRecordModel.getRecent(userId, 6),
          VaccinationModel.getReminders(userId),
          NotificationModel.getRecent(userId, 8),
          NotificationModel.getUnreadCount(userId)
        ]);

      const upcomingList = [...reminders.overdue, ...reminders.due7Days, ...reminders.due30Days].slice(0, 8);

      return res.json({
        success: true,
        data: {
          cards: {
            total_animals: Number(animalStats.summary.total_animals || 0),
            healthy_animals: Number(animalStats.summary.healthy_animals || 0),
            under_treatment: Number(animalStats.summary.under_treatment || 0),
            sick_animals: Number(animalStats.summary.sick_animals || 0),
            recovered_animals: Number(animalStats.summary.recovered_animals || 0),
            total_vaccinations: Number(vaccinationStats.total_vaccinations || 0),
            completed_vaccinations: Number(vaccinationStats.completed_count || 0),
            upcoming_vaccinations: Number(vaccinationStats.upcoming_count || 0),
            overdue_vaccinations: Number(vaccinationStats.overdue_count || 0)
          },
          charts: {
            animalsByType: animalStats.byType.map((row) => ({
              label: row.animal_type,
              count: Number(row.count || 0)
            })),
            vaccinationStatus: [
              { label: 'Completed', count: Number(vaccinationStats.completed_count || 0) },
              { label: 'Upcoming', count: Number(vaccinationStats.upcoming_count || 0) },
              { label: 'Overdue', count: Number(vaccinationStats.overdue_count || 0) }
            ]
          },
          recentHealthRecords,
          upcomingReminders: upcomingList,
          reminderCounts: {
            overdue: reminders.overdue.length,
            due7Days: reminders.due7Days.length,
            due30Days: reminders.due30Days.length
          },
          recentActivities,
          unreadNotifications: unreadCount
        }
      });
    } catch (err) {
      return next(err);
    }
  }
};

module.exports = DashboardController;
