# SQLite Database Schema Audit

**Database path:** `backend/data/road_safety.db`

## `accident_hotspots` (1 rows)
| Column | Type | Not Null | PK | Default |
|---|---|---|---|---|
| `hotspot_id` | `TEXT` | NO | YES |  |
| `city_id` | `TEXT` | YES | NO |  |
| `hotspot_name` | `TEXT` | YES | NO |  |
| `road_or_junction` | `TEXT` | YES | NO |  |
| `center_lat` | `REAL` | YES | NO |  |
| `center_lng` | `REAL` | YES | NO |  |
| `radius_meters` | `REAL` | YES | NO | 250 |
| `total_accidents` | `INTEGER` | YES | NO | 0 |
| `fatalities` | `INTEGER` | YES | NO | 0 |
| `injuries` | `INTEGER` | YES | NO | 0 |
| `risk_classification` | `TEXT` | YES | NO | 'moderate' |
| `reporting_period` | `TEXT` | NO | NO |  |
| `description` | `TEXT` | NO | NO |  |
| `methodology_version` | `TEXT` | YES | NO | 'spatial-grid-v1' |
| `approval_status` | `TEXT` | YES | NO | 'pending' |
| `is_published` | `INTEGER` | YES | NO | 0 |
| `is_synthetic` | `INTEGER` | YES | NO | 0 |
| `created_at` | `TEXT` | YES | NO | datetime('now') |
| `updated_at` | `TEXT` | YES | NO | datetime('now') |

## `accident_records` (3 rows)
| Column | Type | Not Null | PK | Default |
|---|---|---|---|---|
| `record_id` | `TEXT` | NO | YES |  |
| `city_id` | `TEXT` | YES | NO |  |
| `import_id` | `TEXT` | NO | NO |  |
| `external_accident_id` | `TEXT` | NO | NO |  |
| `accident_date` | `TEXT` | YES | NO |  |
| `accident_time` | `TEXT` | NO | NO |  |
| `hour_of_day` | `INTEGER` | NO | NO |  |
| `day_of_week` | `TEXT` | NO | NO |  |
| `latitude` | `REAL` | NO | NO |  |
| `longitude` | `REAL` | NO | NO |  |
| `location_name` | `TEXT` | NO | NO |  |
| `road_name` | `TEXT` | NO | NO |  |
| `area_name` | `TEXT` | NO | NO |  |
| `police_station` | `TEXT` | NO | NO |  |
| `accident_severity` | `TEXT` | YES | NO |  |
| `collision_type` | `TEXT` | NO | NO |  |
| `vehicles_involved` | `INTEGER` | NO | NO | 1 |
| `fatalities` | `INTEGER` | NO | NO | 0 |
| `injuries` | `INTEGER` | NO | NO | 0 |
| `road_condition` | `TEXT` | NO | NO |  |
| `lighting_condition` | `TEXT` | NO | NO |  |
| `weather_condition` | `TEXT` | NO | NO |  |
| `is_published` | `INTEGER` | YES | NO | 0 |
| `is_synthetic` | `INTEGER` | YES | NO | 0 |
| `created_at` | `TEXT` | YES | NO | datetime('now') |
| `junction` | `TEXT` | NO | NO |  |
| `description` | `TEXT` | NO | NO |  |
| `data_source` | `TEXT` | NO | NO |  |

## `administrative_audit_logs` (6 rows)
| Column | Type | Not Null | PK | Default |
|---|---|---|---|---|
| `log_id` | `TEXT` | NO | YES |  |
| `user_id` | `TEXT` | NO | NO |  |
| `action` | `TEXT` | YES | NO |  |
| `entity_type` | `TEXT` | YES | NO |  |
| `entity_id` | `TEXT` | NO | NO |  |
| `city_id` | `TEXT` | NO | NO |  |
| `details` | `TEXT` | NO | NO |  |
| `created_at` | `TEXT` | YES | NO | datetime('now') |

