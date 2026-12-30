import express from 'express';
import crypto from 'crypto';
import multer from 'multer';
import bcrypt from 'bcryptjs';
import { queryOne, queryAll, executeSql, withTransaction } from '../db/libsqlAdapter.js';
import { config } from '../config/env.js';
import { authenticateToken, requireRole, requireCityAccess } from '../middleware/auth.js';
import { logAudit } from '../services/auditService.js';
import { parseAndValidateCsv } from '../services/csvIngestionService.js';
import { computeSpatialHotspots } from '../services/geospatialService.js';

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.maxUploadSizeMb * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.toLowerCase().endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are currently supported'));
    }
  },
});

router.use(authenticateToken);
router.use(requireRole('super_admin', 'city_admin', 'analyst'));

// GET /api/v1/admin/dashboard (Role-scoped: super_admin = statewide; city_admin = assigned city only)
router.get('/dashboard', async (req, res, next) => {
  try {
    if (req.user.role_id === 'city_admin') {
      const perm = await queryOne(
        `SELECT p.city_id, c.city_name, c.city_slug, c.state, c.reporting_period
         FROM user_city_permissions p
         JOIN cities c ON p.city_id = c.city_id
         WHERE p.user_id = ? AND p.can_view = 1
         LIMIT 1`,
        [req.user.user_id]
      );

      if (!perm) {
        return res.status(403).json({ error: 'No city assigned to this City Admin account' });
      }

      const cid = perm.city_id;
      const accKpis = await queryOne(
        `SELECT COUNT(*) AS total_published_accidents,
                COALESCE(SUM(fatalities), 0) AS total_fatalities,
                COALESCE(SUM(injuries), 0) AS total_injuries
         FROM accident_records
         WHERE city_id = ? AND is_published = 1 AND is_synthetic = 0`,
        [cid]
      );

      const identifiedHotspots = (
        await queryOne(
          `SELECT COUNT(*) AS c FROM accident_hotspots
           WHERE city_id = ? AND is_published = 1 AND is_synthetic = 0`,
          [cid]
        )
      ).c;

      const datasetImports = (await queryOne('SELECT COUNT(*) AS c FROM dataset_imports WHERE city_id = ?', [cid])).c;
      const pendingVerification = (
        await queryOne(
          "SELECT COUNT(*) AS c FROM accident_records WHERE city_id = ? AND COALESCE(verification_status, 'pending') = 'pending' AND is_synthetic = 0",
          [cid]
        )
      ).c;
      const latestImport = (await queryOne('SELECT MAX(created_at) AS dt FROM dataset_imports WHERE city_id = ?', [cid])).dt;

      const byMonth = await queryAll(
        `SELECT substr(accident_date, 1, 7) AS month, COUNT(*) AS count
         FROM accident_records
         WHERE city_id = ? AND is_published = 1 AND is_synthetic = 0
         GROUP BY month ORDER BY month ASC`,
        [cid]
      );

      const bySeverity = await queryAll(
        `SELECT accident_severity AS name, COUNT(*) AS value
         FROM accident_records
         WHERE city_id = ? AND is_published = 1 AND is_synthetic = 0
         GROUP BY accident_severity ORDER BY value DESC`,
        [cid]
      );

      const byRoadCondition = await queryAll(
        `SELECT COALESCE(road_condition, 'Unspecified') AS name, COUNT(*) AS count
         FROM accident_records
         WHERE city_id = ? AND is_published = 1 AND is_synthetic = 0
         GROUP BY name ORDER BY count DESC LIMIT 8`,
        [cid]
      );

      const byCollisionType = await queryAll(
        `SELECT COALESCE(collision_type, 'Unspecified') AS name, COUNT(*) AS count
         FROM accident_records
         WHERE city_id = ? AND is_published = 1 AND is_synthetic = 0
         GROUP BY name ORDER BY count DESC LIMIT 8`,
        [cid]
      );

      const recentImports = await queryAll(
        `SELECT import_id, file_name, total_rows, valid_rows, status, created_at
         FROM dataset_imports WHERE city_id = ? ORDER BY created_at DESC LIMIT 5`,
        [cid]
      );

      const recentAccidents = await queryAll(
        `SELECT record_id, accident_date, location_name, road_name, accident_severity, verification_status
         FROM accident_records WHERE city_id = ? AND is_synthetic = 0
         ORDER BY created_at DESC LIMIT 5`,
        [cid]
      );

      const recentActivity = await queryAll(
        `SELECT l.log_id, l.action, l.entity_type, l.created_at, u.full_name AS user_name
         FROM administrative_audit_logs l
         LEFT JOIN users u ON l.user_id = u.user_id
         WHERE l.city_id = ?
         ORDER BY l.created_at DESC LIMIT 10`,
        [cid]
      );

      return res.json({
        role: 'city_admin',
        city: perm,
        metrics: {
          ...accKpis,
          identified_hotspots: identifiedHotspots,
          dataset_imports: datasetImports,
          pending_verification: pendingVerification,
          latest_import_date: latestImport,
        },
        charts: {
          by_month: byMonth,
          by_severity: bySeverity,
          by_road_condition: byRoadCondition,
          by_collision_type: byCollisionType,
        },
        recent_imports: recentImports,
        recent_accidents: recentAccidents,
        recent_activity: recentActivity,
      });
    }

    // Super Admin statewide overview
    const totalCities = (await queryOne('SELECT COUNT(*) AS count FROM cities')).count;
    const activeCities = (await queryOne("SELECT COUNT(*) AS count FROM cities WHERE status = 'active'")).count;
    const reportingCities = (
      await queryOne('SELECT COUNT(DISTINCT city_id) AS count FROM accident_records WHERE is_published = 1 AND is_synthetic = 0')
    ).count;
    const accTotals = await queryOne(
      `SELECT COUNT(*) AS total_published_accidents,
              COALESCE(SUM(fatalities), 0) AS total_fatalities,
              COALESCE(SUM(injuries), 0) AS total_injuries
       FROM accident_records WHERE is_published = 1 AND is_synthetic = 0`
    );
    const uploadedDatasets = (await queryOne('SELECT COUNT(*) AS count FROM dataset_imports')).count;
    const totalRecords = (await queryOne('SELECT COUNT(*) AS count FROM accident_records WHERE is_synthetic = 0')).count;
    const totalHotspots = (
      await queryOne('SELECT COUNT(*) AS count FROM accident_hotspots WHERE is_published = 1 AND is_synthetic = 0')
    ).count;
    const pendingVerification = (
      await queryOne("SELECT COUNT(*) AS count FROM accident_records WHERE COALESCE(verification_status, 'pending') = 'pending' AND is_synthetic = 0")
    ).count;
    const activeCityAdmins = (
      await queryOne("SELECT COUNT(*) AS count FROM users WHERE role_id = 'city_admin' AND is_active = 1")
    ).count;

    const byMonth = await queryAll(
      `SELECT substr(accident_date, 1, 7) AS month, COUNT(*) AS count
       FROM accident_records WHERE is_published = 1 AND is_synthetic = 0
       GROUP BY month ORDER BY month ASC`
    );

    const byDistrict = await queryAll(
      `SELECT c.city_name AS district, COUNT(ar.record_id) AS count, COALESCE(SUM(ar.fatalities), 0) AS fatalities
       FROM accident_records ar
       JOIN cities c ON ar.city_id = c.city_id
       WHERE ar.is_published = 1 AND ar.is_synthetic = 0
       GROUP BY ar.city_id ORDER BY count DESC`
    );

    const bySeverity = await queryAll(
      `SELECT accident_severity AS name, COUNT(*) AS value
       FROM accident_records WHERE is_published = 1 AND is_synthetic = 0
       GROUP BY accident_severity ORDER BY value DESC`
    );

    const cityOverview = await queryAll(
      `SELECT c.city_id, c.city_name, c.city_slug, c.status,
              (SELECT u.email FROM user_city_permissions p JOIN users u ON p.user_id = u.user_id WHERE p.city_id = c.city_id AND u.role_id = 'city_admin' LIMIT 1) AS admin_email,
              (SELECT COUNT(*) FROM accident_records ar WHERE ar.city_id = c.city_id AND ar.is_published = 1 AND ar.is_synthetic = 0) AS accident_count,
              (SELECT COALESCE(SUM(ar.fatalities), 0) FROM accident_records ar WHERE ar.city_id = c.city_id AND ar.is_published = 1 AND ar.is_synthetic = 0) AS fatalities,
              (SELECT COUNT(*) FROM accident_hotspots h WHERE h.city_id = c.city_id AND h.is_published = 1 AND h.is_synthetic = 0) AS hotspots,
              (SELECT COUNT(*) FROM dataset_imports d WHERE d.city_id = c.city_id) AS imports
       FROM cities c
       ORDER BY accident_count DESC, c.city_name ASC`
    );

    const recentActivity = await queryAll(
      `SELECT l.log_id, l.action, l.entity_type, l.created_at, u.full_name AS user_name
       FROM administrative_audit_logs l
       LEFT JOIN users u ON l.user_id = u.user_id
       ORDER BY l.created_at DESC LIMIT 15`
    );

    res.json({
      role: 'super_admin',
      metrics: {
        total_cities: totalCities,
        active_cities: activeCities,
        reporting_cities: reportingCities,
        cities_without_data: Math.max(0, totalCities - reportingCities),
        uploaded_datasets: uploadedDatasets,
        total_accident_records: totalRecords,
        published_accident_records: accTotals.total_published_accidents,
        total_fatalities: accTotals.total_fatalities,
        total_injuries: accTotals.total_injuries,
        total_accident_hotspots: totalHotspots,
        pending_verification: pendingVerification,
        active_city_admins: activeCityAdmins,
      },
      charts: {
        by_month: byMonth,
        by_district: byDistrict,
        by_severity: bySeverity,
      },
      city_overview: cityOverview,
      recent_activity: recentActivity,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/admin/cities
router.get('/cities', async (req, res, next) => {
  try {
    const where = [];
    const params = [];

    if (req.user.role_id !== 'super_admin') {
      where.push('c.city_id IN (SELECT city_id FROM user_city_permissions WHERE user_id = ? AND can_view = 1)');
      params.push(req.user.user_id);
    }
    if (req.query.search) {
      const q = `%${req.query.search.trim().toLowerCase()}%`;
      where.push('(LOWER(c.city_name) LIKE ? OR LOWER(c.city_slug) LIKE ?)');
      params.push(q, q);
    }
    if (req.query.district) {
      where.push('LOWER(COALESCE(c.district, "")) LIKE ?');
      params.push(`%${req.query.district.trim().toLowerCase()}%`);
    }
    if (req.query.status) {
      where.push('c.status = ?');
      params.push(req.query.status.trim().toLowerCase());
    }

    const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
    const cities = await queryAll(
      `SELECT c.*,
              (SELECT COUNT(*) FROM accident_records ar WHERE ar.city_id = c.city_id AND ar.is_synthetic = 0) AS accident_count
       FROM cities c
       ${whereSql}
       ORDER BY c.city_name ASC`,
      params
    );

    res.json({ cities });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/admin/cities/:cityId
router.get('/cities/:cityId', requireCityAccess('can_view'), async (req, res, next) => {
  try {
    const city = await queryOne('SELECT * FROM cities WHERE city_id = ?', [req.params.cityId]);
    if (!city) return res.status(404).json({ error: 'City not found' });
    res.json({ city });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/admin/cities (Super Admin only)
router.post('/cities', requireRole('super_admin'), async (req, res, next) => {
  try {
    const {
      city_name,
      city_slug,
      district = null,
      state,
      country = 'India',
      description = null,
      center_lat = null,
      center_lng = null,
      default_zoom = 12,
      boundary_geometry = null,
      timezone = 'Asia/Kolkata',
      reporting_period = null,
      status = 'active',
    } = req.body || {};

    if (!city_name || !state) {
      return res.status(400).json({ error: 'city_name and state are required' });
    }

    if (center_lat !== null && center_lat !== '' && (Number.isNaN(Number(center_lat)) || Number(center_lat) < -90 || Number(center_lat) > 90)) {
      return res.status(400).json({ error: 'Invalid center_lat' });
    }
    if (center_lng !== null && center_lng !== '' && (Number.isNaN(Number(center_lng)) || Number(center_lng) < -180 || Number(center_lng) > 180)) {
      return res.status(400).json({ error: 'Invalid center_lng' });
    }

    let boundaryStr = null;
    if (boundary_geometry) {
      try {
        const parsed = typeof boundary_geometry === 'string' ? JSON.parse(boundary_geometry) : boundary_geometry;
        boundaryStr = JSON.stringify(parsed);
      } catch {
        return res.status(400).json({ error: 'Invalid GeoJSON boundary_geometry' });
      }
    }

    const slug = (city_slug || city_name)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const existing = await queryOne('SELECT city_id FROM cities WHERE city_slug = ?', [slug]);
    if (existing) {
      return res.status(409).json({ error: 'A city with this slug already exists' });
    }

    const cityId = crypto.randomUUID();
    await executeSql(
      `INSERT INTO cities (city_id, city_name, city_slug, district, state, country, description, center_lat, center_lng, default_zoom, boundary_geometry, timezone, reporting_period, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        cityId,
        city_name.trim(),
        slug,
        district ? String(district).trim() : null,
        state.trim(),
        country.trim(),
        description || null,
        center_lat !== null && center_lat !== '' ? Number(center_lat) : null,
        center_lng !== null && center_lng !== '' ? Number(center_lng) : null,
        Number(default_zoom) || 12,
        boundaryStr,
        timezone,
        reporting_period || null,
        status,
      ]
    );

    await logAudit({
      userId: req.user.user_id,
      action: 'CREATE_CITY',
      entityType: 'city',
      entityId: cityId,
      cityId,
      details: { city_name, city_slug: slug },
    });

    const city = await queryOne('SELECT * FROM cities WHERE city_id = ?', [cityId]);
    res.status(201).json({ city });
  } catch (err) {
    next(err);
  }
});

// PUT /api/v1/admin/cities/:cityId
router.put('/cities/:cityId', requireRole('super_admin', 'city_admin'), requireCityAccess('can_edit'), async (req, res, next) => {
  try {
    const existing = await queryOne('SELECT * FROM cities WHERE city_id = ?', [req.params.cityId]);
    if (!existing) return res.status(404).json({ error: 'City not found' });

    const fields = [
      'city_name',
      'district',
      'state',
      'country',
      'description',
      'center_lat',
      'center_lng',
      'default_zoom',
      'timezone',
      'reporting_period',
      'status',
    ];
    const updates = {};
    for (const f of fields) {
      if (req.body[f] !== undefined) updates[f] = req.body[f];
    }

    const merged = { ...existing, ...updates };
    await executeSql(
      `UPDATE cities
       SET city_name = ?, district = ?, state = ?, country = ?, description = ?, center_lat = ?, center_lng = ?,
           default_zoom = ?, timezone = ?, reporting_period = ?, status = ?, updated_at = datetime('now')
       WHERE city_id = ?`,
      [
        merged.city_name,
        merged.district || null,
        merged.state,
        merged.country,
        merged.description || null,
        merged.center_lat !== null && merged.center_lat !== '' ? Number(merged.center_lat) : null,
        merged.center_lng !== null && merged.center_lng !== '' ? Number(merged.center_lng) : null,
        Number(merged.default_zoom) || 12,
        merged.timezone,
        merged.reporting_period || null,
        merged.status,
        req.params.cityId,
      ]
    );

    await logAudit({
      userId: req.user.user_id,
      action: 'UPDATE_CITY',
      entityType: 'city',
      entityId: req.params.cityId,
      cityId: req.params.cityId,
      details: updates,
    });

    const city = await queryOne('SELECT * FROM cities WHERE city_id = ?', [req.params.cityId]);
    res.json({ city });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/admin/cities/:cityId/status
router.patch('/cities/:cityId/status', requireRole('super_admin', 'city_admin'), requireCityAccess('can_edit'), async (req, res, next) => {
  try {
    const { status } = req.body || {};
    if (!['active', 'inactive', 'draft'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status. Must be active, inactive, or draft' });
    }
    const existing = await queryOne('SELECT city_id FROM cities WHERE city_id = ?', [req.params.cityId]);
    if (!existing) return res.status(404).json({ error: 'City not found' });

    await executeSql("UPDATE cities SET status = ?, updated_at = datetime('now') WHERE city_id = ?", [status, req.params.cityId]);
    await logAudit({
      userId: req.user.user_id,
      action: 'UPDATE_CITY_STATUS',
      entityType: 'city',
      entityId: req.params.cityId,
      cityId: req.params.cityId,
      details: { status },
    });
    res.json({ city_id: req.params.cityId, status });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/v1/admin/cities/:cityId/data
router.delete('/cities/:cityId/data', requireRole('super_admin', 'city_admin'), requireCityAccess('can_edit'), async (req, res, next) => {
  try {
    const city = await queryOne('SELECT * FROM cities WHERE city_id = ?', [req.params.cityId]);
    if (!city) return res.status(404).json({ error: 'City not found' });

    const archiveId = crypto.randomUUID();
    const counts = await withTransaction(async (tx) => {
      const vehicles = (await tx.execute({ sql: 'SELECT * FROM vehicle_information WHERE city_id = ?', args: [city.city_id] })).rows;
      const interventions = (await tx.execute({ sql: 'SELECT * FROM safety_interventions WHERE city_id = ?', args: [city.city_id] })).rows;
      const accidents = (await tx.execute({ sql: 'SELECT * FROM accident_records WHERE city_id = ?', args: [city.city_id] })).rows;
      const hotspots = (await tx.execute({ sql: 'SELECT * FROM accident_hotspots WHERE city_id = ?', args: [city.city_id] })).rows;
      const imports = (await tx.execute({ sql: 'SELECT * FROM dataset_imports WHERE city_id = ?', args: [city.city_id] })).rows;

      const c = {
        accident_records: accidents.length,
        accident_hotspots: hotspots.length,
        vehicle_information: vehicles.length,
        safety_interventions: interventions.length,
        dataset_imports: imports.length,
      };
      const totalArchived = accidents.length + hotspots.length + vehicles.length + interventions.length + imports.length;

      await tx.execute({
        sql: `INSERT INTO data_archives
              (archive_id, city_id, city_name, initiated_by, initiated_by_email, initiated_by_role,
               accident_count, hotspot_count, vehicle_count, intervention_count, import_count, total_archived_records, status)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'success')`,
        args: [
          archiveId,
          city.city_id,
          city.city_name,
          req.user.user_id,
          req.user.email,
          req.user.role_id,
          c.accident_records,
          c.accident_hotspots,
          c.vehicle_information,
          c.safety_interventions,
          c.dataset_imports,
          totalArchived,
        ],
      });

      const archiveRows = async (table, idKey, rows) => {
        for (const row of rows) {
          await tx.execute({
            sql: `INSERT INTO data_archive_items (item_id, archive_id, source_table, original_record_id, payload_json)
                  VALUES (?, ?, ?, ?, ?)`,
            args: [crypto.randomUUID(), archiveId, table, row[idKey] || null, JSON.stringify(row)],
          });
        }
      };

      await archiveRows('vehicle_information', 'vehicle_info_id', vehicles);
      await archiveRows('safety_interventions', 'intervention_id', interventions);
      await archiveRows('accident_records', 'record_id', accidents);
      await archiveRows('accident_hotspots', 'hotspot_id', hotspots);
      await archiveRows('dataset_imports', 'import_id', imports);

      await tx.execute({ sql: 'DELETE FROM vehicle_information WHERE city_id = ?', args: [city.city_id] });
      await tx.execute({ sql: 'DELETE FROM safety_interventions WHERE city_id = ?', args: [city.city_id] });
      await tx.execute({ sql: 'DELETE FROM accident_records WHERE city_id = ?', args: [city.city_id] });
      await tx.execute({ sql: 'DELETE FROM accident_hotspots WHERE city_id = ?', args: [city.city_id] });
      await tx.execute({ sql: 'DELETE FROM dataset_imports WHERE city_id = ?', args: [city.city_id] });

      return c;
    });

    await logAudit({
      userId: req.user.user_id,
      action: 'CLEAR_CITY_OPERATIONAL_DATA',
      entityType: 'city',
      entityId: city.city_id,
      cityId: city.city_id,
      details: { archive_id: archiveId, city_name: city.city_name, deleted_counts: counts },
    });

    res.json({
      deleted: true,
      archive_id: archiveId,
      city_id: city.city_id,
      city_name: city.city_name,
      deleted_counts: counts,
    });
  } catch (err) {
    next(err);
  }
});

// ==================== CENTRALIZED DATA ARCHIVE HISTORY (SUPER ADMIN ONLY) ====================

router.get('/archives', requireRole('super_admin'), async (req, res, next) => {
  try {
    const where = [];
    const params = [];

    if (req.query.city_id) {
      where.push('city_id = ?');
      params.push(req.query.city_id);
    }
    if (req.query.search) {
      const q = `%${req.query.search.trim().toLowerCase()}%`;
      where.push('(LOWER(city_name) LIKE ? OR LOWER(COALESCE(initiated_by_email, "")) LIKE ? OR LOWER(archive_id) LIKE ?)');
      params.push(q, q, q);
    }
    const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
    const archives = await queryAll(`SELECT * FROM data_archives ${whereSql} ORDER BY created_at DESC`, params);

    const summary = await queryOne(
      `SELECT COUNT(*) AS total_operations,
              COALESCE(SUM(accident_count), 0) AS total_archived_accidents,
              COALESCE(SUM(total_archived_records), 0) AS total_archived_records,
              COUNT(DISTINCT city_id) AS cities_with_archives,
              MAX(created_at) AS latest_archive_date
       FROM data_archives`
    );

    res.json({ summary, archives });
  } catch (err) {
    next(err);
  }
});

router.get('/archives/:archiveId', requireRole('super_admin'), async (req, res, next) => {
  try {
    const archive = await queryOne('SELECT * FROM data_archives WHERE archive_id = ?', [req.params.archiveId]);
    if (!archive) return res.status(404).json({ error: 'Archive entry not found' });

    const items = await queryAll(
      'SELECT source_table, original_record_id, payload_json FROM data_archive_items WHERE archive_id = ?',
      [archive.archive_id]
    );

    const grouped = {
      accident_records: [],
      accident_hotspots: [],
      vehicle_information: [],
      safety_interventions: [],
      dataset_imports: [],
    };
    for (const item of items) {
      if (grouped[item.source_table]) {
        grouped[item.source_table].push(JSON.parse(item.payload_json));
      }
    }

    res.json({ archive, data: grouped });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/v1/admin/cities/:cityId
router.delete('/cities/:cityId', requireRole('super_admin'), async (req, res, next) => {
  try {
    const city = await queryOne('SELECT * FROM cities WHERE city_id = ?', [req.params.cityId]);
    if (!city) return res.status(404).json({ error: 'City not found' });

    const linkedAccidents = (await queryOne('SELECT COUNT(*) AS count FROM accident_records WHERE city_id = ?', [city.city_id])).count;
    const linkedDatasets = (await queryOne('SELECT COUNT(*) AS count FROM dataset_imports WHERE city_id = ?', [city.city_id])).count;
    const linkedHotspots = (await queryOne('SELECT COUNT(*) AS count FROM accident_hotspots WHERE city_id = ?', [city.city_id])).count;
    const linkedRoads = (await queryOne('SELECT COUNT(*) AS count FROM road_segments WHERE city_id = ?', [city.city_id])).count;

    if (linkedAccidents > 0 || linkedDatasets > 0 || linkedHotspots > 0 || linkedRoads > 0) {
      return res.status(409).json({
        error: 'Cannot delete city with linked accident records, datasets, hotspots, or road segments. Deactivate it instead.',
        dependencies: { linkedAccidents, linkedDatasets, linkedHotspots, linkedRoads },
      });
    }

    await executeSql('DELETE FROM cities WHERE city_id = ?', [city.city_id]);
    await logAudit({
      userId: req.user.user_id,
      action: 'DELETE_CITY',
      entityType: 'city',
      entityId: city.city_id,
      cityId: city.city_id,
      details: { city_name: city.city_name },
    });
    res.json({ deleted: true, city_id: city.city_id });
  } catch (err) {
    next(err);
  }
});

// ==================== ACCIDENT RECORDS CRUD ====================

// GET /api/v1/admin/accidents
router.get('/accidents', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const offset = (page - 1) * limit;

    const where = ['ar.is_synthetic = 0'];
    const params = [];

    if (req.user.role_id !== 'super_admin') {
      where.push('ar.city_id IN (SELECT city_id FROM user_city_permissions WHERE user_id = ? AND can_view = 1)');
      params.push(req.user.user_id);
    }
    if (req.query.city_id) {
      where.push('ar.city_id = ?');
      params.push(req.query.city_id);
    }
    if (req.query.severity) {
      where.push('LOWER(ar.accident_severity) = ?');
      params.push(req.query.severity.trim().toLowerCase());
    }
    if (req.query.accident_category) {
      where.push('LOWER(COALESCE(ar.accident_category, "")) = ?');
      params.push(req.query.accident_category.trim().toLowerCase());
    }
    if (req.query.verification_status) {
      where.push('LOWER(COALESCE(ar.verification_status, "pending")) = ?');
      params.push(req.query.verification_status.trim().toLowerCase());
    }
    if (req.query.date_from) {
      where.push('ar.accident_date >= ?');
      params.push(req.query.date_from);
    }
    if (req.query.date_to) {
      where.push('ar.accident_date <= ?');
      params.push(req.query.date_to);
    }
    if (req.query.search) {
      const q = `%${req.query.search.trim().toLowerCase()}%`;
      where.push(
        '(LOWER(COALESCE(ar.location_name, "")) LIKE ? OR LOWER(COALESCE(ar.road_name, "")) LIKE ? OR LOWER(COALESCE(ar.external_accident_id, "")) LIKE ? OR LOWER(COALESCE(ar.record_id, "")) LIKE ?)'
      );
      params.push(q, q, q, q);
    }

    const whereSql = where.join(' AND ');
    const total = (await queryOne(`SELECT COUNT(*) AS count FROM accident_records ar WHERE ${whereSql}`, params)).count;
    const records = await queryAll(
      `SELECT ar.*, c.city_name
       FROM accident_records ar
       JOIN cities c ON ar.city_id = c.city_id
       WHERE ${whereSql}
       ORDER BY ar.created_at DESC, ar.record_id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const summary = await queryOne(
      `SELECT COUNT(*) AS total_records, MAX(accident_date) AS latest_record_date
       FROM accident_records
       WHERE is_synthetic = 0 ${req.query.city_id ? 'AND city_id = ?' : ''}`,
      req.query.city_id ? [req.query.city_id] : []
    );

    res.json({
      records,
      summary,
      pagination: { page, limit, total, total_pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/admin/accidents/:recordId
router.get('/accidents/:recordId', async (req, res, next) => {
  try {
    const record = await queryOne('SELECT * FROM accident_records WHERE record_id = ?', [req.params.recordId]);
    if (!record) return res.status(404).json({ error: 'Accident record not found' });

    if (req.user.role_id !== 'super_admin') {
      const perm = await queryOne(
        'SELECT can_view FROM user_city_permissions WHERE user_id = ? AND city_id = ?',
        [req.user.user_id, record.city_id]
      );
      if (!perm || !perm.can_view) {
        return res.status(403).json({ error: 'You do not have permission for this city' });
      }
    }
    res.json({ record });
  } catch (err) {
    next(err);
  }
});

function validateAccidentPayload(body) {
  const { city_id, accident_date, accident_severity, latitude, longitude, vehicles_involved, fatalities, injuries } = body || {};
  if (!city_id) return 'city_id is required';
  if (!accident_date || !/^\d{4}-\d{2}-\d{2}$/.test(accident_date)) return 'Valid accident_date (YYYY-MM-DD) is required';
  if (!accident_severity) return 'accident_severity is required';
  if (latitude !== null && latitude !== undefined && latitude !== '') {
    const lat = Number(latitude);
    if (Number.isNaN(lat) || lat < -90 || lat > 90) return 'Invalid latitude (-90 to 90)';
  }
  if (longitude !== null && longitude !== undefined && longitude !== '') {
    const lng = Number(longitude);
    if (Number.isNaN(lng) || lng < -180 || lng > 180) return 'Invalid longitude (-180 to 180)';
  }
  for (const [name, val] of [
    ['vehicles_involved', vehicles_involved],
    ['fatalities', fatalities],
    ['injuries', injuries],
  ]) {
    if (val !== null && val !== undefined && val !== '') {
      const n = Number(val);
      if (!Number.isInteger(n) || n < 0) return `${name} must be a non-negative integer`;
    }
  }
  return null;
}

// POST /api/v1/admin/accidents
router.post('/accidents', requireRole('super_admin', 'city_admin'), requireCityAccess('can_edit'), async (req, res, next) => {
  try {
    const errMsg = validateAccidentPayload(req.body);
    if (errMsg) return res.status(400).json({ error: errMsg });

    const city = await queryOne('SELECT city_id FROM cities WHERE city_id = ?', [req.body.city_id]);
    if (!city) return res.status(404).json({ error: 'City not found' });

    const b = req.body;
    const recordId = crypto.randomUUID();
    let hourOfDay = null;
    if (b.accident_time && /^\d{1,2}:\d{2}/.test(b.accident_time)) {
      const h = Number(b.accident_time.split(':')[0]);
      if (h >= 0 && h <= 23) hourOfDay = h;
    }
    const parsedDate = new Date(b.accident_date);
    const dayOfWeek = !Number.isNaN(parsedDate.getTime())
      ? parsedDate.toLocaleDateString('en-US', { weekday: 'long' })
      : null;

    const optInt = (v) => (v !== undefined && v !== null && v !== '' ? Number(v) : null);
    const optBool = (v) => (v === true || v === 1 || v === '1' || v === 'true' ? 1 : v === false || v === 0 || v === '0' || v === 'false' ? 0 : null);

    await executeSql(
      `INSERT INTO accident_records
       (record_id, city_id, external_accident_id, accident_date, accident_time, hour_of_day, day_of_week,
        latitude, longitude, location_name, road_name, junction, police_station, accident_category, accident_severity,
        collision_type, vehicles_involved, fatalities, grievous_injuries, minor_injuries, other_injuries, injuries,
        road_type, road_surface, road_condition, junction_type, weather_condition, lighting_condition, traffic_condition, speed_limit,
        vehicle_type, contributing_factors, pedestrian_involved, hit_and_run,
        description, data_source, source_reference, verification_status, created_by, is_published, is_synthetic)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      [
        recordId,
        b.city_id,
        b.external_accident_id || null,
        b.accident_date,
        b.accident_time || null,
        hourOfDay,
        dayOfWeek,
        optInt(b.latitude),
        optInt(b.longitude),
        b.location_name || null,
        b.road_name || null,
        b.junction || null,
        b.police_station || null,
        b.accident_category || null,
        b.accident_severity,
        b.collision_type || null,
        optInt(b.vehicles_involved),
        optInt(b.fatalities),
        optInt(b.grievous_injuries),
        optInt(b.minor_injuries),
        optInt(b.other_injuries),
        optInt(b.injuries),
        b.road_type || null,
        b.road_surface || null,
        b.road_condition || null,
        b.junction_type || null,
        b.weather_condition || null,
        b.lighting_condition || null,
        b.traffic_condition || null,
        optInt(b.speed_limit),
        b.vehicle_type || null,
        b.contributing_factors || null,
        optBool(b.pedestrian_involved),
        optBool(b.hit_and_run),
        b.description || null,
        b.data_source || b.source_name || null,
        b.source_reference || null,
        b.verification_status || 'pending',
        req.user.user_id,
        b.is_published !== undefined ? (b.is_published ? 1 : 0) : 1,
      ]
    );

    await logAudit({
      userId: req.user.user_id,
      action: 'CREATE_ACCIDENT',
      entityType: 'accident_record',
      entityId: recordId,
      cityId: b.city_id,
      details: { accident_date: b.accident_date, accident_severity: b.accident_severity },
    });

    const record = await queryOne('SELECT * FROM accident_records WHERE record_id = ?', [recordId]);
    res.status(201).json({ record });
  } catch (err) {
    next(err);
  }
});

// PUT /api/v1/admin/accidents/:recordId
router.put('/accidents/:recordId', requireRole('super_admin', 'city_admin'), async (req, res, next) => {
  try {
    const existing = await queryOne('SELECT * FROM accident_records WHERE record_id = ?', [req.params.recordId]);
    if (!existing) return res.status(404).json({ error: 'Accident record not found' });

    if (req.user.role_id !== 'super_admin') {
      const perm = await queryOne(
        'SELECT can_edit FROM user_city_permissions WHERE user_id = ? AND city_id = ?',
        [req.user.user_id, existing.city_id]
      );
      if (!perm || !perm.can_edit) {
        return res.status(403).json({ error: 'You do not have permission to edit records in this city' });
      }
    }

    const merged = { ...existing, ...req.body, city_id: existing.city_id };
    const errMsg = validateAccidentPayload(merged);
    if (errMsg) return res.status(400).json({ error: errMsg });

    await executeSql(
      `UPDATE accident_records
       SET accident_date = ?, accident_time = ?, latitude = ?, longitude = ?, location_name = ?,
           road_name = ?, junction = ?, police_station = ?, accident_severity = ?, collision_type = ?,
           vehicles_involved = ?, fatalities = ?, injuries = ?, description = ?, data_source = ?, is_published = ?
       WHERE record_id = ?`,
      [
        merged.accident_date,
        merged.accident_time || null,
        merged.latitude !== null && merged.latitude !== '' ? Number(merged.latitude) : null,
        merged.longitude !== null && merged.longitude !== '' ? Number(merged.longitude) : null,
        merged.location_name || null,
        merged.road_name || null,
        merged.junction || null,
        merged.police_station || null,
        merged.accident_severity,
        merged.collision_type || null,
        Number(merged.vehicles_involved ?? 1),
        Number(merged.fatalities ?? 0),
        Number(merged.injuries ?? 0),
        merged.description || null,
        merged.data_source || null,
        merged.is_published ? 1 : 0,
        existing.record_id,
      ]
    );

    await logAudit({
      userId: req.user.user_id,
      action: 'UPDATE_ACCIDENT',
      entityType: 'accident_record',
      entityId: existing.record_id,
      cityId: existing.city_id,
    });

    const updated = await queryOne('SELECT * FROM accident_records WHERE record_id = ?', [existing.record_id]);
    res.json({ record: updated });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/v1/admin/accidents/:recordId
router.delete('/accidents/:recordId', requireRole('super_admin', 'city_admin'), async (req, res, next) => {
  try {
    const existing = await queryOne('SELECT * FROM accident_records WHERE record_id = ?', [req.params.recordId]);
    if (!existing) return res.status(404).json({ error: 'Accident record not found' });

    if (req.user.role_id !== 'super_admin') {
      const perm = await queryOne(
        'SELECT can_edit FROM user_city_permissions WHERE user_id = ? AND city_id = ?',
        [req.user.user_id, existing.city_id]
      );
      if (!perm || !perm.can_edit) {
        return res.status(403).json({ error: 'You do not have permission to delete records in this city' });
      }
    }

    await executeSql('DELETE FROM accident_records WHERE record_id = ?', [existing.record_id]);
    await logAudit({
      userId: req.user.user_id,
      action: 'DELETE_ACCIDENT',
      entityType: 'accident_record',
      entityId: existing.record_id,
      cityId: existing.city_id,
      details: { accident_date: existing.accident_date, road_name: existing.road_name },
    });

    res.json({ deleted: true, record_id: existing.record_id });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/admin/datasets
router.get('/datasets', async (req, res, next) => {
  try {
    const cityId = req.query.city_id;
    if (req.user.role_id === 'super_admin') {
      const sql = cityId
        ? 'SELECT d.*, c.city_name FROM dataset_imports d JOIN cities c ON d.city_id = c.city_id WHERE d.city_id = ? ORDER BY d.created_at DESC'
        : 'SELECT d.*, c.city_name FROM dataset_imports d JOIN cities c ON d.city_id = c.city_id ORDER BY d.created_at DESC';
      const datasets = cityId ? await queryAll(sql, [cityId]) : await queryAll(sql);
      return res.json({ datasets });
    }

    const datasets = await queryAll(
      `SELECT d.*, c.city_name FROM dataset_imports d
       JOIN cities c ON d.city_id = c.city_id
       JOIN user_city_permissions p ON d.city_id = p.city_id
       WHERE p.user_id = ? AND p.can_view = 1
       ${cityId ? 'AND d.city_id = ?' : ''}
       ORDER BY d.created_at DESC`,
      cityId ? [req.user.user_id, cityId] : [req.user.user_id]
    );
    res.json({ datasets });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/admin/datasets/upload
router.post(
  '/datasets/upload',
  requireRole('super_admin', 'city_admin'),
  upload.single('file'),
  requireCityAccess('can_edit'),
  async (req, res, next) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'CSV file is required' });
      }
      const { city_id, source_id = null, is_synthetic = 0 } = req.body;
      const city = await queryOne('SELECT city_id FROM cities WHERE city_id = ?', [city_id]);
      if (!city) return res.status(404).json({ error: 'Target city not found' });

      const parsed = parseAndValidateCsv(req.file.buffer);
      const importId = crypto.randomUUID();
      const syntheticFlag = Number(is_synthetic) ? 1 : 0;

      await withTransaction(async (tx) => {
        await tx.execute({
          sql: `INSERT INTO dataset_imports
                (import_id, city_id, source_id, uploaded_by, file_name, file_format, file_size_bytes,
                 total_rows, valid_rows, invalid_rows, duplicate_rows, validation_errors, status, is_published, is_synthetic)
                VALUES (?, ?, ?, ?, ?, 'csv', ?, ?, ?, ?, ?, ?, 'validated', 0, ?)`,
          args: [
            importId,
            city_id,
            source_id || null,
            req.user.user_id,
            req.file.originalname,
            req.file.size,
            parsed.totalRows,
            parsed.validRecords.length,
            parsed.invalidRows,
            parsed.duplicateRows,
            JSON.stringify(parsed.errors.slice(0, 100)),
            syntheticFlag,
          ],
        });

        for (const r of parsed.validRecords) {
          await tx.execute({
            sql: `INSERT INTO accident_records
                  (record_id, city_id, import_id, external_accident_id, accident_date, accident_time, hour_of_day, day_of_week,
                   latitude, longitude, location_name, road_name, area_name, police_station, accident_severity, collision_type,
                   vehicles_involved, fatalities, injuries, road_condition, lighting_condition, weather_condition, is_published, is_synthetic)
                  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
            args: [
              r.record_id,
              city_id,
              importId,
              r.external_accident_id,
              r.accident_date,
              r.accident_time,
              r.hour_of_day,
              r.day_of_week,
              r.latitude,
              r.longitude,
              r.location_name,
              r.road_name,
              r.area_name,
              r.police_station,
              r.accident_severity,
              r.collision_type,
              r.vehicles_involved,
              r.fatalities,
              r.injuries,
              r.road_condition,
              r.lighting_condition,
              r.weather_condition,
              syntheticFlag,
            ],
          });
        }
      });

      await logAudit({
        userId: req.user.user_id,
        action: 'UPLOAD_DATASET',
        entityType: 'dataset_import',
        entityId: importId,
        cityId: city_id,
        details: {
          file_name: req.file.originalname,
          total_rows: parsed.totalRows,
          valid_rows: parsed.validRecords.length,
          invalid_rows: parsed.invalidRows,
        },
      });

      res.status(201).json({
        import_id: importId,
        total_rows: parsed.totalRows,
        valid_rows: parsed.validRecords.length,
        invalid_rows: parsed.invalidRows,
        duplicate_rows: parsed.duplicateRows,
        validation_errors: parsed.errors.slice(0, 50),
        preview: parsed.validRecords.slice(0, 10),
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/admin/datasets/:datasetId/export
router.get('/datasets/:datasetId/export', async (req, res, next) => {
  try {
    const dataset = await queryOne(
      'SELECT d.*, c.city_name FROM dataset_imports d JOIN cities c ON d.city_id = c.city_id WHERE d.import_id = ?',
      [req.params.datasetId]
    );
    if (!dataset) return res.status(404).json({ error: 'Dataset not found' });

    if (req.user.role_id !== 'super_admin') {
      const perm = await queryOne(
        'SELECT can_view FROM user_city_permissions WHERE user_id = ? AND city_id = ?',
        [req.user.user_id, dataset.city_id]
      );
      if (!perm || !perm.can_view) {
        return res.status(403).json({ error: 'You do not have permission to download this dataset' });
      }
    }

    const rows = await queryAll('SELECT * FROM accident_records WHERE import_id = ? ORDER BY accident_date ASC', [dataset.import_id]);
    const cols = (await queryAll('PRAGMA table_info(accident_records)')).map((c) => c.name);
    const esc = (v) => (v === null || v === undefined ? '' : `"${String(v).replace(/"/g, '""')}"`);
    const csv = [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n');

    const safeCity = String(dataset.city_name || 'city').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const filename = `${safeCity}_${dataset.import_id.slice(0, 8)}_current.csv`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/admin/datasets/:datasetId/publish
router.post('/datasets/:datasetId/publish', requireRole('super_admin', 'city_admin'), async (req, res, next) => {
  try {
    const dataset = await queryOne('SELECT * FROM dataset_imports WHERE import_id = ?', [req.params.datasetId]);
    if (!dataset) return res.status(404).json({ error: 'Dataset not found' });

    if (req.user.role_id !== 'super_admin') {
      const perm = await queryOne(
        'SELECT can_publish FROM user_city_permissions WHERE user_id = ? AND city_id = ?',
        [req.user.user_id, dataset.city_id]
      );
      if (!perm || !perm.can_publish) {
        return res.status(403).json({ error: 'You do not have publish permission for this city' });
      }
    }

    const publish = req.body?.publish !== false;
    await withTransaction(async (tx) => {
      await tx.execute({
        sql: `UPDATE dataset_imports
              SET is_published = ?, status = ?, published_at = CASE WHEN ? = 1 THEN datetime('now') ELSE NULL END
              WHERE import_id = ?`,
        args: [publish ? 1 : 0, publish ? 'published' : 'withheld', publish ? 1 : 0, dataset.import_id],
      });
      await tx.execute({
        sql: 'UPDATE accident_records SET is_published = ? WHERE import_id = ?',
        args: [publish ? 1 : 0, dataset.import_id],
      });
    });

    await logAudit({
      userId: req.user.user_id,
      action: publish ? 'PUBLISH_DATASET' : 'WITHHOLD_DATASET',
      entityType: 'dataset_import',
      entityId: dataset.import_id,
      cityId: dataset.city_id,
    });

    res.json({ import_id: dataset.import_id, is_published: publish ? 1 : 0 });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/admin/hotspots/analyze
router.post('/hotspots/analyze', requireRole('super_admin', 'city_admin', 'analyst'), requireCityAccess('can_edit'), async (req, res, next) => {
  try {
    const { city_id, min_accidents = 5 } = req.body || {};
    const records = await queryAll(
      `SELECT * FROM accident_records
       WHERE city_id = ? AND is_published = 1 AND is_synthetic = 0 AND latitude IS NOT NULL AND longitude IS NOT NULL`,
      [city_id]
    );

    const generated = computeSpatialHotspots(records, { minAccidents: Number(min_accidents) || 5 });
    const inserted = [];

    const existingRows = await queryAll(
      'SELECT road_or_junction, description FROM accident_hotspots WHERE city_id = ?',
      [city_id]
    );
    const descByRoad = new Map();
    for (const row of existingRows) {
      if (row.description && row.description.trim()) {
        descByRoad.set(row.road_or_junction, row.description);
      }
    }

    await withTransaction(async (tx) => {
      await tx.execute({ sql: 'DELETE FROM accident_hotspots WHERE city_id = ?', args: [city_id] });

      for (const h of generated) {
        const id = crypto.randomUUID();
        const preservedDesc = descByRoad.get(h.road_or_junction) || null;
        await tx.execute({
          sql: `INSERT INTO accident_hotspots
                (hotspot_id, city_id, hotspot_name, road_or_junction, center_lat, center_lng, radius_meters,
                 total_accidents, fatalities, injuries, risk_classification, description, methodology_version, approval_status, is_published, is_synthetic)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'approved', 1, 0)`,
          args: [
            id,
            city_id,
            h.hotspot_name,
            h.road_or_junction,
            h.center_lat,
            h.center_lng,
            h.radius_meters,
            h.total_accidents,
            h.fatalities,
            h.injuries,
            h.risk_classification,
            preservedDesc,
            h.methodology_version,
          ],
        });
        inserted.push({ hotspot_id: id, ...h, description: preservedDesc, approval_status: 'approved', is_published: 1 });
      }
    });

    await logAudit({
      userId: req.user.user_id,
      action: 'ANALYZE_HOTSPOTS',
      entityType: 'accident_hotspot',
      cityId: city_id,
      details: { generated_count: inserted.length },
    });

    res.json({ generated_count: inserted.length, hotspots: inserted });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/admin/hotspots/:hotspotId/description
router.patch('/hotspots/:hotspotId/description', requireRole('city_admin'), async (req, res, next) => {
  try {
    const hotspot = await queryOne('SELECT * FROM accident_hotspots WHERE hotspot_id = ?', [req.params.hotspotId]);
    if (!hotspot) return res.status(404).json({ error: 'Hotspot not found' });

    const perm = await queryOne(
      'SELECT can_edit FROM user_city_permissions WHERE user_id = ? AND city_id = ?',
      [req.user.user_id, hotspot.city_id]
    );
    if (!perm || !perm.can_edit) {
      return res.status(403).json({ error: 'You can only edit hotspot descriptions for your assigned city' });
    }

    const rawDesc = req.body?.description;
    const description = typeof rawDesc === 'string' ? rawDesc.trim() : '';
    if (description.length > 2000) {
      return res.status(400).json({ error: 'Description must be 2000 characters or fewer' });
    }

    await executeSql(
      "UPDATE accident_hotspots SET description = ?, updated_at = datetime('now') WHERE hotspot_id = ?",
      [description || null, hotspot.hotspot_id]
    );

    await logAudit({
      userId: req.user.user_id,
      action: 'UPDATE_HOTSPOT_DESCRIPTION',
      entityType: 'accident_hotspot',
      entityId: hotspot.hotspot_id,
      cityId: hotspot.city_id,
    });

    const updated = await queryOne('SELECT * FROM accident_hotspots WHERE hotspot_id = ?', [hotspot.hotspot_id]);
    res.json({ hotspot: updated });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/admin/hotspots
router.get('/hotspots', async (req, res, next) => {
  try {
    const cityId = req.query.city_id;
    if (!cityId) return res.status(400).json({ error: 'city_id is required' });
    const hotspots = await queryAll(
      'SELECT * FROM accident_hotspots WHERE city_id = ? ORDER BY total_accidents DESC',
      [cityId]
    );
    res.json({ hotspots });
  } catch (err) {
    next(err);
  }
});

// PUT /api/v1/admin/hotspots/:hotspotId
router.put('/hotspots/:hotspotId', requireRole('super_admin', 'city_admin'), async (req, res, next) => {
  try {
    const existing = await queryOne('SELECT * FROM accident_hotspots WHERE hotspot_id = ?', [req.params.hotspotId]);
    if (!existing) return res.status(404).json({ error: 'Hotspot not found' });

    const { approval_status, is_published, description, risk_classification } = req.body || {};
    await executeSql(
      `UPDATE accident_hotspots
       SET approval_status = ?, is_published = ?, description = ?, risk_classification = ?, updated_at = datetime('now')
       WHERE hotspot_id = ?`,
      [
        approval_status ?? existing.approval_status,
        is_published !== undefined ? (is_published ? 1 : 0) : existing.is_published,
        description ?? existing.description,
        risk_classification ?? existing.risk_classification,
        existing.hotspot_id,
      ]
    );

    const hotspot = await queryOne('SELECT * FROM accident_hotspots WHERE hotspot_id = ?', [existing.hotspot_id]);
    res.json({ hotspot });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/admin/users (Super Admin only)
router.get('/users', requireRole('super_admin'), async (req, res, next) => {
  try {
    const users = await queryAll(
      `SELECT u.user_id, u.full_name, u.email, u.role_id, r.role_name, u.is_active, u.created_at
       FROM users u JOIN roles r ON u.role_id = r.role_id
       ORDER BY u.created_at DESC`
    );
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/admin/users (Super Admin only)
router.post('/users', requireRole('super_admin'), async (req, res, next) => {
  try {
    const { full_name, email, password, role_id = 'analyst', city_permissions = [] } = req.body || {};
    if (!full_name || !email || !password) {
      return res.status(400).json({ error: 'full_name, email, and password are required' });
    }

    const existing = await queryOne('SELECT user_id FROM users WHERE email = ?', [email.trim().toLowerCase()]);
    if (existing) return res.status(409).json({ error: 'Email already registered' });

    const userId = crypto.randomUUID();
    const hash = bcrypt.hashSync(password, 10);

    await executeSql(
      'INSERT INTO users (user_id, full_name, email, password_hash, role_id, is_active) VALUES (?, ?, ?, ?, ?, 1)',
      [userId, full_name.trim(), email.trim().toLowerCase(), hash, role_id]
    );

    for (const p of city_permissions) {
      await executeSql(
        `INSERT OR REPLACE INTO user_city_permissions (permission_id, user_id, city_id, can_view, can_edit, can_publish)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          crypto.randomUUID(),
          userId,
          p.city_id,
          p.can_view ? 1 : 0,
          p.can_edit ? 1 : 0,
          p.can_publish ? 1 : 0,
        ]
      );
    }

    await logAudit({
      userId: req.user.user_id,
      action: 'CREATE_USER',
      entityType: 'user',
      entityId: userId,
      details: { email, role_id },
    });

    res.status(201).json({ user_id: userId, full_name, email, role_id });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/admin/data-sources & POST /api/v1/admin/data-sources
router.get('/data-sources', async (req, res, next) => {
  try {
    const sources = await queryAll('SELECT * FROM data_sources ORDER BY created_at DESC');
    res.json({ data_sources: sources });
  } catch (err) {
    next(err);
  }
});

router.post('/data-sources', requireRole('super_admin', 'city_admin'), async (req, res, next) => {
  try {
    const { city_id = null, source_name, source_type, source_url = '', reporting_period = '', data_license = '' } =
      req.body || {};
    if (!source_name || !source_type) {
      return res.status(400).json({ error: 'source_name and source_type are required' });
    }
    const id = crypto.randomUUID();
    await executeSql(
      `INSERT INTO data_sources (source_id, city_id, source_name, source_type, source_url, reporting_period, data_license)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, city_id, source_name, source_type, source_url, reporting_period, data_license]
    );

    res.status(201).json({ source_id: id, source_name, source_type });
  } catch (err) {
    next(err);
  }
});

export default router;
