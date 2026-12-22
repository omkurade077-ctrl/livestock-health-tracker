const { pool } = require('../config/database');
const { calculateVaccinationStatus, todayISO } = require('../middleware/validators');

const VaccinationModel = {
  /**
   * Synchronizes dynamically calculated statuses into rows returned from DB.
   */
  decorateRows(rows) {
    const today = todayISO();
    return rows.map((row) => ({
      ...row,
      vaccination_status: calculateVaccinationStatus(row, today)
    }));
  },

  /**
   * Updates stored vaccination_status in MySQL so SQL reports/queries remain consistent.
   */
  async syncStatuses(userId) {
    const today = todayISO();
    await pool.execute(
      `UPDATE vaccinations
       SET vaccination_status = CASE
         WHEN is_reminder_completed = 1 THEN 'Completed'
         WHEN next_due_date IS NOT NULL AND next_due_date < ? THEN 'Overdue'
         WHEN next_due_date IS NOT NULL AND next_due_date >= ? THEN 'Upcoming'
         WHEN vaccination_date > ? THEN 'Upcoming'
         ELSE 'Completed'
       END
       WHERE user_id = ?`,
      [today, today, today, userId]
    );
  },

  async findAll(userId, { search = '', status = '', startDate = '', endDate = '', animalId = null } = {}) {
    await this.syncStatuses(userId);
    const conditions = ['v.user_id = ?'];
    const params = [userId];

    if (animalId) {
      conditions.push('v.animal_id = ?');
      params.push(animalId);
    }

    if (search) {
      conditions.push(
        '(a.animal_code LIKE ? OR a.animal_name LIKE ? OR a.tag_number LIKE ? OR v.vaccine_name LIKE ? OR v.disease_prevented LIKE ? OR v.doctor_name LIKE ?)'
      );
      const like = `%${search}%`;
      params.push(like, like, like, like, like, like);
    }

    if (startDate) {
      conditions.push('v.vaccination_date >= ?');
      params.push(startDate);
    }

    if (endDate) {
      conditions.push('v.vaccination_date <= ?');
      params.push(endDate);
    }

    const [rows] = await pool.execute(
      `SELECT v.*,
              a.animal_code, a.animal_name, a.animal_type, a.tag_number,
              vd.specialization AS doctor_specialization
       FROM vaccinations v
       INNER JOIN animals a ON a.id = v.animal_id AND a.user_id = v.user_id
       LEFT JOIN veterinary_doctors vd ON vd.id = v.doctor_id AND vd.user_id = v.user_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY COALESCE(v.next_due_date, v.vaccination_date) DESC, v.id DESC`,
      params
    );

    let decorated = this.decorateRows(rows);
    if (status) {
      decorated = decorated.filter((r) => r.vaccination_status === status);
    }
    return decorated;
  },

  async findByAnimal(userId, animalId) {
    await this.syncStatuses(userId);
    const [rows] = await pool.execute(
      `SELECT v.*, a.animal_code, a.animal_name, a.animal_type, a.tag_number
       FROM vaccinations v
       INNER JOIN animals a ON a.id = v.animal_id AND a.user_id = v.user_id
       WHERE v.user_id = ? AND v.animal_id = ?
       ORDER BY v.vaccination_date DESC, v.id DESC`,
      [userId, animalId]
    );
    return this.decorateRows(rows);
  },

  async findById(userId, id) {
    const [rows] = await pool.execute(
      `SELECT v.*, a.animal_code, a.animal_name, a.animal_type, a.tag_number
       FROM vaccinations v
       INNER JOIN animals a ON a.id = v.animal_id AND a.user_id = v.user_id
       WHERE v.id = ? AND v.user_id = ?
       LIMIT 1`,
      [id, userId]
    );
    if (!rows[0]) return null;
    return this.decorateRows(rows)[0];
  },

  async create(userId, data) {
    const status = calculateVaccinationStatus({
      vaccination_date: data.vaccination_date,
      next_due_date: data.next_due_date,
      is_reminder_completed: data.is_reminder_completed || 0
    });
    const [result] = await pool.execute(
      `INSERT INTO vaccinations (
        user_id, animal_id, doctor_id, doctor_name, vaccine_name,
        disease_prevented, vaccination_date, next_due_date, vaccine_dose,
        vaccination_status, is_reminder_completed, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        data.animal_id,
        data.doctor_id,
        data.doctor_name,
        data.vaccine_name,
        data.disease_prevented,
        data.vaccination_date,
        data.next_due_date,
        data.vaccine_dose,
        status,
        data.is_reminder_completed ? 1 : 0,
        data.notes
      ]
    );
    return result.insertId;
  },

  async update(userId, id, data) {
    const status = calculateVaccinationStatus({
      vaccination_date: data.vaccination_date,
      next_due_date: data.next_due_date,
      is_reminder_completed: data.is_reminder_completed ? 1 : 0
    });
    const [result] = await pool.execute(
      `UPDATE vaccinations
       SET animal_id = ?, doctor_id = ?, doctor_name = ?, vaccine_name = ?,
           disease_prevented = ?, vaccination_date = ?, next_due_date = ?,
           vaccine_dose = ?, vaccination_status = ?, is_reminder_completed = ?, notes = ?
       WHERE id = ? AND user_id = ?`,
      [
        data.animal_id,
        data.doctor_id,
        data.doctor_name,
        data.vaccine_name,
        data.disease_prevented,
        data.vaccination_date,
        data.next_due_date,
        data.vaccine_dose,
        status,
        data.is_reminder_completed ? 1 : 0,
        data.notes,
        id,
        userId
      ]
    );
    return result.affectedRows > 0;
  },

  async markReminderCompleted(userId, id) {
    const [result] = await pool.execute(
      `UPDATE vaccinations
       SET is_reminder_completed = 1, vaccination_status = 'Completed', completed_at = NOW()
       WHERE id = ? AND user_id = ?`,
      [id, userId]
    );
    return result.affectedRows > 0;
  },

  async delete(userId, id) {
    const [result] = await pool.execute(
      `DELETE FROM vaccinations WHERE id = ? AND user_id = ?`,
      [id, userId]
    );
    return result.affectedRows > 0;
  },

  /**
   * Returns categorized vaccination reminders: overdue, due in 7 days, due in 30 days.
   */
  async getReminders(userId) {
    await this.syncStatuses(userId);
    const today = todayISO();
    const [rows] = await pool.execute(
      `SELECT v.*,
              a.animal_code, a.animal_name, a.animal_type, a.tag_number,
              DATEDIFF(v.next_due_date, ?) AS days_until_due
       FROM vaccinations v
       INNER JOIN animals a ON a.id = v.animal_id AND a.user_id = v.user_id
       WHERE v.user_id = ?
         AND v.is_reminder_completed = 0
         AND v.next_due_date IS NOT NULL
         AND v.next_due_date <= DATE_ADD(?, INTERVAL 30 DAY)
       ORDER BY v.next_due_date ASC, v.id ASC`,
      [today, userId, today]
    );

    const overdue = [];
    const due7Days = [];
    const due30Days = [];

    for (const row of rows) {
      const days = Number(row.days_until_due);
      const item = {
        ...row,
        days_until_due: days,
        vaccination_status: days < 0 ? 'Overdue' : 'Upcoming'
      };
      if (days < 0) {
        overdue.push(item);
      } else if (days <= 7) {
        due7Days.push(item);
      } else {
        due30Days.push(item);
      }
    }

    return { overdue, due7Days, due30Days };
  },

  async getStats(userId) {
    await this.syncStatuses(userId);
    const [rows] = await pool.execute(
      `SELECT
        COUNT(*) AS total_vaccinations,
        SUM(CASE WHEN vaccination_status = 'Completed' THEN 1 ELSE 0 END) AS completed_count,
        SUM(CASE WHEN vaccination_status = 'Upcoming' THEN 1 ELSE 0 END) AS upcoming_count,
        SUM(CASE WHEN vaccination_status = 'Overdue' THEN 1 ELSE 0 END) AS overdue_count
       FROM vaccinations
       WHERE user_id = ?`,
      [userId]
    );
    return rows[0];
  }
};

module.exports = VaccinationModel;