## `cities` (2 rows)
| Column | Type | Not Null | PK | Default |
|---|---|---|---|---|
| `city_id` | `TEXT` | NO | YES |  |
| `city_name` | `TEXT` | YES | NO |  |
| `city_slug` | `TEXT` | YES | NO |  |
| `state` | `TEXT` | YES | NO |  |
| `country` | `TEXT` | YES | NO | 'India' |
| `description` | `TEXT` | NO | NO |  |
| `center_lat` | `REAL` | NO | NO |  |
| `center_lng` | `REAL` | NO | NO |  |
| `default_zoom` | `INTEGER` | YES | NO | 12 |
| `boundary_geometry` | `TEXT` | NO | NO |  |
| `timezone` | `TEXT` | YES | NO | 'Asia/Kolkata' |
| `reporting_period` | `TEXT` | NO | NO |  |
| `status` | `TEXT` | YES | NO | 'active' |
| `created_at` | `TEXT` | YES | NO | datetime('now') |
| `updated_at` | `TEXT` | YES | NO | datetime('now') |
| `district` | `TEXT` | NO | NO |  |

## `data_sources` (0 rows)
| Column | Type | Not Null | PK | Default |
|---|---|---|---|---|
| `source_id` | `TEXT` | NO | YES |  |
| `city_id` | `TEXT` | NO | NO |  |
| `source_name` | `TEXT` | YES | NO |  |
| `source_type` | `TEXT` | YES | NO |  |
| `source_url` | `TEXT` | NO | NO |  |
| `reporting_period` | `TEXT` | NO | NO |  |
| `geographic_coverage` | `TEXT` | NO | NO |  |
| `collection_date` | `TEXT` | NO | NO |  |
| `verification_status` | `TEXT` | YES | NO | 'pending' |
| `data_license` | `TEXT` | NO | NO |  |
| `created_at` | `TEXT` | YES | NO | datetime('now') |

## `dataset_imports` (1 rows)
| Column | Type | Not Null | PK | Default |
|---|---|---|---|---|
| `import_id` | `TEXT` | NO | YES |  |
| `city_id` | `TEXT` | YES | NO |  |
| `source_id` | `TEXT` | NO | NO |  |
| `uploaded_by` | `TEXT` | NO | NO |  |
| `file_name` | `TEXT` | YES | NO |  |
| `file_format` | `TEXT` | YES | NO | 'csv' |
| `file_size_bytes` | `INTEGER` | NO | NO |  |
| `total_rows` | `INTEGER` | YES | NO | 0 |
| `valid_rows` | `INTEGER` | YES | NO | 0 |
| `invalid_rows` | `INTEGER` | YES | NO | 0 |
| `duplicate_rows` | `INTEGER` | YES | NO | 0 |
| `validation_errors` | `TEXT` | NO | NO |  |
| `column_mapping` | `TEXT` | NO | NO |  |
| `status` | `TEXT` | YES | NO | 'uploaded' |
| `is_published` | `INTEGER` | YES | NO | 0 |
| `is_synthetic` | `INTEGER` | YES | NO | 0 |
| `created_at` | `TEXT` | YES | NO | datetime('now') |
| `published_at` | `TEXT` | NO | NO |  |

## `environmental_conditions` (0 rows)
| Column | Type | Not Null | PK | Default |
|---|---|---|---|---|
| `env_id` | `TEXT` | NO | YES |  |
| `city_id` | `TEXT` | YES | NO |  |
| `observation_date` | `TEXT` | YES | NO |  |
| `observation_time` | `TEXT` | NO | NO |  |
| `rainfall_mm` | `REAL` | NO | NO |  |
| `temperature_c` | `REAL` | NO | NO |  |
| `humidity_pct` | `REAL` | NO | NO |  |
| `visibility_km` | `REAL` | NO | NO |  |
| `weather_condition` | `TEXT` | NO | NO |  |

