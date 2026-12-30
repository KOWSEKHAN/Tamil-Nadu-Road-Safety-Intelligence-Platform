# Production Database Baseline (`CHECKPOINT 2`)

- **Backup Directory:** `deployment-backups/pre_turso_migration_20261228_130854/` (excluded from Git via `.gitignore`)
- **Backup File:** `road_safety.db`
- **Backup Method:** SQLite `VACUUM INTO` (WAL-safe atomic snapshot)
- **File Size:** `331,776` bytes
- **SHA-256 Checksum:** `911648b796867b2c824fda092497c6e97658722d3de9a4d97a21232072c9229d`
- **`PRAGMA integrity_check`:** `ok`
- **`PRAGMA foreign_key_check`:** `0` issues

## Verified Table Counts (vs. Checkpoint 1 Baseline)

| Table | Count | Matches Baseline? |
|---|---:|---|
| `cities` | **38** | YES |
| `users` | **39** | YES (`1` `super_admin` + `38` `city_admin`) |
| `user_city_permissions` | **38** | YES |
| `roles` | **4** | YES |
| `accident_records` | **50** | YES (`45` canonical columns) |
| `accident_hotspots` | **2** | YES |
| `dataset_imports` | **1** | YES |
| `data_archives` | **2** | YES |
| `data_archive_items` | **51** | YES |
| `administrative_audit_logs` | **40** | YES |
| `data_sources` | **0** | YES |
| `road_segments` | **0** | YES |
| `traffic_exposure` | **0** | YES |
| `environmental_conditions` | **0** | YES |
| `safety_interventions` | **0** | YES |
| `vehicle_information` | **0** | YES |
