# Database Schema

The platform uses a multi-city relational schema implemented in SQLite (`node:sqlite`) with UUID primary keys, foreign key constraints, and spatial-ready columns (`center_lat`, `center_lng`, `boundary_geometry`). All city-scoped tables include `city_id` to prevent cross-city data leakage.

## Core Entities
1. `roles` — `super_admin`, `city_admin`, `analyst`, `public_user`
2. `users` — Authenticated accounts with bcrypt password hashes and `role_id`
3. `cities` — Registered cities (`city_id`, `city_name`, `city_slug`, `state`, `country`, `center_lat`, `center_lng`, `reporting_period`, `status`)
4. `user_city_permissions` — Granular per-city `can_view`, `can_edit`, `can_publish` flags
5. `data_sources` — Source provenance, license, and verification status
6. `dataset_imports` — CSV upload metadata, validation error logs, `is_published`, `is_synthetic`
7. `accident_records` — Canonical accident records with date, time, coordinates, severity, collision type, fatalities, injuries
8. `vehicle_information` — Vehicle categories per accident record
9. `road_segments` — Road network geometry and infrastructure attributes
10. `traffic_exposure` — Traffic survey volumes
11. `environmental_conditions` — Weather and visibility observations
12. `accident_hotspots` — Spatial hotspot clusters with `risk_classification`, `methodology_version`, `approval_status`, `is_published`
13. `safety_interventions` — Preventive infrastructure interventions
14. `administrative_audit_logs` — Immutable log of administrative actions
