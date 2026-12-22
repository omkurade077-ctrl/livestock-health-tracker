const { pool } = require('../config/database');

const UserModel = {
  async findByEmail(email) {
    const [rows] = await pool.execute(
      `SELECT id, full_name, email, phone_number, password_hash, village, district, role, reminder_days_before, created_at, updated_at
       FROM users
       WHERE email = ?
       LIMIT 1`,
      [email]
    );
    return rows[0] || null;
  },

  async findById(id) {
    const [rows] = await pool.execute(
      `SELECT id, full_name, email, phone_number, village, district, role, reminder_days_before, created_at, updated_at
       FROM users
       WHERE id = ?
       LIMIT 1`,
      [id]
    );
    return rows[0] || null;
  },

  async findByIdWithPassword(id) {
    const [rows] = await pool.execute(
      `SELECT id, full_name, email, phone_number, password_hash, village, district, role, reminder_days_before
       FROM users
       WHERE id = ?
       LIMIT 1`,
      [id]
    );
    return rows[0] || null;
  },

  async create({ full_name, email, phone_number, password_hash, village, district }) {
    const [result] = await pool.execute(
      `INSERT INTO users (full_name, email, phone_number, password_hash, village, district)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [full_name, email, phone_number, password_hash, village, district]
    );
    return result.insertId;
  },

  async updateProfile(id, { full_name, phone_number, village, district, reminder_days_before }) {
    const [result] = await pool.execute(
      `UPDATE users
       SET full_name = ?, phone_number = ?, village = ?, district = ?, reminder_days_before = ?
       WHERE id = ?`,
      [full_name, phone_number, village, district, reminder_days_before, id]
    );
    return result.affectedRows > 0;
  },

  async updatePassword(id, password_hash) {
    const [result] = await pool.execute(
      `UPDATE users SET password_hash = ? WHERE id = ?`,
      [password_hash, id]
    );
    return result.affectedRows > 0;
  }
};

module.exports = UserModel;
