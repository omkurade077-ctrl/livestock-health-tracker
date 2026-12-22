const { pool } = require('../config/database');

const AnimalModel = {
  /**
   * Generates a unique sequential Animal Code like ANM-2026-0001.
   */
  async generateAnimalCode() {
    const year = new Date().getFullYear();
    const prefix = `ANM-${year}-`;
    const [rows] = await pool.execute(
      `SELECT animal_code FROM animals WHERE animal_code LIKE ? ORDER BY id DESC LIMIT 1`,
      [`${prefix}%`]
    );
    let nextSeq = 1;
    if (rows.length > 0 && rows[0].animal_code) {
      const lastPart = rows[0].animal_code.replace(prefix, '');
      const parsed = parseInt(lastPart, 10);
      if (!Number.isNaN(parsed)) {
        nextSeq = parsed + 1;
      }
    }
    return `${prefix}${String(nextSeq).padStart(4, '0')}`;
  },

  async findAll(userId, { search = '', type = '', status = '' } = {}) {
    const conditions = ['a.user_id = ?'];
    const params = [userId];

    if (search) {
      conditions.push(
        '(a.animal_code LIKE ? OR a.animal_name LIKE ? OR a.breed LIKE ? OR a.tag_number LIKE ? OR a.owner_name LIKE ?)'
      );
      const like = `%${search}%`;
      params.push(like, like, like, like, like);
    }

    if (type) {
      conditions.push('a.animal_type = ?');
      params.push(type);
    }

    if (status) {
      conditions.push('a.health_status = ?');
      params.push(status);
    }

    const [rows] = await pool.execute(
      `SELECT a.*,
              (SELECT COUNT(*) FROM health_records hr WHERE hr.animal_id = a.id AND hr.user_id = a.user_id) AS health_record_count,
              (SELECT COUNT(*) FROM vaccinations v WHERE v.animal_id = a.id AND v.user_id = a.user_id) AS vaccination_count
       FROM animals a
       WHERE ${conditions.join(' AND ')}
       ORDER BY a.created_at DESC, a.id DESC`,
      params
    );
    return rows;
  },

  async findById(userId, id) {
    const [rows] = await pool.execute(
      `SELECT * FROM animals WHERE id = ? AND user_id = ? LIMIT 1`,
      [id, userId]
    );
    return rows[0] || null;
  },

  async findByTag(userId, tagNumber, excludeId = null) {
    if (excludeId) {
      const [rows] = await pool.execute(
        `SELECT id FROM animals WHERE user_id = ? AND tag_number = ? AND id != ? LIMIT 1`,
        [userId, tagNumber, excludeId]
      );
      return rows[0] || null;
    }
    const [rows] = await pool.execute(
      `SELECT id FROM animals WHERE user_id = ? AND tag_number = ? LIMIT 1`,
      [userId, tagNumber]
    );
    return rows[0] || null;
  },

  async create(userId, data) {
    const [result] = await pool.execute(
      `INSERT INTO animals (
        user_id, animal_code, animal_name, animal_type, breed, gender,
        age, date_of_birth, weight_kg, color, tag_number, owner_name,
        health_status, registration_date, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        data.animal_code,
        data.animal_name,
        data.animal_type,
        data.breed,
        data.gender,
        data.age,
        data.date_of_birth,
        data.weight_kg,
        data.color,
        data.tag_number,
        data.owner_name,
        data.health_status,
        data.registration_date,
        data.notes
      ]
    );
    return result.insertId;
  },

  async update(userId, id, data) {
    const [result] = await pool.execute(
      `UPDATE animals
       SET animal_name = ?, animal_type = ?, breed = ?, gender = ?,
           age = ?, date_of_birth = ?, weight_kg = ?, color = ?,
           tag_number = ?, owner_name = ?, health_status = ?,
           registration_date = ?, notes = ?
       WHERE id = ? AND user_id = ?`,
      [
        data.animal_name,
        data.animal_type,
        data.breed,
        data.gender,
        data.age,
        data.date_of_birth,
        data.weight_kg,
        data.color,
        data.tag_number,
        data.owner_name,
        data.health_status,
        data.registration_date,
        data.notes,
        id,
        userId
      ]
    );
    return result.affectedRows > 0;
  },

  async updateHealthStatus(userId, id, healthStatus) {
    await pool.execute(
      `UPDATE animals SET health_status = ? WHERE id = ? AND user_id = ?`,
      [healthStatus, id, userId]
    );
  },

  async delete(userId, id) {
    const [result] = await pool.execute(
      `DELETE FROM animals WHERE id = ? AND user_id = ?`,
      [id, userId]
    );
    return result.affectedRows > 0;
  },

  async getStats(userId) {
    const [summaryRows] = await pool.execute(
      `SELECT
        COUNT(*) AS total_animals,
        SUM(CASE WHEN health_status = 'Healthy' THEN 1 ELSE 0 END) AS healthy_animals,
        SUM(CASE WHEN health_status = 'Under Treatment' THEN 1 ELSE 0 END) AS under_treatment,
        SUM(CASE WHEN health_status = 'Sick' THEN 1 ELSE 0 END) AS sick_animals,
        SUM(CASE WHEN health_status = 'Recovered' THEN 1 ELSE 0 END) AS recovered_animals
       FROM animals
       WHERE user_id = ?`,
      [userId]
    );
    const [byTypeRows] = await pool.execute(
      `SELECT animal_type, COUNT(*) AS count
       FROM animals
       WHERE user_id = ?
       GROUP BY animal_type
       ORDER BY count DESC`,
      [userId]
    );
    return {
      summary: summaryRows[0],
      byType: byTypeRows
    };
  }
};

module.exports = AnimalModel;
