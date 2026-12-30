# Turso (`@libsql/client`) Adapter Migration Plan (`CHECKPOINT 3`)

> **Status:** Plan only — no packages installed, no source files modified, no remote Turso database created.

## 1. Current `node:sqlite` Usage Inventory
| File | Usage |
|---|---|
| `backend/src/db/database.js` | `new DatabaseSync(targetPath)`, `db.exec(SCHEMA_SQL)`, `PRAGMA table_info(...)`, `seedDefaults(db)` |
| `backend/src/middleware/auth.js` | `db.prepare(...).get(...)` inside `authenticateToken` and `requireCityAccess` |
| `backend/src/services/auditService.js` | `db.prepare(...).run(...)` inside `logAudit` |
| `backend/src/routes/authRoutes.js` | `db.prepare(...).get/all(...)` inside `/login` and `/me` |
| `backend/src/routes/publicCityRoutes.js` | `db.prepare(...).get/all(...)` across `/statewide-analytics`, `/`, `/:cityId`, `/accidents`, `/dashboard`, `/hotspots`, `/route-risk` |
| `backend/src/routes/adminRoutes.js` | `db.prepare(...).get/all/run(...)` + `db.exec('BEGIN'/'COMMIT'/'ROLLBACK')` across CRUD, CSV upload/publish, hotspot analysis, and archive-before-delete |

## 2. API Mapping (`node:sqlite` → `@libsql/client`)
| Current Sync Call | `@libsql/client` Async Equivalent |
|---|---|
| `db.prepare(sql).get(...args)` | `(await client.execute({ sql, args })).rows[0]` |
| `db.prepare(sql).all(...args)` | `(await client.execute({ sql, args })).rows` |
| `db.prepare(sql).run(...args)` | `await client.execute({ sql, args })` |
| `db.exec('BEGIN'/'COMMIT'/'ROLLBACK')` | `const tx = await client.transaction('write'); ... await tx.commit();` (or `await tx.rollback()`) |
| `PRAGMA foreign_keys = ON` | Supported in libSQL (`await client.execute('PRAGMA foreign_keys = ON')`) |

## 3. Compatibility Notes
- **Primary keys:** The schema uses `crypto.randomUUID()` string primary keys everywhere — **zero dependency on `lastInsertRowid`**.
- **BLOBs / Triggers:** None used in the schema.
- **Local vs. Remote:** `@libsql/client` supports both `url: 'file:./data/road_safety.db'` (local dev/tests) and `url: process.env.TURSO_DATABASE_URL, authToken: process.env.TURSO_AUTH_TOKEN` (production on Render).

## 4. Files to Modify Upon Approval
1. `backend/package.json` — Add `@libsql/client`.
2. `backend/src/config/env.js` — Add `tursoDatabaseUrl` and `tursoAuthToken`.
3. `backend/src/db/database.js` — Export async `getDb()` returning a thin adapter (`queryOne`, `queryAll`, `execute`, `withTransaction`).
4. `backend/src/middleware/auth.js` — Make `authenticateToken` and `requireCityAccess` async.
5. `backend/src/services/auditService.js` — Make `logAudit` async.
6. `backend/src/routes/authRoutes.js`, `publicCityRoutes.js`, `adminRoutes.js` — Convert handlers to `async` with `await`.
7. `backend/src/server.js` — Await `getDb()` on startup.

## 5. Implementation Sequence & Verification
1. Install `@libsql/client` in `backend/`.
2. Implement the thin adapter supporting both local `file:` URL and remote Turso URL.
3. Convert middleware, services, and routes to `async`/`await`.
4. Run `npm test` in `backend/` (all 8/8 integration tests must pass against `:memory:` / local file).
5. Provision Turso Free DB, run idempotent data-migration script from the verified backup, compare all 16 table row counts, and only then configure Render.
