const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { Client } = require('pg');
const { pool } = require('./db');
const SAMPLE_HOTELS = require('../db/seedData');

async function ensureDatabaseExists() {
  const dbName = process.env.DB_NAME || 'namlatech_hotels';
  if (!/^[a-zA-Z0-9_]+$/.test(dbName)) {
    throw new Error(
      'Invalid DB_NAME format. Use letters, numbers, and underscores only.'
    );
  }

  const adminClient = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
    database: 'postgres',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD,
  });

  await adminClient.connect();
  try {
    const check = await adminClient.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [dbName]
    );
    if (check.rows.length === 0) {
      await adminClient.query(`CREATE DATABASE "${dbName}"`);
    }
  } finally {
    await adminClient.end();
  }
}

async function seedDefaultAdmin(client) {
  const adminEmail = (process.env.DEFAULT_ADMIN_EMAIL || 'admin@gmail.com')
    .trim()
    .toLowerCase();
  const adminPassword = process.env.DEFAULT_ADMIN_PASSWORD || 'admin';

  const existing = await client.query(
    'SELECT id, role, status FROM users WHERE LOWER(email) = LOWER($1)',
    [adminEmail]
  );

  if (existing.rows.length === 0) {
    const passwordHash = await bcrypt.hash(adminPassword, 10);
    await client.query(
      `INSERT INTO users (full_name, email, phone, password_hash, role, status)
       VALUES ($1, $2, $3, $4, 'ADMIN', 'APPROVED')`,
      ['System Admin', adminEmail, '+91 00000 00000', passwordHash]
    );
    return;
  }

  const adminRow = existing.rows[0];
  if (adminRow.role !== 'ADMIN' || adminRow.status !== 'APPROVED') {
    await client.query(
      `UPDATE users
       SET role = 'ADMIN', status = 'APPROVED', updated_at = NOW()
       WHERE id = $1`,
      [adminRow.id]
    );
  }
}

async function initializeDatabase() {
  await ensureDatabaseExists();

  const schemaPath = path.join(__dirname, '..', 'db', 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');

  const client = await pool.connect();
  try {
    await client.query(schemaSql);
    await seedDefaultAdmin(client);

    const countResult = await client.query(
      'SELECT COUNT(*)::int AS total FROM hotels'
    );
    const total = countResult.rows[0]?.total || 0;

    if (total === 0) {
      await client.query('BEGIN');
      try {
        for (const hotel of SAMPLE_HOTELS) {
          await client.query(
            `INSERT INTO hotels (
              image, title, description, latitude, longitude, price,
              category, property_type, rating, review_count, location
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
            [
              hotel.image,
              hotel.title,
              hotel.description,
              hotel.latitude,
              hotel.longitude,
              hotel.price,
              hotel.category,
              hotel.propertyType,
              hotel.rating,
              hotel.reviewCount,
              hotel.location,
            ]
          );
        }
        await client.query('COMMIT');
      } catch (seedErr) {
        await client.query('ROLLBACK');
        throw seedErr;
      }
    }
  } finally {
    client.release();
  }
}

module.exports = {
  initializeDatabase,
};
