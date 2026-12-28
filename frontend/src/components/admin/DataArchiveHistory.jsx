import { useState, useEffect } from 'react';
import { Archive, Search, Eye, Download, X } from 'lucide-react';
import { apiRequest } from '../../services/api';
import { KpiCard } from '../cards/KpiCard';
import { LoadingState, EmptyState, ErrorState } from '../common/StateViews';

export function DataArchiveHistory({ cities }) {
  const [summary, setSummary] = useState(null);
  const [archives, setArchives] = useState([]);
  const [search, setSearch] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [detail, setDetail] = useState(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (cityFilter) params.set('city_id', cityFilter);

    apiRequest(`/admin/archives?${params.toString()}`)
      .then((res) => {
        setSummary(res.summary);
        setArchives(res.archives || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [search, cityFilter]);

  async function openDetail(archiveId) {
    setError(null);
    try {
      const res = await apiRequest(`/admin/archives/${archiveId}`);
      setDetail(res);
    } catch (err) {
      setError(err.message);
    }
  }

  function exportAccidentsCsv(archive, rows) {
    if (!rows || rows.length === 0) return;
    const cols = Object.keys(rows[0]);
    const esc = (v) => (v === null || v === undefined ? '' : `"${String(v).replace(/"/g, '""')}"`);
    const csv = [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `archive_${archive.city_name.toLowerCase()}_${archive.archive_id.slice(0, 8)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', width: '100%' }}>
      <div className="card">
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Archive size={20} color="var(--color-primary)" />
          Data Archive History
        </h2>
        <p style={{ fontSize: '0.86rem', color: 'var(--color-text-secondary)', marginTop: '4px' }}>
          Immutable archive of all operational data cleared by City Admins and the Platform Super Admin.
        </p>
      </div>

      {summary && (
        <div className="grid-4">
          <KpiCard label="Total Archive Operations" value={summary.total_operations} />
          <KpiCard label="Archived Accident Records" value={summary.total_archived_accidents} accent="var(--color-warning)" />
          <KpiCard label="Total Archived Records" value={summary.total_archived_records} accent="var(--color-primary)" />
          <KpiCard label="Cities with Archives" value={summary.cities_with_archives} accent="var(--color-success)" />
        </div>
      )}

      <div className="card" style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', padding: '12px 16px' }}>
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search size={15} color="var(--color-text-secondary)" style={{ position: 'absolute', left: '10px', top: '12px' }} />
          <input
            className="input"
            placeholder="Search city, admin email, archive ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: '32px' }}
          />
        </div>
        <select className="select" style={{ width: '200px' }} value={cityFilter} onChange={(e) => setCityFilter(e.target.value)}>
          <option value="">All Cities</option>
          {cities.map((c) => (
            <option key={c.city_id} value={c.city_id}>{c.city_name}</option>
          ))}
        </select>
      </div>

      {error && <ErrorState message={error} />}
      {loading ? (
        <LoadingState message="Loading archive history..." />
      ) : archives.length === 0 ? (
        <EmptyState
          title="No archive records yet"
          description="Whenever a City Admin or Super Admin clears a city's operational data, an immutable archive copy is permanently recorded here."
        />
      ) : (
        <div className="table-wrapper">
          <table style={{ fontSize: '0.83rem' }}>
            <thead>
              <tr>
                <th>Archive ID</th>
                <th>City</th>
                <th>Initiated By</th>
                <th>Role</th>
                <th>Deletion Date</th>
                <th>Accidents</th>
                <th>Hotspots</th>
                <th>Imports</th>
                <th>Total</th>
                <th>Status</th>
                <th>Inspect</th>
              </tr>
            </thead>
            <tbody>
              {archives.map((a) => (
                <tr key={a.archive_id}>
                  <td><code>{a.archive_id.slice(0, 8)}</code></td>
                  <td><strong>{a.city_name}</strong></td>
                  <td>{a.initiated_by_email || '—'}</td>
                  <td><span className="badge badge-primary">{a.initiated_by_role}</span></td>
                  <td style={{ whiteSpace: 'nowrap' }}>{a.created_at}</td>
                  <td>{a.accident_count}</td>
                  <td>{a.hotspot_count}</td>
                  <td>{a.import_count}</td>
                  <td><strong>{a.total_archived_records}</strong></td>
                  <td><span className="badge badge-success">{a.status}</span></td>
                  <td>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => openDetail(a.archive_id)}>
                      <Eye size={13} /> View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {detail && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(24,50,71,0.45)', zIndex: 1300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div className="card" style={{ width: '100%', maxWidth: '920px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Archive Detail — {detail.archive.city_name}</h3>
                <div style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)' }}>
                  ID: <code>{detail.archive.archive_id}</code> • Cleared by {detail.archive.initiated_by_email} ({detail.archive.initiated_by_role}) on {detail.archive.created_at}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                {detail.data.accident_records.length > 0 && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => exportAccidentsCsv(detail.archive, detail.data.accident_records)}
                  >
                    <Download size={14} /> Export Accidents CSV
                  </button>
                )}
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setDetail(null)}>
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="grid-4" style={{ marginBottom: '14px', fontSize: '0.82rem' }}>
              <div className="card" style={{ padding: '10px' }}>Accidents: <strong>{detail.data.accident_records.length}</strong></div>
              <div className="card" style={{ padding: '10px' }}>Hotspots: <strong>{detail.data.accident_hotspots.length}</strong></div>
              <div className="card" style={{ padding: '10px' }}>Vehicles: <strong>{detail.data.vehicle_information.length}</strong></div>
              <div className="card" style={{ padding: '10px' }}>Imports: <strong>{detail.data.dataset_imports.length}</strong></div>
            </div>

            {detail.data.accident_records.length > 0 && (
              <div className="table-wrapper" style={{ maxHeight: '300px' }}>
                <table style={{ fontSize: '0.8rem' }}>
                  <thead>
                    <tr><th>Date</th><th>Time</th><th>Road</th><th>Severity</th><th>Fatalities</th><th>Injuries</th></tr>
                  </thead>
                  <tbody>
                    {detail.data.accident_records.map((r) => (
                      <tr key={r.record_id}>
                        <td>{r.accident_date}</td>
                        <td>{r.accident_time || '—'}</td>
                        <td>{r.road_name || r.location_name || '—'}</td>
                        <td>{r.accident_severity}</td>
                        <td>{r.fatalities ?? '—'}</td>
                        <td>{r.injuries ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
