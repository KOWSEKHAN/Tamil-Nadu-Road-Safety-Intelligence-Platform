# Production vs. Local Database & Admin Authentication Audit (READ-ONLY)

> **Audit Mode:** Strictly read-only. No source code, deployment configuration, local SQLite, or remote Turso records were modified.

## 1. Executive Finding
**All production API routes on Render still read and write to ephemeral local SQLite (`node:sqlite`), NOT Turso.**

- `GET /api/v1/health` reports `"database":"connected","provider":"turso"` only because `backend/src/server.js` calls `verifyDatabaseConnection()` from `libsqlAdapter.js`.
- Every route handler (`authRoutes.js`, `publicCityRoutes.js`, `adminRoutes.js`), middleware (`auth.js`), and `auditService.js` still imports `getDb()` from `backend/src/db/database.js` (`node:sqlite`).

## 2. Live Render vs. Turso / Local Evidence
- **Live Render `GET /api/v1/cities/statewide-analytics`:**
  `{"registered_cities":38,"reporting_cities":0,"total_accidents":0,"total_fatalities":0,"total_injuries":0,"total_hotspots":0}`
- **Migrated Turso & Local SQLite:**
  `cities: 38`, `users: 39` (`1` `super_admin` + `38` `city_admin`), `accident_records: 50`, `accident_hotspots: 2`, `dataset_imports: 1`, `data_archives: 2`.

## 3. Root Causes
1. **Missing Accident Data in Production:** On Render's ephemeral filesystem, `backend/data/road_safety.db` does not exist. `database.js` creates a fresh empty SQLite file on startup and seeds only the 38 `cities` and default `super_admin`, resulting in `0` accidents and `0` hotspots.
2. **Admin Login Mismatch:** The 38 `city_admin` accounts and their bcrypt password hashes exist in Turso and local SQLite, **not** in Render's fresh ephemeral SQLite file—so `POST /api/v1/auth/login` cannot find or authenticate them on Render.

## 4. Safe Corrective Actions (Not Executed)
1. Refactor `auth.js`, `auditService.js`, `authRoutes.js`, `publicCityRoutes.js`, and `adminRoutes.js` to use `libsqlAdapter.js` (`queryOne`, `queryAll`, `executeSql`, `withTransaction`) with `async`/`await`.
2. Run `npm test` in `backend/` to verify all 8/8 tests pass against the async adapter.
3. Commit, push to `main`, and let Render redeploy `tn-road-safety-api` so all live routes query Turso directly.
