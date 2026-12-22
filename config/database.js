const mysql = require('mysql2/promise');
require('dotenv').config();

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'livestock_health_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  timezone: '+00:00',
  dateStrings: true
};

const pool = mysql.createPool(dbConfig);

/**
 * Verify MySQL connectivity on server startup.
 */
async function testConnection() {
  try {
    const conn = await pool.getConnection();
    await conn.ping();
    conn.release();
    console.log(`[DB] Connected to MySQL database "${dbConfig.database}" at ${dbConfig.host}:${dbConfig.port}`);
    return true;
  } catch (err) {
    console.error(`[DB] Connection error: ${err.message}`);
    console.error('[DB] Ensure MySQL is running, .env is configured, and schema.sql has been imported (npm run db:init).');
    return false;
  }
}

module.exports = {
  pool,
  dbConfig,
  testConnection
};
