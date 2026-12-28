import { apiRequest } from './api';

export function normalizeDistrictSlug(slug) {
  return String(slug || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Authoritative district resolution from the backend registry.
 * Invalid slugs return an error; valid districts with 0 accident records
 * still resolve cleanly with empty stats.
 */
export async function resolveDistrict(rawSlug) {
  const slug = normalizeDistrictSlug(rawSlug);
  const res = await apiRequest(`/cities/${slug}`);
  if (!res?.city) {
    throw new Error(`District "${rawSlug}" not found`);
  }
  return res.city;
}
