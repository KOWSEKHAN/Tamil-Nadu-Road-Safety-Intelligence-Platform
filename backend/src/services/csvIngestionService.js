import { parse } from 'csv-parse/sync';
import crypto from 'crypto';

const DEFAULT_MAPPING = {
  external_accident_id: ['accident_id', 'id', 'record_id'],
  accident_date: ['accident_date', 'date', 'incident_date'],
  accident_time: ['accident_time', 'time', 'incident_time'],
  latitude: ['latitude', 'lat'],
  longitude: ['longitude', 'lng', 'lon', 'long'],
  location_name: ['location_name', 'location', 'place'],
  road_name: ['road_name', 'road', 'street'],
  area_name: ['area_name', 'area', 'locality', 'zone'],
  police_station: ['police_station', 'station'],
  accident_severity: ['accident_severity', 'severity'],
  collision_type: ['collision_type', 'accident_type', 'type'],
  vehicles_involved: ['vehicles_involved', 'vehicles', 'num_vehicles'],
  fatalities: ['fatalities', 'deaths', 'killed'],
  injuries: ['injuries', 'injured'],
  road_condition: ['road_condition'],
  lighting_condition: ['lighting_condition', 'lighting'],
  weather_condition: ['weather_condition', 'weather'],
};

function pickField(row, candidates) {
  for (const key of candidates) {
    if (row[key] !== undefined && row[key] !== '') return String(row[key]).trim();
    const lower = Object.keys(row).find((k) => k.toLowerCase().trim() === key.toLowerCase());
    if (lower && row[lower] !== undefined && row[lower] !== '') return String(row[lower]).trim();
  }
  return null;
}

export function parseAndValidateCsv(csvBuffer, customMapping = null) {
  const text = csvBuffer.toString('utf-8');
  const rows = parse(text, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  });

  const mapping = customMapping ? { ...DEFAULT_MAPPING, ...customMapping } : DEFAULT_MAPPING;
  const validRecords = [];
  const errors = [];
  const seenKeys = new Set();
  let duplicateRows = 0;

  rows.forEach((row, index) => {
    const rowNum = index + 2; // 1-indexed + header
    const accidentDate = pickField(row, mapping.accident_date);
    const severity = pickField(row, mapping.accident_severity);

    if (!accidentDate) {
      errors.push({ row: rowNum, field: 'accident_date', message: 'Missing accident_date' });
      return;
    }
    if (!severity) {
      errors.push({ row: rowNum, field: 'accident_severity', message: 'Missing accident_severity' });
      return;
    }

    const latRaw = pickField(row, mapping.latitude);
    const lngRaw = pickField(row, mapping.longitude);
    let latitude = null;
    let longitude = null;

    if (latRaw !== null || lngRaw !== null) {
      const parsedLat = Number(latRaw);
      const parsedLng = Number(lngRaw);
      if (
        Number.isNaN(parsedLat) ||
        Number.isNaN(parsedLng) ||
        parsedLat < -90 ||
        parsedLat > 90 ||
        parsedLng < -180 ||
        parsedLng > 180
      ) {
        errors.push({ row: rowNum, field: 'coordinates', message: 'Invalid latitude/longitude values' });
        return;
      }
      latitude = parsedLat;
      longitude = parsedLng;
    }

    const extId = pickField(row, mapping.external_accident_id);
    const accidentTime = pickField(row, mapping.accident_time);
    const dedupeKey = extId
      ? `id:${extId}`
      : `${accidentDate}|${accidentTime || ''}|${latitude || ''}|${longitude || ''}`;

    if (seenKeys.has(dedupeKey)) {
      duplicateRows += 1;
      errors.push({ row: rowNum, field: 'duplicate', message: 'Duplicate record in dataset' });
      return;
    }
    seenKeys.add(dedupeKey);

    let hourOfDay = null;
    if (accidentTime && /^\d{1,2}:\d{2}/.test(accidentTime)) {
      hourOfDay = Number(accidentTime.split(':')[0]);
      if (hourOfDay < 0 || hourOfDay > 23) hourOfDay = null;
    }

    let dayOfWeek = null;
    const parsedDate = new Date(accidentDate);
    if (!Number.isNaN(parsedDate.getTime())) {
      dayOfWeek = parsedDate.toLocaleDateString('en-US', { weekday: 'long' });
    }

    validRecords.push({
      record_id: crypto.randomUUID(),
      external_accident_id: extId,
      accident_date: accidentDate,
      accident_time: accidentTime,
      hour_of_day: hourOfDay,
      day_of_week: dayOfWeek,
      latitude,
      longitude,
      location_name: pickField(row, mapping.location_name),
      road_name: pickField(row, mapping.road_name),
      area_name: pickField(row, mapping.area_name),
      police_station: pickField(row, mapping.police_station),
      accident_severity: severity,
      collision_type: pickField(row, mapping.collision_type),
      vehicles_involved: Number(pickField(row, mapping.vehicles_involved) || 1),
      fatalities: Number(pickField(row, mapping.fatalities) || 0),
      injuries: Number(pickField(row, mapping.injuries) || 0),
      road_condition: pickField(row, mapping.road_condition),
      lighting_condition: pickField(row, mapping.lighting_condition),
      weather_condition: pickField(row, mapping.weather_condition),
    });
  });

  return {
    totalRows: rows.length,
    validRecords,
    invalidRows: errors.length,
    duplicateRows,
    errors,
  };
}
