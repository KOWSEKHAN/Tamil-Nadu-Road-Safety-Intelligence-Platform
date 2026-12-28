import { apiRequest } from './api';

export async function fetchDistrictDashboard(city, { dateFrom = '', dateTo = '' } = {}) {
  const params = new URLSearchParams();
  if (dateFrom) params.set('date_from', dateFrom);
  if (dateTo) params.set('date_to', dateTo);
  return apiRequest(`/cities/${city.city_id}/dashboard?${params.toString()}`);
}

export async function fetchDistrictHotspots(city, { search = '', risk = '', sort = 'desc' } = {}) {
  const params = new URLSearchParams({ sort });
  if (search.trim()) params.set('search', search.trim());
  if (risk) params.set('risk', risk);
  return apiRequest(`/cities/${city.city_id}/hotspots?${params.toString()}`);
}

export async function fetchDistrictAccidents(city, { page = 1, limit = 20, search = '', severity = '', dateFrom = '', dateTo = '' } = {}) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (search.trim()) params.set('search', search.trim());
  if (severity) params.set('severity', severity);
  if (dateFrom) params.set('date_from', dateFrom);
  if (dateTo) params.set('date_to', dateTo);
  return apiRequest(`/cities/${city.city_id}/accidents?${params.toString()}`);
}
