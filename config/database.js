
const mysql = require('mysql2/promise');
require('dotenv').config();

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'livestock_health_db',

  // TiDB Cloud requires secure TLS connections
  ssl: process.env.DB_HOST
    ? {
        minVersion: 'TLSv1.2',
        rejectUnauthorized: true
      }
    : undefined,

  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  timezone: '+00:00',
  dateStrings: true
};

const pool = mysql.createPool(dbConfig);

/**
 * Verify database connectivity on server startup.
 */
async function testConnection() {
  try {
    const conn = await pool.getConnection();
    await conn.ping();
    conn.release();

    console.log(
      `[DB] Connected to database "${dbConfig.database}" at ${dbConfig.host}:${dbConfig.port}`
    );

    return true;
  } catch (err) {
    console.error(`[DB] Connection error: ${err.message}`);
    console.error('[DB] Check database credentials and TLS configuration.');
    return false;
  }
}

module.exports = {
  pool,
  dbConfig,
  testConnection
};
