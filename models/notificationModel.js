const { pool } = require('../config/database');

const NotificationModel = {
  async create({ user_id, animal_id = null, vaccination_id = null, notification_type = 'system', title, message, priority = 'medium', due_date = null }) {
    const [result] = await pool.execute(
      `INSERT INTO notifications (
        user_id, animal_id, vaccination_id, notification_type, title, message, priority, due_date
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [user_id, animal_id, vaccination_id, notification_type, title, message, priority, due_date]
    );
    return result.insertId;
  },

  async getRecent(userId, limit = 10) {
    const safeLimit = Math.max(1, Math.min(50, Number(limit) || 10));
    const [rows] = await pool.execute(
      `SELECT n.*, a.animal_code, a.animal_name
       FROM notifications n
       LEFT JOIN animals a ON a.id = n.animal_id AND a.user_id = n.user_id
       WHERE n.user_id = ?
       ORDER BY n.created_at DESC, n.id DESC
       LIMIT ${safeLimit}`,
      [userId]
    );
    return rows;
  },

  async markAllRead(userId) {
    const [result] = await pool.execute(
      `UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0`,
      [userId]
    );
    return result.affectedRows;
  },

  async getUnreadCount(userId) {
    const [rows] = await pool.execute(
      `SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND is_read = 0`,
      [userId]
    );
    return Number(rows[0].count || 0);
  }
};

module.exports = NotificationModel;
