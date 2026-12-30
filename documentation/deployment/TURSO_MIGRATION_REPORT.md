# Turso Production Database Migration Report (`CHECKPOINT 5`)

- **Status:** **PASSED** (`exit code 0`)
- **Migration Timestamp:** `2026-12-28`
- **Source Database:** `backend/data/road_safety.db` (opened strictly `readOnly: true`, untouched)
- **Verified Backup:** `deployment-backups/pre_turso_migration_20261228_130854/road_safety.db` (untouched)
- **Destination:** Turso Free (`TURSO_DATABASE_URL` configured in `backend/.env`, credentials not logged)

## Table-by-Table Verification (Exact PK & SHA-256 Match)

| Table | Source Rows | Turso Rows | SHA-256 Verification |
|---|---:|---:|---|
| `roles` | 4 | 4 | **OK** |
| `users` | 39 | 39 | **OK** |
| `cities` | 38 | 38 | **OK** |
| `user_city_permissions` | 38 | 38 | **OK** |
| `data_sources` | 0 | 0 | **OK** |
| `dataset_imports` | 1 | 1 | **OK** |
| `road_segments` | 0 | 0 | **OK** |
| `accident_records` | 50 | 50 | **OK** |
| `vehicle_information` | 0 | 0 | **OK** |
| `traffic_exposure` | 0 | 0 | **OK** |
| `environmental_conditions` | 0 | 0 | **OK** |
| `accident_hotspots` | 2 | 2 | **OK** |
| `safety_interventions` | 0 | 0 | **OK** |
| `administrative_audit_logs` | 40 | 40 | **OK** |
| `data_archives` | 2 | 2 | **OK** |
| `data_archive_items` | 51 | 51 | **OK** |

## Integrity Summary
- **Foreign-key violations (`PRAGMA foreign_key_check` on Turso):** `0`
- **Row-level SHA-256 mismatches:** `0`
- **Production cutover performed:** No (awaiting Checkpoint 6 approval).
