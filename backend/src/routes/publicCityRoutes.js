import express from 'express';
import { getDb } from '../db/database.js';
import { config } from '../config/env.js';
import { minDistanceToPolylineMeters } from '../services/geospatialService.js';

const router = express.Router();

function resolveCity(db, cityIdOrSlug) {
  return db
    .prepare(
      `SELECT * FROM cities WHERE (city_id = ? OR city_slug = ?) AND status = 'active'`
    )
    .get(cityIdOrSlug, cityIdOrSlug);
}

// GET /api/v1/cities/statewide-analytics
router.get('/statewide-analytics', (req, res) => {
  const db = getDb();
  const registeredCities = db.prepare("SELECT COUNT(*) AS c FROM cities WHERE status = 'active'").get().c;
  const reportingCities = db
    .prepare(
      `SELECT COUNT(DISTINCT city_id) AS c
       FROM accident_records
       WHERE is_published = 1 AND is_synthetic = 0`
    )
    .get().c;

  const kpis = db
    .prepare(
      `SELECT COUNT(*) AS total_accidents,
              COALESCE(SUM(fatalities), 0) AS total_fatalities,
              COALESCE(SUM(injuries), 0) AS total_injuries
       FROM accident_records
       WHERE is_published = 1 AND is_synthetic = 0`
    )
    .get();

  const totalHotspots = db
    .prepare(
      `SELECT COUNT(*) AS c
       FROM accident_hotspots
       WHERE is_published = 1 AND is_synthetic = 0`
    )
    .get().c;

  const byMonth = db
    .prepare(
      `SELECT substr(accident_date, 1, 7) AS month, COUNT(*) AS count,
              COALESCE(SUM(fatalities), 0) AS fatalities
       FROM accident_records
       WHERE is_published = 1 AND is_synthetic = 0
       GROUP BY month ORDER BY month ASC`
    )
    .all();

  const byDistrict = db
    .prepare(
      `SELECT c.city_name AS district, COUNT(ar.record_id) AS count
       FROM accident_records ar
       JOIN cities c ON ar.city_id = c.city_id
       WHERE ar.is_published = 1 AND ar.is_synthetic = 0
       GROUP BY ar.city_id ORDER BY count DESC`
    )
    .all();

  const bySeverity = db
    .prepare(
      `SELECT accident_severity AS name, COUNT(*) AS value
       FROM accident_records
       WHERE is_published = 1 AND is_synthetic = 0
       GROUP BY accident_severity ORDER BY value DESC`
    )
    .all();

  const byHour = db
    .prepare(
      `SELECT hour_of_day AS hour, COUNT(*) AS count
       FROM accident_records
       WHERE is_published = 1 AND is_synthetic = 0 AND hour_of_day IS NOT NULL
       GROUP BY hour_of_day ORDER BY hour_of_day ASC`
    )
    .all();

  const hotspotsByDistrict = db
    .prepare(
      `SELECT c.city_name AS district, COUNT(h.hotspot_id) AS count
       FROM accident_hotspots h
       JOIN cities c ON h.city_id = c.city_id
       WHERE h.is_published = 1 AND h.is_synthetic = 0
       GROUP BY h.city_id ORDER BY count DESC`
    )
    .all();

  res.json({
    kpis: {
      registered_cities: registeredCities,
      reporting_cities: reportingCities,
      total_accidents: kpis.total_accidents,
      total_fatalities: kpis.total_fatalities,
      total_injuries: kpis.total_injuries,
      total_hotspots: totalHotspots,
    },
    charts: {
      by_month: byMonth,
      by_district: byDistrict,
      by_severity: bySeverity,
      by_hour: byHour,
      hotspots_by_district: hotspotsByDistrict,
    },
  });
});

