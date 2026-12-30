import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { createClient } from '@libsql/client';
import { config } from '../config/env.js';

const TABLE_ORDER = [
  'roles',
  'users',
  'cities',
  'user_city_permissions',
  'data_sources',
  'dataset_imports',
  'road_segments',
  'accident_records',
  'vehicle_information',
  'traffic_exposure',
  'environmental_conditions',
  'accident_hotspots',
  'safety_interventions',
  'administrative_audit_logs',
  'data_archives',
  'data_archive_items',
];

function canonicalHash(row, cols) {
  const normalized = {};
  for (const c of cols) {
    normalized[c] = row[c] === undefined ? null : row[c];
  }
  return crypto.createHash('sha256').update(JSON.stringify(normalized)).digest('hex');
}

async function run() {
  if (!config.tursoDatabaseUrl || !config.tursoAuthToken) {
    console.error('ERROR: TURSO_DATABASE_URL and TURSO_AUTH_TOKEN must be set in backend/.env');
    process.exit(1);
  }

  // 1. Open source strictly read-only
  const src = new DatabaseSync(config.databasePath, { readOnly: true });
  const dst = createClient({
    url: config.tursoDatabaseUrl,
    authToken: config.tursoAuthToken,
  });

  // 2. Check for triggers or unexpected schema objects
  const triggers = src.prepare("SELECT name, sql FROM sqlite_master WHERE type = 'trigger'").all();
  if (triggers.length > 0) {
    console.log(`Found ${triggers.length} trigger(s) to migrate.`);
  }

  await dst.execute('PRAGMA foreign_keys = OFF');

  // 3. Copy exact table, index, and trigger DDL
  const ddlRows = src
    .prepare(
      "SELECT type, name, sql FROM sqlite_master WHERE type IN ('table', 'index', 'trigger') AND name NOT LIKE 'sqlite_%' AND sql IS NOT NULL ORDER BY CASE type WHEN 'table' THEN 1 WHEN 'index' THEN 2 ELSE 3 END, name ASC"
    )
    .all();

  for (const row of ddlRows) {
    let stmt = row.sql;
    if (row.type === 'table') stmt = stmt.replace(/^CREATE TABLE /i, 'CREATE TABLE IF NOT EXISTS ');
    if (row.type === 'index') {
      stmt = stmt
        .replace(/^CREATE INDEX /i, 'CREATE INDEX IF NOT EXISTS ')
        .replace(/^CREATE UNIQUE INDEX /i, 'CREATE UNIQUE INDEX IF NOT EXISTS ');
    }
    if (row.type === 'trigger') stmt = stmt.replace(/^CREATE TRIGGER /i, 'CREATE TRIGGER IF NOT EXISTS ');
    await dst.execute(stmt);
  }

  let hasFailure = false;

  // 4. Migrate rows in FK-safe order and perform deterministic row-level verification
  for (const table of TABLE_ORDER) {
    const exists = src.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name = ?").get(table);
    if (!exists) continue;

    const srcRows = src.prepare(`SELECT * FROM ${table}`).all();
    const cols = src.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name);
    const pkCol = src.prepare(`PRAGMA table_info(${table})`).all().find((c) => c.pk === 1)?.name || cols[0];

    if (srcRows.length > 0) {
      const placeholders = cols.map(() => '?').join(', ');
      const sql = `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders}) ON CONFLICT DO NOTHING`;
      for (const r of srcRows) {
        await dst.execute({ sql, args: cols.map((c) => (r[c] === undefined ? null : r[c])) });
      }
    }

    const dstRows = (await dst.execute(`SELECT * FROM ${table}`)).rows;
    const srcMap = new Map(srcRows.map((r) => [String(r[pkCol]), canonicalHash(r, cols)]));
    const dstMap = new Map(dstRows.map((r) => [String(r[pkCol]), canonicalHash(r, cols)]));

    let mismatches = 0;
    for (const [pk, hash] of srcMap.entries()) {
      if (dstMap.get(pk) !== hash) mismatches += 1;
    }

    const countOk = srcRows.length === dstRows.length;
    if (!countOk || mismatches > 0) {
      hasFailure = true;
      console.error(`[FAIL] ${table}: source=${srcRows.length}, turso=${dstRows.length}, row_hash_mismatches=${mismatches}`);
    } else {
      console.log(`[OK] ${table}: ${srcRows.length} rows verified (exact PK & SHA-256 match)`);
    }
  }

  await dst.execute('PRAGMA foreign_keys = ON');
  const fkErrors = (await dst.execute('PRAGMA foreign_key_check')).rows;
  if (fkErrors.length > 0) {
    hasFailure = true;
    console.error(`[FAIL] Foreign key violations detected on Turso: ${fkErrors.length}`);
  }

  src.close();
  dst.close();

  if (hasFailure) {
    console.error('Migration verification FAILED. Do NOT cut over production traffic.');
    process.exit(1);
  }
  console.log('Migration complete and all 16 tables verified with exact row-level checksums.');
}

run().catch((err) => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});
