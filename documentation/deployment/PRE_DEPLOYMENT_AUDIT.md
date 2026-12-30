# Pre-Deployment Audit (`PHASE 0`)

## 1. Current Architecture
- **Frontend:** React 18 + Vite 6 (`frontend/`), React Router DOM 7, Leaflet + React Leaflet, Recharts, Lucide Icons.
  - Current API base URL in `frontend/src/services/api.js`: hardcoded `/api/v1` (relies on Vite dev proxy to `http://localhost:5000`). **Needs `VITE_API_BASE_URL` for Cloudflare Pages → Render.**
- **Backend:** Node.js `v24.16.0` + Express 4 (`backend/`), entry point `backend/src/server.js`, `npm start` runs `node src/server.js`.
  - Uses built-in **`node:sqlite`** (`DatabaseSync`) with **synchronous** API calls (`db.prepare(...).get/all/run()`, `db.exec('BEGIN'/'COMMIT'/'ROLLBACK')`).
- **Database:** Local SQLite file at `backend/data/road_safety.db`.
- **File Uploads:** `multer.memoryStorage()` — CSV files are parsed in memory and records are stored directly in SQLite (`dataset_imports` + `accident_records`). **No permanent local uploaded files require Cloudflare R2.**

## 2. Live Database Baseline Counts
| Table | Count |
|---|---:|
| `cities` | 38 |
| `users` | 39 (`1` `super_admin` + `38` `city_admin`) |
| `user_city_permissions` | 38 |
| `accident_records` | 50 (`45` canonical columns) |
| `accident_hotspots` | 2 |
| `dataset_imports` | 1 |
| `data_archives` | 2 |
| `administrative_audit_logs` | 40 |

## 3. Key Turso (`@libsql/client`) Compatibility Findings
1. **Sync → Async Refactor Required:** Every route (`authRoutes.js`, `publicCityRoutes.js`, `adminRoutes.js`), middleware (`auth.js`), and `auditService.js` currently uses synchronous `node:sqlite` methods. Migrating to `@libsql/client` requires converting database calls to `async`/`await` behind a clean database adapter layer.
2. **Transactions:** `db.exec('BEGIN')` / `COMMIT` / `ROLLBACK` must be replaced with `@libsql/client` interactive transactions (`db.transaction('write')`) or `batch()`.
3. **Render Free Tier Note:** Render Free Web Services sleep after inactivity and have ephemeral local filesystems. Moving the database to **Turso Free** eliminates ephemeral data loss.
4. **Cloudflare Pages SPA Routing:** Needs a `_redirects` file (`/* /index.html 200`) in `frontend/public/` so nested routes (e.g., `/city/coimbatore`, `/admin`) work on refresh.

## 4. Next Steps (Awaiting Approval)
1. **Checkpoint 2:** Create a timestamped backup of `backend/data/road_safety.db` under `deployment-backups/`.
2. **Checkpoint 3–4:** Approve `@libsql/client` adapter migration plan before modifying backend code.
