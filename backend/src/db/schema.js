export const SCHEMA_SQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS roles (
  role_id TEXT PRIMARY KEY,
  role_name TEXT UNIQUE NOT NULL,
  description TEXT
);

CREATE TABLE IF NOT EXISTS users (
  user_id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role_id TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (role_id) REFERENCES roles(role_id)
);

CREATE TABLE IF NOT EXISTS cities (
  city_id TEXT PRIMARY KEY,
  city_name TEXT NOT NULL,
  city_slug TEXT UNIQUE NOT NULL,
  state TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'India',
  description TEXT,
  center_lat REAL,
  center_lng REAL,
  default_zoom INTEGER NOT NULL DEFAULT 12,
  boundary_geometry TEXT,
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  reporting_period TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'draft')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS user_city_permissions (
  permission_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  city_id TEXT NOT NULL,
  can_view INTEGER NOT NULL DEFAULT 1,
  can_edit INTEGER NOT NULL DEFAULT 0,
  can_publish INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(user_id, city_id),
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  FOREIGN KEY (city_id) REFERENCES cities(city_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS data_sources (
  source_id TEXT PRIMARY KEY,
  city_id TEXT,
  source_name TEXT NOT NULL,
  source_type TEXT NOT NULL,
  source_url TEXT,
  reporting_period TEXT,
  geographic_coverage TEXT,
  collection_date TEXT,
  verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('verified', 'pending', 'unverified')),
  data_license TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (city_id) REFERENCES cities(city_id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS dataset_imports (
  import_id TEXT PRIMARY KEY,
  city_id TEXT NOT NULL,
  source_id TEXT,
  uploaded_by TEXT,
  file_name TEXT NOT NULL,
  file_format TEXT NOT NULL DEFAULT 'csv',
  file_size_bytes INTEGER,
  total_rows INTEGER NOT NULL DEFAULT 0,
  valid_rows INTEGER NOT NULL DEFAULT 0,
  invalid_rows INTEGER NOT NULL DEFAULT 0,
  duplicate_rows INTEGER NOT NULL DEFAULT 0,
  validation_errors TEXT,
  column_mapping TEXT,
  status TEXT NOT NULL DEFAULT 'uploaded' CHECK (status IN ('uploaded', 'validated', 'published', 'withheld', 'failed')),
  is_published INTEGER NOT NULL DEFAULT 0,
  is_synthetic INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  published_at TEXT,
  FOREIGN KEY (city_id) REFERENCES cities(city_id) ON DELETE CASCADE,
  FOREIGN KEY (source_id) REFERENCES data_sources(source_id) ON DELETE SET NULL,
  FOREIGN KEY (uploaded_by) REFERENCES users(user_id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS road_segments (
  road_id TEXT PRIMARY KEY,
  city_id TEXT NOT NULL,
  road_name TEXT NOT NULL,
  road_type TEXT,
  intersection_type TEXT,
  road_width_m REAL,
  speed_limit_kmph INTEGER,
  road_surface TEXT,
  street_lighting TEXT,
  geometry_geojson TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (city_id) REFERENCES cities(city_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS accident_records (
  record_id TEXT PRIMARY KEY,
  city_id TEXT NOT NULL,
  import_id TEXT,
  external_accident_id TEXT,
  accident_date TEXT NOT NULL,
  accident_time TEXT,
  hour_of_day INTEGER,
  day_of_week TEXT,
  latitude REAL,
  longitude REAL,
  location_name TEXT,
  road_name TEXT,
  area_name TEXT,
  police_station TEXT,
  accident_severity TEXT NOT NULL,
  collision_type TEXT,
  vehicles_involved INTEGER DEFAULT 1,
  fatalities INTEGER DEFAULT 0,
  injuries INTEGER DEFAULT 0,
  road_condition TEXT,
  lighting_condition TEXT,
  weather_condition TEXT,
  is_published INTEGER NOT NULL DEFAULT 0,
  is_synthetic INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (city_id) REFERENCES cities(city_id) ON DELETE CASCADE,
  FOREIGN KEY (import_id) REFERENCES dataset_imports(import_id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS vehicle_information (
  vehicle_info_id TEXT PRIMARY KEY,
  record_id TEXT NOT NULL,
  city_id TEXT NOT NULL,
  vehicle_category TEXT NOT NULL,
  vehicle_count INTEGER DEFAULT 1,
  FOREIGN KEY (record_id) REFERENCES accident_records(record_id) ON DELETE CASCADE,
  FOREIGN KEY (city_id) REFERENCES cities(city_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS traffic_exposure (
  exposure_id TEXT PRIMARY KEY,
  city_id TEXT NOT NULL,
  road_id TEXT,
  survey_location TEXT NOT NULL,
  latitude REAL,
  longitude REAL,
  survey_date TEXT,
  average_daily_traffic INTEGER,
  peak_hour_volume INTEGER,
  FOREIGN KEY (city_id) REFERENCES cities(city_id) ON DELETE CASCADE,
  FOREIGN KEY (road_id) REFERENCES road_segments(road_id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS environmental_conditions (
  env_id TEXT PRIMARY KEY,
  city_id TEXT NOT NULL,
  observation_date TEXT NOT NULL,
  observation_time TEXT,
  rainfall_mm REAL,
  temperature_c REAL,
  humidity_pct REAL,
  visibility_km REAL,
  weather_condition TEXT,
  FOREIGN KEY (city_id) REFERENCES cities(city_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS accident_hotspots (
  hotspot_id TEXT PRIMARY KEY,
  city_id TEXT NOT NULL,
  hotspot_name TEXT NOT NULL,
  road_or_junction TEXT NOT NULL,
  center_lat REAL NOT NULL,
  center_lng REAL NOT NULL,
  radius_meters REAL NOT NULL DEFAULT 250,
  total_accidents INTEGER NOT NULL DEFAULT 0,
  fatalities INTEGER NOT NULL DEFAULT 0,
  injuries INTEGER NOT NULL DEFAULT 0,
  risk_classification TEXT NOT NULL DEFAULT 'moderate' CHECK (risk_classification IN ('critical', 'high', 'moderate', 'low')),
  reporting_period TEXT,
  description TEXT,
  methodology_version TEXT NOT NULL DEFAULT 'spatial-grid-v1',
  approval_status TEXT NOT NULL DEFAULT 'pending' CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  is_published INTEGER NOT NULL DEFAULT 0,
  is_synthetic INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (city_id) REFERENCES cities(city_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS safety_interventions (
  intervention_id TEXT PRIMARY KEY,
  city_id TEXT NOT NULL,
  hotspot_id TEXT,
  road_id TEXT,
  title TEXT NOT NULL,
  intervention_type TEXT,
  status TEXT NOT NULL DEFAULT 'proposed' CHECK (status IN ('proposed', 'in_progress', 'completed')),
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (city_id) REFERENCES cities(city_id) ON DELETE CASCADE,
  FOREIGN KEY (hotspot_id) REFERENCES accident_hotspots(hotspot_id) ON DELETE SET NULL,
  FOREIGN KEY (road_id) REFERENCES road_segments(road_id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS administrative_audit_logs (
  log_id TEXT PRIMARY KEY,
  user_id TEXT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  city_id TEXT,
  details TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS data_archives (
  archive_id TEXT PRIMARY KEY,
  city_id TEXT NOT NULL,
  city_name TEXT NOT NULL,
  initiated_by TEXT,
  initiated_by_email TEXT,
  initiated_by_role TEXT NOT NULL,
  accident_count INTEGER NOT NULL DEFAULT 0,
  hotspot_count INTEGER NOT NULL DEFAULT 0,
  vehicle_count INTEGER NOT NULL DEFAULT 0,
  intervention_count INTEGER NOT NULL DEFAULT 0,
  import_count INTEGER NOT NULL DEFAULT 0,
  total_archived_records INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'success',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (city_id) REFERENCES cities(city_id)
);

CREATE TABLE IF NOT EXISTS data_archive_items (
  item_id TEXT PRIMARY KEY,
  archive_id TEXT NOT NULL,
  source_table TEXT NOT NULL,
  original_record_id TEXT,
  payload_json TEXT NOT NULL,
  FOREIGN KEY (archive_id) REFERENCES data_archives(archive_id)
);

CREATE INDEX IF NOT EXISTS idx_archives_city ON data_archives(city_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_archive_items_archive ON data_archive_items(archive_id, source_table);

CREATE INDEX IF NOT EXISTS idx_accidents_city_date ON accident_records(city_id, accident_date);
CREATE INDEX IF NOT EXISTS idx_accidents_city_severity ON accident_records(city_id, accident_severity);
CREATE INDEX IF NOT EXISTS idx_accidents_city_coords ON accident_records(city_id, latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_hotspots_city ON accident_hotspots(city_id, is_published);
CREATE INDEX IF NOT EXISTS idx_imports_city ON dataset_imports(city_id, status);
CREATE INDEX IF NOT EXISTS idx_audit_created ON administrative_audit_logs(created_at DESC);
`;
