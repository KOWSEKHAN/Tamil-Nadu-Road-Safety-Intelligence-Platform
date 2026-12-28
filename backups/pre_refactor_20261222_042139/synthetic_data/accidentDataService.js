import { apiRequest } from './api';

// Deterministic pseudo-random helper seeded by district slug + index
function seededOffset(slug, index, scale) {
  let hash = 0;
  const str = `${slug}-${index}`;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) % 100000;
  }
  return ((hash / 100000) - 0.5) * 2 * scale;
}

function buildDemoHotspots(city) {
  const count = Math.min(12, Math.max(3, city.districtMeta?.highRiskLocations || 5));
  const baseLat = city.center_lat ?? 11.0168;
  const baseLng = city.center_lng ?? 76.9558;
  const riskLevels = ['critical', 'high', 'moderate', 'low'];

  return Array.from({ length: count }, (_, idx) => {
    const lat = Number((baseLat + seededOffset(city.city_slug, idx * 3 + 1, 0.035)).toFixed(6));
    const lng = Number((baseLng + seededOffset(city.city_slug, idx * 3 + 2, 0.035)).toFixed(6));
    const totalAcc = Math.max(4, Math.round((city.stats?.total_accidents || 300) / (count * 4) + (count - idx) * 3));
    const fatalities = Math.max(0, Math.round(totalAcc * 0.12));
    const injuries = Math.max(1, Math.round(totalAcc * 0.75));
    const risk = riskLevels[Math.min(idx, riskLevels.length - 1)];

    return {
      hotspot_id: `demo-hs-${city.city_slug}-${idx + 1}`,
      city_id: city.city_id,
      hotspot_name: `${city.city_name} Junction ${idx + 1} (Demo)`,
      road_or_junction: `${city.city_name} Arterial Corridor ${idx + 1}`,
      center_lat: lat,
      center_lng: lng,
      radius_meters: 250,
      total_accidents: totalAcc,
      fatalities,
      injuries,
      risk_classification: risk,
      description: 'DEMO DATA — SYNTHETIC GEOGRAPHICAL REPRESENTATION',
      is_synthetic: 1,
    };
  });
}

function buildDemoAccidents(city) {
  const baseLat = city.center_lat ?? 11.0168;
  const baseLng = city.center_lng ?? 76.9558;
  const severities = ['Fatal', 'Grievous Injury', 'Minor Injury'];
  const collisions = ['Head-on', 'Rear-end', 'Side-impact', 'Pedestrian'];

  return Array.from({ length: 24 }, (_, idx) => {
    const lat = Number((baseLat + seededOffset(city.city_slug, idx * 5 + 10, 0.04)).toFixed(6));
    const lng = Number((baseLng + seededOffset(city.city_slug, idx * 5 + 11, 0.04)).toFixed(6));
    const sev = severities[idx % severities.length];
    return {
      record_id: `demo-rec-${city.city_slug}-${idx + 1}`,
      external_accident_id: `DEMO-${city.city_slug.slice(0, 3).toUpperCase()}-${100 + idx}`,
      accident_date: `2024-${String((idx % 12) + 1).padStart(2, '0')}-${String((idx % 28) + 1).padStart(2, '0')}`,
      accident_time: `${String((idx * 3) % 24).padStart(2, '0')}:30`,
      latitude: lat,
      longitude: lng,
      location_name: `${city.city_name} Sector ${(idx % 6) + 1} (Demo)`,
      road_name: `${city.city_name} Main Road ${(idx % 5) + 1}`,
      area_name: `${city.city_name} Zone ${(idx % 4) + 1}`,
      accident_severity: sev,
      collision_type: collisions[idx % collisions.length],
      vehicles_involved: (idx % 3) + 1,
      fatalities: sev === 'Fatal' ? 1 : 0,
      injuries: sev === 'Fatal' ? 1 : (idx % 3) + 1,
      is_synthetic: 1,
    };
  });
}

export async function fetchDistrictDashboard(city, { dateFrom = '', dateTo = '' } = {}) {
  if (!city.isDemoFallback) {
    const params = new URLSearchParams();
    if (dateFrom) params.set('date_from', dateFrom);
    if (dateTo) params.set('date_to', dateTo);
    return apiRequest(`/cities/${city.city_id}/dashboard?${params.toString()}`);
  }

  const meta = city.districtMeta;
  return {
    isDemo: true,
    city: {
      city_id: city.city_id,
      city_name: city.city_name,
      reporting_period: city.reporting_period,
    },
    kpis: {
      total_accidents: meta?.totalAccidents ?? 0,
      total_fatalities: meta?.fatalAccidents ?? 0,
      total_injuries: (meta?.grievousInjuries ?? 0) + (meta?.minorInjuries ?? 0),
      identified_hotspots: meta?.highRiskLocations ?? 0,
    },
    charts: {
      by_month: [],
      by_severity: [
        { label: 'Fatal', count: meta?.fatalAccidents ?? 0 },
        { label: 'Grievous Injury', count: meta?.grievousInjuries ?? 0 },
        { label: 'Minor Injury', count: meta?.minorInjuries ?? 0 },
        { label: 'Other', count: meta?.otherInjuries ?? 0 },
      ],
      by_hour: [],
      top_areas: buildDemoHotspots(city).slice(0, 6).map((h) => ({
        area: h.road_or_junction,
        count: h.total_accidents,
      })),
    },
  };
}

export async function fetchDistrictHotspots(city, { search = '', risk = '', sort = 'desc' } = {}) {
  if (!city.isDemoFallback) {
    const params = new URLSearchParams({ sort });
    if (search.trim()) params.set('search', search.trim());
    if (risk) params.set('risk', risk);
    return apiRequest(`/cities/${city.city_id}/hotspots?${params.toString()}`);
  }

  let list = buildDemoHotspots(city);
  if (search.trim()) {
    const q = search.trim().toLowerCase();
    list = list.filter((h) => h.hotspot_name.toLowerCase().includes(q) || h.road_or_junction.toLowerCase().includes(q));
  }
  if (risk) {
    list = list.filter((h) => h.risk_classification === risk);
  }
  list.sort((a, b) => (sort === 'asc' ? a.total_accidents - b.total_accidents : b.total_accidents - a.total_accidents));
  return { hotspots: list, isDemo: true };
}

export async function fetchDistrictAccidents(city, { page = 1, limit = 20, search = '', severity = '', dateFrom = '', dateTo = '' } = {}) {
  if (!city.isDemoFallback) {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (search.trim()) params.set('search', search.trim());
    if (severity) params.set('severity', severity);
    if (dateFrom) params.set('date_from', dateFrom);
    if (dateTo) params.set('date_to', dateTo);
    return apiRequest(`/cities/${city.city_id}/accidents?${params.toString()}`);
  }

  let all = buildDemoAccidents(city);
  if (search.trim()) {
    const q = search.trim().toLowerCase();
    all = all.filter((r) => r.road_name.toLowerCase().includes(q) || r.location_name.toLowerCase().includes(q));
  }
  if (severity) {
    all = all.filter((r) => r.accident_severity === severity);
  }
  if (dateFrom) all = all.filter((r) => r.accident_date >= dateFrom);
  if (dateTo) all = all.filter((r) => r.accident_date <= dateTo);

  const total = all.length;
  const start = (page - 1) * limit;
  return {
    records: all.slice(start, start + limit),
    pagination: { page, limit, total, total_pages: Math.max(1, Math.ceil(total / limit)) },
    isDemo: true,
  };
}