// GET /api/v1/cities
router.get('/', (req, res) => {
  const db = getDb();
  const search = (req.query.search || '').trim();
  let sql = `
    SELECT c.city_id, c.city_name, c.city_slug, c.state, c.country, c.description,
           c.center_lat, c.center_lng, c.default_zoom, c.reporting_period, c.status,
           (SELECT COUNT(*) FROM accident_records ar WHERE ar.city_id = c.city_id AND ar.is_published = 1 AND ar.is_synthetic = 0) AS published_accidents,
           (SELECT COUNT(*) FROM accident_hotspots ah WHERE ah.city_id = c.city_id AND ah.is_published = 1 AND ah.is_synthetic = 0) AS published_hotspots
    FROM cities c
    WHERE c.status = 'active'
  `;
  const params = [];
  if (search) {
    sql += ` AND (LOWER(c.city_name) LIKE ? OR LOWER(c.state) LIKE ?)`;
    params.push(`%${search.toLowerCase()}%`, `%${search.toLowerCase()}%`);
  }
  sql += ` ORDER BY c.city_name ASC`;

  const cities = db.prepare(sql).all(...params);
  res.json({ cities });
});

// GET /api/v1/cities/:cityId
router.get('/:cityId', (req, res) => {
  const db = getDb();
  const city = resolveCity(db, req.params.cityId);
  if (!city) {
    return res.status(404).json({ error: 'City not found or inactive' });
  }

  const stats = db
    .prepare(
      `SELECT COUNT(*) AS total_accidents,
              COALESCE(SUM(fatalities), 0) AS total_fatalities,
              COALESCE(SUM(injuries), 0) AS total_injuries
       FROM accident_records
       WHERE city_id = ? AND is_published = 1 AND is_synthetic = 0`
    )
    .get(city.city_id);

  const hotspotCount = db
    .prepare(
      `SELECT COUNT(*) AS total_hotspots
       FROM accident_hotspots
       WHERE city_id = ? AND is_published = 1 AND is_synthetic = 0`
    )
    .get(city.city_id);

  res.json({
    city: {
      ...city,
      stats: {
        ...stats,
        total_hotspots: hotspotCount.total_hotspots,
      },
    },
  });
});

