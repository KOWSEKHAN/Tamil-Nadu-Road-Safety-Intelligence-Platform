const EARTH_RADIUS_METERS = 6371000;

export function haversineDistanceMeters(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_METERS * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function minDistanceToPolylineMeters(lat, lng, polylineCoords) {
  if (!Array.isArray(polylineCoords) || polylineCoords.length === 0) return Infinity;
  let min = Infinity;
  for (const [pLat, pLng] of polylineCoords) {
    const d = haversineDistanceMeters(lat, lng, pLat, pLng);
    if (d < min) min = d;
  }
  return min;
}

/**
 * Moving-Radius Spatial Accident Hotspot Identification (moving-radius-v1)
 * - Baseline radius: 1,000m (metric Haversine distance)
 * - Minimum qualifying threshold: 6 unique accident records (including centre)
 * - Connected qualifying buffers are consolidated into single hotspot regions
 *   using connected-component grouping, and unique accident counts are recalculated
 *   without double counting.
 */
export function computeMovingRadiusHotspots(
  records,
  { radiusMeters = 1000, minAccidents = 5 } = {}
) {
  // 1. Validate & deduplicate by record_id / external_accident_id
  const seen = new Set();
  const valid = [];
  for (const r of records) {
    const id = r.record_id || r.external_accident_id;
    if (!id || seen.has(id)) continue;
    const lat = Number(r.latitude);
    const lng = Number(r.longitude);
    if (Number.isNaN(lat) || Number.isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      continue;
    }
    seen.add(id);
    valid.push({ ...r, _id: id, _lat: lat, _lng: lng });
  }

  if (valid.length < minAccidents) return [];

  // 2. Evaluate every valid point as a candidate centre
  const qualifying = [];
  for (let i = 0; i < valid.length; i += 1) {
    const center = valid[i];
    const members = [];
    for (let j = 0; j < valid.length; j += 1) {
      const dist = haversineDistanceMeters(center._lat, center._lng, valid[j]._lat, valid[j]._lng);
      if (dist <= radiusMeters) {
        members.push(valid[j]);
      }
    }
    if (members.length >= minAccidents) {
      qualifying.push({ center, members });
    }
  }

  if (qualifying.length === 0) return [];

  // 3. Consolidate overlapping/connected qualifying buffers (distance between centres <= 2 * radiusMeters)
  const visited = new Array(qualifying.length).fill(false);
  const clusters = [];

  for (let i = 0; i < qualifying.length; i += 1) {
    if (visited[i]) continue;
    const queue = [i];
    visited[i] = true;
    const group = [];
    while (queue.length > 0) {
      const curr = queue.shift();
      group.push(qualifying[curr]);
      for (let j = 0; j < qualifying.length; j += 1) {
        if (visited[j]) continue;
        const d = haversineDistanceMeters(
          qualifying[curr].center._lat,
          qualifying[curr].center._lng,
          qualifying[j].center._lat,
          qualifying[j].center._lng
        );
        if (d <= radiusMeters * 2) {
          visited[j] = true;
          queue.push(j);
        }
      }
    }
    clusters.push(group);
  }

  // 4. Recalculate unique accident counts per consolidated hotspot region
  const hotspots = clusters.map((group, idx) => {
    const uniqueMembers = new Map();
    for (const q of group) {
      for (const m of q.members) {
        uniqueMembers.set(m._id, m);
      }
    }
    const membersArr = Array.from(uniqueMembers.values());
    const count = membersArr.length;
    const latSum = membersArr.reduce((s, m) => s + m._lat, 0);
    const lngSum = membersArr.reduce((s, m) => s + m._lng, 0);
    const fatalities = membersArr.reduce((s, m) => s + Number(m.fatalities || 0), 0);
    const injuries = membersArr.reduce((s, m) => s + Number(m.injuries || 0), 0);

    const roads = new Map();
    for (const m of membersArr) {
      const rName = m.road_name || m.location_name || 'Unspecified Road';
      roads.set(rName, (roads.get(rName) || 0) + 1);
    }
    let topRoad = 'Unspecified Road';
    let topCount = 0;
    for (const [r, c] of roads.entries()) {
      if (c > topCount) {
        topRoad = r;
        topCount = c;
      }
    }

    return {
      hotspot_name: `${topRoad} Concentration Zone ${idx + 1}`,
      road_or_junction: topRoad,
      center_lat: Number((latSum / count).toFixed(6)),
      center_lng: Number((lngSum / count).toFixed(6)),
      radius_meters: radiusMeters,
      total_accidents: count,
      fatalities,
      injuries,
      risk_classification: count >= 12 ? 'high' : 'moderate',
      methodology_version: 'moving-radius-v1',
      contributing_accident_ids: membersArr.map((m) => m._id),
    };
  });

  return hotspots.sort((a, b) => b.total_accidents - a.total_accidents);
}

// Backward-compatible export used by existing adminRoutes
export function computeSpatialHotspots(records, { minAccidents = 5, radiusMeters = 1000 } = {}) {
  return computeMovingRadiusHotspots(records, { radiusMeters, minAccidents });
}
