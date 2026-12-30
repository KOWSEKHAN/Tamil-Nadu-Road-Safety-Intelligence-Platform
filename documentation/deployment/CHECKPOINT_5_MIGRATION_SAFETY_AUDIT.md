# Checkpoint 5 — Migration Safety Audit (`migrateToTurso.js`)

> **Status:** Audited & hardened. **Not executed yet.**

## Audit Findings & Improvements Made
1. **Source Read-Only Safety:** `new DatabaseSync(config.databasePath, { readOnly: true })` guarantees the source SQLite database and verified backup cannot be modified.
2. **Foreign-Key Dependency Order:** All 16 tables migrate in strict parent-before-child order (`roles → users → cities → user_city_permissions → ... → data_archive_items`).
3. **DDL & Triggers:** Copies exact `CREATE TABLE`, `CREATE INDEX`, `CREATE UNIQUE INDEX`, and `CREATE TRIGGER` statements from `sqlite_master` using `IF NOT EXISTS`.
4. **Eliminated Silent Conflict Masking:** Replaced blind `INSERT OR IGNORE` success reporting with deterministic **per-row SHA-256 comparison** keyed by primary key across all columns (preserving `NULL`, timestamps, UUIDs, and password hashes).
5. **Post-Migration Integrity Check:** Runs `PRAGMA foreign_key_check` on Turso and exits with code `1` if any row count mismatch, hash mismatch, or FK violation occurs.

## Verdict
**Safe to execute** once `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` are placed in `backend/.env`.
