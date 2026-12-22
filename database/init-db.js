
/**
 * Database Initialization Script
 * Reads .env configuration and applies database/schema.sql to MySQL.
 * Usage: npm run db:init
 */

const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config();

async function initDatabase() {
  const host = process.env.DB_HOST || 'localhost';
  const port = Number(process.env.DB_PORT || 3306);
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD || '';
  const dbName = process.env.DB_NAME || 'livestock_health_db';

  const schemaPath = path.join(__dirname, 'schema.sql');

  if (!fs.existsSync(schemaPath)) {
    throw new Error(`Schema file not found at ${schemaPath}`);
  }

  const sql = fs.readFileSync(schemaPath, 'utf8');
  let connection;

  try {
    console.log(`Connecting to MySQL at ${host}:${port} as '${user}'...`);

    connection = await mysql.createConnection({
      host,
      port,
      user,
      password,
      ssl: {
        minVersion: 'TLSv1.2',
        rejectUnauthorized: true
      },
      multipleStatements: true
    });

    console.log('Executing database/schema.sql...');
    await connection.query(sql);

    const [cols] = await connection.execute(
      `SELECT COLUMN_NAME
       FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = 'users'
       AND COLUMN_NAME = 'preferred_language'`,
      [dbName]
    );

    if (cols.length === 0) {
      await connection.query(
        `ALTER TABLE \`${dbName}\`.\`users\`
         ADD COLUMN \`preferred_language\`
         ENUM('en', 'kn') NOT NULL DEFAULT 'en'
         AFTER \`reminder_days_before\``
      );

      console.log('Migrated users table: added preferred_language column.');
    }

    console.log(`Database "${dbName}" and all tables are ready!`);

  } catch (err) {
    console.error('Database initialization failed:', err.message);
    process.exitCode = 1;

  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

initDatabase();
