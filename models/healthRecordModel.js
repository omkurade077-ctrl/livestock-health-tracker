const { pool } = require('../config/database');

const HealthRecordModel = {
  async findAll(userId, { search = '', status = '', startDate = '', endDate = '', animalId = null } = {}) {
    const conditions = ['hr.user_id = ?'];
    const params = [userId];

    if (animalId) {
      conditions.push('hr.animal_id = ?');
      params.push(animalId);
    }

    if (search) {
      conditions.push(
        '(a.animal_code LIKE ? OR a.animal_name LIKE ? OR a.tag_number LIKE ? OR hr.disease_name LIKE ? OR hr.doctor_name LIKE ? OR hr.symptoms LIKE ?)'
      );
      const like = `%${search}%`;
      params.push(like, like, like, like, like, like);
    }

    if (status) {
      conditions.push('hr.health_status = ?');
      params.push(status);
    }

    if (startDate) {
      conditions.push('hr.examination_date >= ?');
      params.push(startDate);
    }

    if (endDate) {
      conditions.push('hr.examination_date <= ?');
      params.push(endDate);
    }

    const [rows] = await pool.execute(
      `SELECT hr.*,
              a.animal_code, a.animal_name, a.animal_type, a.tag_number,
              vd.specialization AS doctor_specialization
       FROM health_records hr
       INNER JOIN animals a ON a.id = hr.animal_id AND a.user_id = hr.user_id
       LEFT JOIN veterinary_doctors vd ON vd.id = hr.doctor_id AND vd.user_id = hr.user_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY hr.examination_date DESC, hr.id DESC`,
      params
    );
    return rows;
  },

  async findByAnimalChronological(userId, animalId) {
    const [rows] = await pool.execute(
      `SELECT hr.*,
              a.animal_code, a.animal_name, a.animal_type, a.tag_number,
              vd.specialization AS doctor_specialization
       FROM health_records hr
       INNER JOIN animals a ON a.id = hr.animal_id AND a.user_id = hr.user_id
       LEFT JOIN veterinary_doctors vd ON vd.id = hr.doctor_id AND vd.user_id = hr.user_id
       WHERE hr.user_id = ? AND hr.animal_id = ?
       ORDER BY hr.examination_date DESC, hr.id DESC`,
      [userId, animalId]
    );
    return rows;
  },

  async findById(userId, id) {
    const [rows] = await pool.execute(
      `SELECT hr.*, a.animal_code, a.animal_name, a.animal_type, a.tag_number
       FROM health_records hr
       INNER JOIN animals a ON a.id = hr.animal_id AND a.user_id = hr.user_id
       WHERE hr.id = ? AND hr.user_id = ?
       LIMIT 1`,
      [id, userId]
    );
    return rows[0] || null;
  },

  async create(userId, data) {
    const [result] = await pool.execute(
      `INSERT INTO health_records (
        user_id, animal_id, doctor_id, doctor_name, examination_date,
        symptoms, disease_name, diagnosis, treatment_given,
        medicines_prescribed, health_status, next_checkup_date, additional_notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        data.animal_id,
        data.doctor_id,
        data.doctor_name,
        data.examination_date,
        data.symptoms,
        data.disease_name,
        data.diagnosis,
        data.treatment_given,
        data.medicines_prescribed,
        data.health_status,
        data.next_checkup_date,
        data.additional_notes
      ]
    );
    return result.insertId;
  },

  async update(userId, id, data) {
    const [result] = await pool.execute(
      `UPDATE health_records
       SET animal_id = ?, doctor_id = ?, doctor_name = ?, examination_date = ?,
           symptoms = ?, disease_name = ?, diagnosis = ?, treatment_given = ?,
           medicines_prescribed = ?, health_status = ?, next_checkup_date = ?, additional_notes = ?
       WHERE id = ? AND user_id = ?`,
      [
        data.animal_id,
        data.doctor_id,
        data.doctor_name,
        data.examination_date,
        data.symptoms,
        data.disease_name,
        data.diagnosis,
        data.treatment_given,
        data.medicines_prescribed,
        data.health_status,
        data.next_checkup_date,
        data.additional_notes,
        id,
        userId
      ]
    );
    return result.affectedRows > 0;
  },

  async delete(userId, id) {
    const [result] = await pool.execute(
      `DELETE FROM health_records WHERE id = ? AND user_id = ?`,
      [id, userId]
    );
    return result.affectedRows > 0;
  },

  async getRecent(userId, limit = 6) {
    const safeLimit = Math.max(1, Math.min(25, Number(limit) || 6));
    const [rows] = await pool.execute(
      `SELECT hr.id, hr.animal_id, hr.examination_date, hr.disease_name, hr.diagnosis,
              hr.doctor_name, hr.health_status, a.animal_code, a.animal_name, a.animal_type
       FROM health_records hr
       INNER JOIN animals a ON a.id = hr.animal_id AND a.user_id = hr.user_id
       WHERE hr.user_id = ?
       ORDER BY hr.examination_date DESC, hr.id DESC
       LIMIT ${safeLimit}`,
      [userId]
    );
    return rows;
  },

  async getMonthlyStats(userId, { startDate = '', endDate = '', animalId = null } = {}) {
    const conditions = ['user_id = ?'];
    const params = [userId];
    if (startDate) {
      conditions.push('examination_date >= ?');
      params.push(startDate);
    }
    if (endDate) {
      conditions.push('examination_date <= ?');
      params.push(endDate);
    }
    if (animalId) {
      conditions.push('animal_id = ?');
      params.push(animalId);
    }
    const [rows] = await pool.execute(
      `SELECT DATE_FORMAT(examination_date, '%Y-%m') AS month,
              COUNT(*) AS total_checkups,
              SUM(CASE WHEN health_status = 'Healthy' THEN 1 ELSE 0 END) AS healthy_count,
              SUM(CASE WHEN health_status = 'Sick' THEN 1 ELSE 0 END) AS sick_count,
              SUM(CASE WHEN health_status = 'Under Treatment' THEN 1 ELSE 0 END) AS treatment_count,
              SUM(CASE WHEN health_status = 'Recovered' THEN 1 ELSE 0 END) AS recovered_count
       FROM health_records
       WHERE ${conditions.join(' AND ')}
       GROUP BY DATE_FORMAT(examination_date, '%Y-%m')
       ORDER BY month ASC`,
      params
    );
    return rows;
  }
};

module.exports = HealthRecordModel;
