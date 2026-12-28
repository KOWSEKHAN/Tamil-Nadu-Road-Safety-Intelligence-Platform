import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { KpiCard } from '../cards/KpiCard';
import { EmptyState } from '../common/StateViews';

const SEVERITY_COLORS = ['#C84646', '#D99A27', '#1769AA', '#617587'];

export function RoleBasedAdminDashboard({ dashboard, onNavigate }) {
  if (!dashboard) return null;

  if (dashboard.role === 'city_admin') {
    const { city, metrics, charts, recent_imports = [], recent_accidents = [] } = dashboard;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', width: '100%' }}>
        <div className="card">
          <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--color-primary)', textTransform: 'uppercase' }}>
            City Admin Dashboard
          </div>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 700, marginTop: '2px' }}>
            {city.city_name.toUpperCase()} — Road Safety Analytics & Administrative Overview
          </h2>
          <p style={{ fontSize: '0.86rem', color: 'var(--color-text-secondary)', marginTop: '4px' }}>
            {city.state} • Latest dataset update: {metrics.latest_import_date || 'No imports yet'}
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '14px' }}>
          <KpiCard label="Published Accidents" value={metrics.total_published_accidents} />
          <KpiCard label="Total Fatalities" value={metrics.total_fatalities} accent="var(--color-danger)" />
          <KpiCard label="Total Injuries" value={metrics.total_injuries} accent="var(--color-warning)" />
          <KpiCard label="Identified Hotspots" value={metrics.identified_hotspots} accent="var(--color-success)" />
          <KpiCard label="Dataset Imports" value={metrics.dataset_imports} />
          <KpiCard label="Pending Verification" value={metrics.pending_verification} accent="var(--color-warning)" />
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate('accidents')}>Manage Accident Records</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('datasets')}>Manage Datasets</button>
          <a href={`/city/${city.city_slug}`} className="btn btn-secondary btn-sm">View City Map</a>
          <a href={`/city/${city.city_slug}/hotspots`} className="btn btn-secondary btn-sm">View Accident Hotspots</a>
        </div>

        {metrics.total_published_accidents === 0 ? (
          <EmptyState
            title={`No published accident records for ${city.city_name}`}
            description="Charts will appear automatically once accident records are added or imported and published."
          />
        ) : (
          <div className="grid-2">
            {charts.by_month.length > 0 && (
              <div className="card">
                <h3 style={{ fontSize: '0.98rem', fontWeight: 700, marginBottom: '10px' }}>Monthly Accident Trend</h3>
                <div style={{ height: '240px' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={charts.by_month}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#DCE5ED" />
                      <XAxis dataKey="month" fontSize={11} />
                      <YAxis fontSize={11} />
                      <Tooltip />
                      <Line type="monotone" dataKey="count" stroke="#1769AA" strokeWidth={2} name="Accidents" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
            {charts.by_severity.length > 0 && (
              <div className="card">
                <h3 style={{ fontSize: '0.98rem', fontWeight: 700, marginBottom: '10px' }}>Severity Distribution</h3>
                <div style={{ height: '220px' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={charts.by_severity} dataKey="value" nameKey="name" innerRadius={46} outerRadius={76}>
                        {charts.by_severity.map((e, i) => (
                          <Cell key={e.name} fill={SEVERITY_COLORS[i % SEVERITY_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="grid-2">
          <div className="card">
            <h3 style={{ fontSize: '0.98rem', fontWeight: 700, marginBottom: '10px' }}>Recent Dataset Imports</h3>
            {recent_imports.length === 0 ? (
              <div style={{ fontSize: '0.84rem', color: 'var(--color-text-secondary)' }}>No imports yet.</div>
            ) : (
              <div className="table-wrapper">
                <table style={{ fontSize: '0.8rem' }}>
                  <thead><tr><th>File</th><th>Valid / Total</th><th>Status</th><th>Date</th></tr></thead>
                  <tbody>
                    {recent_imports.map((d) => (
                      <tr key={d.import_id}>
                        <td>{d.file_name}</td>
                        <td>{d.valid_rows} / {d.total_rows}</td>
                        <td>{d.status}</td>
                        <td>{d.created_at}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card">
            <h3 style={{ fontSize: '0.98rem', fontWeight: 700, marginBottom: '10px' }}>Recent Accident Records</h3>
            {recent_accidents.length === 0 ? (
              <div style={{ fontSize: '0.84rem', color: 'var(--color-text-secondary)' }}>No records yet.</div>
            ) : (
              <div className="table-wrapper">
                <table style={{ fontSize: '0.8rem' }}>
                  <thead><tr><th>Date</th><th>Location</th><th>Severity</th><th>Status</th></tr></thead>
                  <tbody>
                    {recent_accidents.map((r) => (
                      <tr key={r.record_id}>
                        <td>{r.accident_date}</td>
                        <td>{r.road_name || r.location_name || '—'}</td>
                        <td>{r.accident_severity}</td>
                        <td>{r.verification_status || 'pending'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Platform Super Admin Statewide Dashboard
  const { metrics, charts, city_overview = [], recent_activity = [] } = dashboard;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', width: '100%' }}>
      <div className="card">
        <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--color-primary)', textTransform: 'uppercase' }}>
          Statewide Platform Administration
        </div>
        <h2 style={{ fontSize: '1.35rem', fontWeight: 700, marginTop: '2px' }}>
          TAMIL NADU — PLATFORM ADMINISTRATION DASHBOARD
        </h2>
        <p style={{ fontSize: '0.86rem', color: 'var(--color-text-secondary)', marginTop: '4px' }}>
          Statewide Road Safety Intelligence & Administrative Monitoring across all {metrics.total_cities} registered districts.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '14px' }}>
        <KpiCard label="Registered Cities" value={metrics.total_cities} />
        <KpiCard label="Reporting Cities" value={metrics.reporting_cities} accent="var(--color-success)" subtitle="With eligible data" />
        <KpiCard label="Cities Without Data" value={metrics.cities_without_data} accent="var(--color-warning)" />
        <KpiCard label="Published Accidents" value={metrics.published_accident_records} />
        <KpiCard label="Total Fatalities" value={metrics.total_fatalities} accent="var(--color-danger)" />
        <KpiCard label="Total Injuries" value={metrics.total_injuries} accent="var(--color-warning)" />
        <KpiCard label="Identified Hotspots" value={metrics.total_accident_hotspots} accent="var(--color-success)" />
        <KpiCard label="Active City Admins" value={metrics.active_city_admins} />
      </div>

      {charts.by_district.length > 0 && (
        <div className="grid-2">
          <div className="card">
            <h3 style={{ fontSize: '0.98rem', fontWeight: 700, marginBottom: '10px' }}>District-Wise Accident Distribution</h3>
            <div style={{ height: '250px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.by_district} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#DCE5ED" />
                  <XAxis type="number" fontSize={11} />
                  <YAxis dataKey="district" type="category" width={110} fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#1769AA" name="Accidents" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card">
            <h3 style={{ fontSize: '0.98rem', fontWeight: 700, marginBottom: '10px' }}>Statewide Severity Distribution</h3>
            <div style={{ height: '230px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={charts.by_severity} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78}>
                    {charts.by_severity.map((e, i) => (
                      <Cell key={e.name} fill={SEVERITY_COLORS[i % SEVERITY_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '10px' }}>City Administration Overview (All 38 Districts)</h3>
        <div className="table-wrapper" style={{ maxHeight: '360px', overflow: 'auto' }}>
          <table style={{ fontSize: '0.82rem' }}>
            <thead style={{ position: 'sticky', top: 0 }}>
              <tr>
                <th>City</th>
                <th>Assigned City Admin</th>
                <th>Accidents</th>
                <th>Fatalities</th>
                <th>Hotspots</th>
                <th>Imports</th>
                <th>Data Status</th>
              </tr>
            </thead>
            <tbody>
              {city_overview.map((c) => (
                <tr key={c.city_id}>
                  <td><strong>{c.city_name}</strong></td>
                  <td>{c.admin_email || '—'}</td>
                  <td>{c.accident_count}</td>
                  <td>{c.fatalities}</td>
                  <td>{c.hotspots}</td>
                  <td>{c.imports}</td>
                  <td>
                    <span className={`badge ${c.accident_count > 0 ? 'badge-success' : 'badge-warning'}`}>
                      {c.accident_count > 0 ? 'Reporting' : 'No Data'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {recent_activity.length > 0 && (
        <div className="card">
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '10px' }}>Recent Administrative Activity</h3>
          <div className="table-wrapper">
            <table style={{ fontSize: '0.82rem' }}>
              <thead><tr><th>Time</th><th>Administrator</th><th>Action</th><th>Entity</th></tr></thead>
              <tbody>
                {recent_activity.map((a) => (
                  <tr key={a.log_id}>
                    <td>{a.created_at}</td>
                    <td>{a.user_name || 'System'}</td>
                    <td><span className="badge badge-primary">{a.action}</span></td>
                    <td>{a.entity_type}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