## `road_segments` (0 rows)
| Column | Type | Not Null | PK | Default |
|---|---|---|---|---|
| `road_id` | `TEXT` | NO | YES |  |
| `city_id` | `TEXT` | YES | NO |  |
| `road_name` | `TEXT` | YES | NO |  |
| `road_type` | `TEXT` | NO | NO |  |
| `intersection_type` | `TEXT` | NO | NO |  |
| `road_width_m` | `REAL` | NO | NO |  |
| `speed_limit_kmph` | `INTEGER` | NO | NO |  |
| `road_surface` | `TEXT` | NO | NO |  |
| `street_lighting` | `TEXT` | NO | NO |  |
| `geometry_geojson` | `TEXT` | NO | NO |  |
| `created_at` | `TEXT` | YES | NO | datetime('now') |

## `roles` (4 rows)
| Column | Type | Not Null | PK | Default |
|---|---|---|---|---|
| `role_id` | `TEXT` | NO | YES |  |
| `role_name` | `TEXT` | YES | NO |  |
| `description` | `TEXT` | NO | NO |  |

## `safety_interventions` (0 rows)
| Column | Type | Not Null | PK | Default |
|---|---|---|---|---|
| `intervention_id` | `TEXT` | NO | YES |  |
| `city_id` | `TEXT` | YES | NO |  |
| `hotspot_id` | `TEXT` | NO | NO |  |
| `road_id` | `TEXT` | NO | NO |  |
| `title` | `TEXT` | YES | NO |  |
| `intervention_type` | `TEXT` | NO | NO |  |
| `status` | `TEXT` | YES | NO | 'proposed' |
| `notes` | `TEXT` | NO | NO |  |
| `created_at` | `TEXT` | YES | NO | datetime('now') |

## `traffic_exposure` (0 rows)
| Column | Type | Not Null | PK | Default |
|---|---|---|---|---|
| `exposure_id` | `TEXT` | NO | YES |  |
| `city_id` | `TEXT` | YES | NO |  |
| `road_id` | `TEXT` | NO | NO |  |
| `survey_location` | `TEXT` | YES | NO |  |
| `latitude` | `REAL` | NO | NO |  |
| `longitude` | `REAL` | NO | NO |  |
| `survey_date` | `TEXT` | NO | NO |  |
| `average_daily_traffic` | `INTEGER` | NO | NO |  |
| `peak_hour_volume` | `INTEGER` | NO | NO |  |

## `user_city_permissions` (1 rows)
| Column | Type | Not Null | PK | Default |
|---|---|---|---|---|
| `permission_id` | `TEXT` | NO | YES |  |
| `user_id` | `TEXT` | YES | NO |  |
| `city_id` | `TEXT` | YES | NO |  |
| `can_view` | `INTEGER` | YES | NO | 1 |
| `can_edit` | `INTEGER` | YES | NO | 0 |
| `can_publish` | `INTEGER` | YES | NO | 0 |
| `created_at` | `TEXT` | YES | NO | datetime('now') |

## `users` (2 rows)
| Column | Type | Not Null | PK | Default |
|---|---|---|---|---|
| `user_id` | `TEXT` | NO | YES |  |
| `full_name` | `TEXT` | YES | NO |  |
| `email` | `TEXT` | YES | NO |  |
| `password_hash` | `TEXT` | YES | NO |  |
| `role_id` | `TEXT` | YES | NO |  |
| `is_active` | `INTEGER` | YES | NO | 1 |
| `created_at` | `TEXT` | YES | NO | datetime('now') |
| `updated_at` | `TEXT` | YES | NO | datetime('now') |

## `vehicle_information` (0 rows)
| Column | Type | Not Null | PK | Default |
|---|---|---|---|---|
| `vehicle_info_id` | `TEXT` | NO | YES |  |
| `record_id` | `TEXT` | YES | NO |  |
| `city_id` | `TEXT` | YES | NO |  |
| `vehicle_category` | `TEXT` | YES | NO |  |
| `vehicle_count` | `INTEGER` | NO | NO | 1 |
