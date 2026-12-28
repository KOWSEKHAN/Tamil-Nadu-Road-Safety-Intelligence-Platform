import { DatabaseSync } from 'node:sqlite';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { config } from '../config/env.js';
import { SCHEMA_SQL } from './schema.js';
import { TAMIL_NADU_DISTRICTS } from './tnDistricts.js';

let dbInstance = null;

export function getDb(customPath = null) {
  if (dbInstance && !customPath) return dbInstance;
  const targetPath = customPath || config.databasePath;
  if (targetPath !== ':memory:') {
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  }
  const db = new DatabaseSync(targetPath);
  db.exec(SCHEMA_SQL);
  runMigrations(db);
  seedDefaults(db);
  if (!dbInstance) dbInstance = db;
  return db;
}

function runMigrations(db) {
  const cityCols = db.prepare("PRAGMA table_info(cities)").all().map((c) => c.name);
  if (!cityCols.includes('district')) {
    db.exec('ALTER TABLE cities ADD COLUMN district TEXT');
  }

  const accCols = db.prepare("PRAGMA table_info(accident_records)").all().map((c) => c.name);
  const extraAccidentCols = [
    ['junction', 'TEXT'],
    ['description', 'TEXT'],
    ['data_source', 'TEXT'],
    ['grievous_injuries', 'INTEGER DEFAULT 0'],
    ['minor_injuries', 'INTEGER DEFAULT 0'],
    ['other_injuries', 'INTEGER DEFAULT 0'],
    ['accident_category', 'TEXT'],
    ['road_type', 'TEXT'],
    ['road_surface', 'TEXT'],
    ['junction_type', 'TEXT'],
    ['traffic_condition', 'TEXT'],
    ['speed_limit', 'INTEGER'],
    ['vehicle_type', 'TEXT'],
    ['contributing_factors', 'TEXT'],
    ['pedestrian_involved', 'INTEGER DEFAULT 0'],
    ['hit_and_run', 'INTEGER DEFAULT 0'],
    ['source_reference', 'TEXT'],
    ['verification_status', "TEXT DEFAULT 'pending'"],
    ['created_by', 'TEXT'],
    ['updated_at', 'TEXT'],
  ];
  for (const [colName, colType] of extraAccidentCols) {
    if (!accCols.includes(colName)) {
      db.exec(`ALTER TABLE accident_records ADD COLUMN ${colName} ${colType}`);
    }
  }
}

export function resetDbForTests() {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

function seedDefaults(db) {
  const roles = [
    ['super_admin', 'Super Admin', 'Full platform access across all cities and users'],
    ['city_admin', 'City Admin', 'Manage assigned cities, datasets, and hotspots'],
    ['analyst', 'Analyst', 'View assigned city datasets and run analytical operations'],
    ['public_user', 'Public User', 'Access published public city information'],
  ];

  const insertRole = db.prepare(
    'INSERT OR IGNORE INTO roles (role_id, role_name, description) VALUES (?, ?, ?)'
  );
  for (const [id, name, desc] of roles) {
    insertRole.run(id, name, desc);
  }

  const existingAdmin = db
    .prepare('SELECT user_id FROM users WHERE email = ?')
    .get(config.defaultAdminEmail);

  if (!existingAdmin) {
    const hash = bcrypt.hashSync(config.defaultAdminPassword, 10);
    db.prepare(
      `INSERT INTO users (user_id, full_name, email, password_hash, role_id, is_active)
       VALUES (?, ?, ?, ?, 'super_admin', 1)`
    ).run(crypto.randomUUID(), 'Platform Super Admin', config.defaultAdminEmail, hash);
  }

  // Safe upsert of all 38 Tamil Nadu districts (no accident/synthetic data seeded)
  const insertCity = db.prepare(
    `INSERT OR IGNORE INTO cities
     (city_id, city_name, city_slug, district, state, country, center_lat, center_lng, default_zoom, status)
     VALUES (?, ?, ?, ?, 'Tamil Nadu', 'India', ?, ?, 11, 'active')`
  );
  for (const [name, lat, lng] of TAMIL_NADU_DISTRICTS) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    insertCity.run(crypto.randomUUID(), name, slug, name, lat, lng);
  }

  // Provision 1 City Admin account per Tamil Nadu district (38 City Admins + 1 Super Admin = 39)
  const findCityBySlug = db.prepare('SELECT city_id, city_name, city_slug FROM cities WHERE city_slug = ?');
  const findUserByEmail = db.prepare('SELECT user_id FROM users WHERE email = ?');
  const insertUser = db.prepare(
    `INSERT INTO users (user_id, full_name, email, password_hash, role_id, is_active)
     VALUES (?, ?, ?, ?, 'city_admin', 1)`
  );
  const insertPerm = db.prepare(
    `INSERT OR IGNORE INTO user_city_permissions (permission_id, user_id, city_id, can_view, can_edit, can_publish)
     VALUES (?, ?, ?, 1, 1, 1)`
  );
  const defaultCityAdminHash = bcrypt.hashSync(process.env.DEFAULT_CITY_ADMIN_PASSWORD || config.defaultAdminPassword, 10);

  for (const [name] of TAMIL_NADU_DISTRICTS) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const cityRow = findCityBySlug.get(slug);
    if (!cityRow) continue;
    const email = `${slug}.admin@roadsafety.tn.gov.in`;
    let userRow = findUserByEmail.get(email);
    if (!userRow) {
      const uid = crypto.randomUUID();
      insertUser.run(uid, `${name} City Admin`, email, defaultCityAdminHash);
      userRow = { user_id: uid };
    }
    insertPerm.run(crypto.randomUUID(), userRow.user_id, cityRow.city_id);
  }
}
