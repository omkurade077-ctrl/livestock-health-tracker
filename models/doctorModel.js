const { pool } = require('../config/database');

const DoctorModel = {
  async findAll(userId, search = '') {
    const conditions = ['vd.user_id = ?'];
    const params = [userId];

    if (search) {
      conditions.push(
        '(vd.doctor_name LIKE ? OR vd.qualification LIKE ? OR vd.specialization LIKE ? OR vd.phone_number LIKE ? OR vd.email LIKE ?)'
      );
      const like = `%${search}%`;
      params.push(like, like, like, like, like);
    }

    const [rows] = await pool.execute(
      `SELECT vd.*,
              (SELECT COUNT(*) FROM health_records hr WHERE hr.doctor_id = vd.id AND hr.user_id = vd.user_id) AS health_record_count,
              (SELECT COUNT(*) FROM vaccinations v WHERE v.doctor_id = vd.id AND v.user_id = vd.user_id) AS vaccination_count
       FROM veterinary_doctors vd
       WHERE ${conditions.join(' AND ')}
       ORDER BY vd.doctor_name ASC`,
      params
    );
    return rows;
  },

  async findById(userId, id) {
    const [rows] = await pool.execute(
      `SELECT * FROM veterinary_doctors WHERE id = ? AND user_id = ? LIMIT 1`,
      [id, userId]
    );
    return rows[0] || null;
  },

  async create(userId, data) {
    const [result] = await pool.execute(
      `INSERT INTO veterinary_doctors (
        user_id, doctor_name, qualification, phone_number, email, address, specialization
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        data.doctor_name,
        data.qualification,
        data.phone_number,
        data.email,
        data.address,
        data.specialization
      ]
    );
    return result.insertId;
  },

  async update(userId, id, data) {
    const [result] = await pool.execute(
      `UPDATE veterinary_doctors
       SET doctor_name = ?, qualification = ?, phone_number = ?,
           email = ?, address = ?, specialization = ?
       WHERE id = ? AND user_id = ?`,
      [
        data.doctor_name,
        data.qualification,
        data.phone_number,
        data.email,
        data.address,
        data.specialization,
        id,
        userId
      ]
    );
    return result.affectedRows > 0;
  },

  async delete(userId, id) {
    const [result] = await pool.execute(
      `DELETE FROM veterinary_doctors WHERE id = ? AND user_id = ?`,
      [id, userId]
    );
    return result.affectedRows > 0;
  }
};

module.exports = DoctorModel;
