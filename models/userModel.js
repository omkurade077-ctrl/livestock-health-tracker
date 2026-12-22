const { pool } = require('../config/database');

const UserModel = {
  async findByEmail(email) {
    const [rows] = await pool.execute(
      `SELECT id, full_name, email, phone_number, password_hash, village, district, role, reminder_days_before, preferred_language, created_at, updated_at
       FROM users
       WHERE email = ?
       LIMIT 1`,
      [email]
    );
    return rows[0] || null;
  },

  async findById(id) {
    const [rows] = await pool.execute(
      `SELECT id, full_name, email, phone_number, village, district, role, reminder_days_before, preferred_language, created_at, updated_at
       FROM users
       WHERE id = ?
       LIMIT 1`,
      [id]
    );
    return rows[0] || null;
  },

  async findByIdWithPassword(id) {
    const [rows] = await pool.execute(
      `SELECT id, full_name, email, phone_number, password_hash, village, district, role, reminder_days_before, preferred_language
       FROM users
       WHERE id = ?
       LIMIT 1`,
      [id]
    );
    return rows[0] || null;
  },

  async create({ full_name, email, phone_number, password_hash, village, district, preferred_language = 'en' }) {
    const [result] = await pool.execute(
      `INSERT INTO users (full_name, email, phone_number, password_hash, village, district, preferred_language)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [full_name, email, phone_number, password_hash, village, district, preferred_language]
    );
    return result.insertId;
  },

  async updateProfile(id, { full_name, phone_number, village, district, reminder_days_before, preferred_language = 'en' }) {
    const [result] = await pool.execute(
      `UPDATE users
       SET full_name = ?, phone_number = ?, village = ?, district = ?, reminder_days_before = ?, preferred_language = ?
       WHERE id = ?`,
      [full_name, phone_number, village, district, reminder_days_before, preferred_language, id]
    );
    return result.affectedRows > 0;
  },

  async updateLanguage(id, preferred_language) {
    const [result] = await pool.execute(
      `UPDATE users SET preferred_language = ? WHERE id = ?`,
      [preferred_language, id]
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
