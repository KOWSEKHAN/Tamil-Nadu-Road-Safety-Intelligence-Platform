import { useState, useEffect } from 'react';
import { Search, RotateCcw } from 'lucide-react';
import { useCity } from '../contexts/CityContext';
import { fetchDistrictAccidents } from '../services/accidentDataService';
import { LoadingState, EmptyState, ErrorState } from '../components/common/StateViews';

export function DataViewPage() {
  const { city } = useCity();
  const [records, setRecords] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, total_pages: 1 });
  const [search, setSearch] = useState('');
  const [severity, setSeverity] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!city) return;
    setLoading(true);
    setError(null);
    fetchDistrictAccidents(city, { page, limit: 20, search, severity, dateFrom, dateTo })
      .then((res) => {
        setRecords(res.records || []);
        setPagination(res.pagination || { page: 1, total: 0, total_pages: 1 });
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [city, page, search, severity, dateFrom, dateTo]);

  function resetFilters() {
    setSearch('');
    setSeverity('');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h2 style={{ fontSize: '1.15rem', fontWeight: 700 }}>{city.city_name} — Accident Records Explorer</h2>
          <span className="badge badge-primary">Total Matching: {pagination.total}</span>
        </div>

        <div className="grid-4">
          <div style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--color-text-secondary)' }} />
            <input
              className="input"
              placeholder="Search road, location, ID..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              style={{ paddingLeft: '36px' }}
            />
          </div>
          <select
            className="select"
            value={severity}
            onChange={(e) => {
              setSeverity(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Severities</option>
            <option value="Fatal">Fatal</option>
            <option value="Grievous Injury">Grievous Injury</option>
            <option value="Minor Injury">Minor Injury</option>
          </select>
          <input
            type="date"
            className="input"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
          />
          <div style={{ display: 'flex', gap: '8px' }}>
            <input
              type="date"
              className="input"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
            />
            <button type="button" className="btn btn-secondary btn-sm" onClick={resetFilters} title="Reset filters">
              <RotateCcw size={15} />
            </button>
          </div>
        </div>
      </div>

      {loading && <LoadingState message="Fetching paginated records..." />}
      {error && <ErrorState message={error} />}
      {!loading && !error && records.length === 0 && (
        <EmptyState
          title="No accident records found"
          description="Adjust your filters or check back after verified datasets are published for this city."
        />
      )}

      {!loading && !error && records.length > 0 && (
        <>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Location / Road</th>
                  <th>Area</th>
                  <th>Severity</th>
                  <th>Collision Type</th>
                  <th>Vehicles</th>
                  <th>Fatalities</th>
                  <th>Injuries</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r.record_id}>
                    <td>{r.accident_date}</td>
                    <td>{r.accident_time || '—'}</td>
                    <td>{r.road_name || r.location_name || '—'}</td>
                    <td>{r.area_name || '—'}</td>
                    <td>
                      <span className="badge badge-primary">{r.accident_severity}</span>
                    </td>
                    <td>{r.collision_type || '—'}</td>
                    <td>{r.vehicles_involved}</td>
                    <td>{r.fatalities}</td>
                    <td>{r.injuries}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.86rem', color: 'var(--color-text-secondary)' }}>
              Page {pagination.page} of {Math.max(1, pagination.total_pages)}
            </span>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={page >= pagination.total_pages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