// GET /api/v1/cities/:cityId/accidents
router.get('/:cityId/accidents', (req, res) => {
  const db = getDb();
  const city = resolveCity(db, req.params.cityId);
  if (!city) return res.status(404).json({ error: 'City not found' });

  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 25));
  const offset = (page - 1) * limit;

  const where = ['city_id = ?', 'is_published = 1', 'is_synthetic = 0'];
  const params = [city.city_id];

  if (req.query.search) {
    const q = `%${req.query.search.trim().toLowerCase()}%`;
    where.push(
      '(LOWER(COALESCE(location_name, "")) LIKE ? OR LOWER(COALESCE(road_name, "")) LIKE ? OR LOWER(COALESCE(area_name, "")) LIKE ? OR LOWER(COALESCE(external_accident_id, "")) LIKE ?)'
    );
    params.push(q, q, q, q);
  }
  if (req.query.severity) {
    where.push('LOWER(accident_severity) = ?');
    params.push(req.query.severity.trim().toLowerCase());
  }
  if (req.query.collision_type) {
    where.push('LOWER(collision_type) = ?');
    params.push(req.query.collision_type.trim().toLowerCase());
  }
  if (req.query.road_name) {
    where.push('LOWER(road_name) LIKE ?');
    params.push(`%${req.query.road_name.trim().toLowerCase()}%`);
  }
  if (req.query.area_name) {
    where.push('LOWER(area_name) LIKE ?');
    params.push(`%${req.query.area_name.trim().toLowerCase()}%`);
  }
  if (req.query.police_station) {
    where.push('LOWER(police_station) LIKE ?');
    params.push(`%${req.query.police_station.trim().toLowerCase()}%`);
  }
  if (req.query.date_from) {
    where.push('accident_date >= ?');
    params.push(req.query.date_from);
  }
  if (req.query.date_to) {
    where.push('accident_date <= ?');
    params.push(req.query.date_to);
  }
  if (req.query.year) {
    where.push("substr(accident_date, 1, 4) = ?");
    params.push(String(req.query.year));
  }
  if (req.query.month) {
    where.push("substr(accident_date, 6, 2) = ?");
    params.push(String(req.query.month).padStart(2, '0'));
  }

  const allowedSort = new Set([
    'accident_date',
    'accident_severity',
    'fatalities',
    'injuries',
    'road_name',
    'area_name',
  ]);
  const sortBy = allowedSort.has(req.query.sort_by) ? req.query.sort_by : 'accident_date';
  const sortDir = req.query.sort_dir === 'asc' ? 'ASC' : 'DESC';

  const whereSql = where.join(' AND ');
  const totalRow = db.prepare(`SELECT COUNT(*) AS total FROM accident_records WHERE ${whereSql}`).get(...params);

  const records = db
    .prepare(
      `SELECT record_id, external_accident_id, accident_date, accident_time, hour_of_day, day_of_week,
              latitude, longitude, location_name, road_name, area_name, police_station,
              accident_severity, collision_type, vehicles_involved, fatalities, injuries,
              road_condition, lighting_condition, weather_condition
       FROM accident_records
       WHERE ${whereSql}
       ORDER BY ${sortBy} ${sortDir}
       LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset);

  res.json({
    records,
    pagination: {
      page,
      limit,
      total: totalRow.total,
      total_pages: Math.ceil(totalRow.total / limit),
    },
  });
});

// GET /api/v1/cities/:cityId/dashboard
router.get('/:cityId/dashboard', (req, res) => {
  const db = getDb();
  const city = resolveCity(db, req.params.cityId);
  if (!city) return res.status(404).json({ error: 'City not found' });

  const where = ['city_id = ?', 'is_published = 1', 'is_synthetic = 0'];
  const params = [city.city_id];

  if (req.query.date_from) {
    where.push('accident_date >= ?');
    params.push(req.query.date_from);
  }
  if (req.query.date_to) {
    where.push('accident_date <= ?');
    params.push(req.query.date_to);
  }
  const whereSql = where.join(' AND ');

  const kpis = db
    .prepare(
      `SELECT COUNT(*) AS total_accidents,
              COALESCE(SUM(fatalities), 0) AS total_fatalities,
              COALESCE(SUM(injuries), 0) AS total_injuries
       FROM accident_records WHERE ${whereSql}`
    )
    .get(...params);

  const hotspotsCount = db
    .prepare(
      `SELECT COUNT(*) AS total_hotspots
       FROM accident_hotspots
       WHERE city_id = ? AND is_published = 1 AND is_synthetic = 0`
    )
    .get(city.city_id);

  const byMonth = db
    .prepare(
      `SELECT substr(accident_date, 1, 7) AS month, COUNT(*) AS count,
              COALESCE(SUM(fatalities), 0) AS fatalities
       FROM accident_records
       WHERE ${whereSql}
       GROUP BY month
       ORDER BY month ASC`
    )
    .all(...params);

  const bySeverity = db
    .prepare(
      `SELECT accident_severity AS label, COUNT(*) AS count
       FROM accident_records WHERE ${whereSql}
       GROUP BY accident_severity ORDER BY count DESC`
    )
    .all(...params);

  const byCollision = db
    .prepare(
      `SELECT COALESCE(collision_type, 'Unspecified') AS label, COUNT(*) AS count
       FROM accident_records WHERE ${whereSql}
       GROUP BY label ORDER BY count DESC LIMIT 10`
    )
    .all(...params);

  const byHour = db
    .prepare(
      `SELECT hour_of_day AS hour, COUNT(*) AS count
       FROM accident_records WHERE ${whereSql} AND hour_of_day IS NOT NULL
       GROUP BY hour_of_day ORDER BY hour_of_day ASC`
    )
    .all(...params);

  const byDayOfWeek = db
    .prepare(
      `SELECT day_of_week AS day, COUNT(*) AS count
       FROM accident_records WHERE ${whereSql} AND day_of_week IS NOT NULL
       GROUP BY day_of_week`
    )
    .all(...params);

  const topAreas = db
    .prepare(
      `SELECT COALESCE(area_name, road_name, 'Unspecified') AS area, COUNT(*) AS count
       FROM accident_records WHERE ${whereSql}
       GROUP BY area ORDER BY count DESC LIMIT 10`
    )
    .all(...params);

  res.json({
    city: {
      city_id: city.city_id,
      city_name: city.city_name,
      reporting_period: city.reporting_period,
    },
    kpis: {
      ...kpis,
      identified_hotspots: hotspotsCount.total_hotspots,
    },
    charts: {
      by_month: byMonth,
      by_severity: bySeverity,
      by_collision_type: byCollision,
      by_hour: byHour,
      by_day_of_week: byDayOfWeek,
      top_areas: topAreas,
    },
  });
});

// GET /api/v1/cities/:cityId/hotspots
router.get('/:cityId/hotspots', (req, res) => {
  const db = getDb();
  const city = resolveCity(db, req.params.cityId);
  if (!city) return res.status(404).json({ error: 'City not found' });

  const where = ['city_id = ?', 'is_published = 1', 'is_synthetic = 0'];
  const params = [city.city_id];

  if (req.query.risk) {
    where.push('risk_classification = ?');
    params.push(req.query.risk.toLowerCase());
  }
  if (req.query.search) {
    const q = `%${req.query.search.trim().toLowerCase()}%`;
    where.push('(LOWER(hotspot_name) LIKE ? OR LOWER(road_or_junction) LIKE ?)');
    params.push(q, q);
  }

  const sortDir = req.query.sort === 'asc' ? 'ASC' : 'DESC';
  const hotspots = db
    .prepare(
      `SELECT * FROM accident_hotspots
       WHERE ${where.join(' AND ')}
       ORDER BY total_accidents ${sortDir}`
    )
    .all(...params);

  res.json({ hotspots });
});

// GET /api/v1/cities/:cityId/hotspots/:hotspotId
router.get('/:cityId/hotspots/:hotspotId', (req, res) => {
  const db = getDb();
  const city = resolveCity(db, req.params.cityId);
  if (!city) return res.status(404).json({ error: 'City not found' });

  const hotspot = db
    .prepare(
      `SELECT * FROM accident_hotspots
       WHERE hotspot_id = ? AND city_id = ? AND is_published = 1 AND is_synthetic = 0`
    )
    .get(req.params.hotspotId, city.city_id);

  if (!hotspot) return res.status(404).json({ error: 'Hotspot not found' });
  res.json({ hotspot });
});

// GET /api/v1/cities/:cityId/route-risk
router.get('/:cityId/route-risk', async (req, res) => {
  const db = getDb();
  const city = resolveCity(db, req.params.cityId);
  if (!city) return res.status(404).json({ error: 'City not found' });

  const { origin_lat, origin_lng, dest_lat, dest_lng } = req.query;
  const corridorMeters = Math.min(2000, Math.max(50, Number(req.query.corridor_meters) || 300));

  if (!origin_lat || !origin_lng || !dest_lat || !dest_lng) {
    return res.status(400).json({
      error: 'origin_lat, origin_lng, dest_lat, and dest_lng are required',
    });
  }

  const oLat = Number(origin_lat);
  const oLng = Number(origin_lng);
  const dLat = Number(dest_lat);
  const dLng = Number(dest_lng);

  let routeCoordinates = [
    [oLat, oLng],
    [dLat, dLng],
  ];
  let routingSource = 'direct-fallback';
  let distanceMeters = null;
  let durationSeconds = null;

  try {
    const osrmUrl = `${config.routingApiUrl}/route/v1/driving/${oLng},${oLat};${dLng},${dLat}?overview=full&geometries=geojson`;
    const response = await fetch(osrmUrl, { signal: AbortSignal.timeout(6000) });
    if (response.ok) {
      const data = await response.json();
      if (data.routes && data.routes.length > 0) {
        const route = data.routes[0];
        routeCoordinates = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
        distanceMeters = route.distance;
        durationSeconds = route.duration;
        routingSource = config.routingProvider;
      }
    }
  } catch {
    // Fallback to direct line if external routing provider is unreachable
  }

  const hotspots = db
    .prepare(
      `SELECT * FROM accident_hotspots
       WHERE city_id = ? AND is_published = 1 AND is_synthetic = 0`
    )
    .all(city.city_id);

  const nearbyHotspots = hotspots
    .map((h) => {
      const dist = minDistanceToPolylineMeters(h.center_lat, h.center_lng, routeCoordinates);
      return {
        ...h,
        distance_from_route_meters: Math.round(dist),
        corridor_status: dist <= 50 ? 'on_route' : 'near_route',
      };
    })
    .filter((h) => h.distance_from_route_meters <= corridorMeters)
    .sort((a, b) => a.distance_from_route_meters - b.distance_from_route_meters);

  res.json({
    routing_provider: routingSource,
    corridor_meters: corridorMeters,
    route: {
      coordinates: routeCoordinates,
      distance_meters: distanceMeters,
      duration_seconds: durationSeconds,
    },
    hotspots: nearbyHotspots,
    disclaimer:
      'Historical accident concentrations along this corridor do not predict or guarantee future accidents.',
  });
});

export default router;
