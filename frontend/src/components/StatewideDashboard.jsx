import { useState, useEffect } from 'react';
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
import { apiRequest } from '../services/api';
import { KpiCard } from './cards/KpiCard';
import { EmptyState, LoadingState } from './common/StateViews';

const SEVERITY_COLORS = ['#C84646', '#D99A27', '#1769AA', '#617587'];

export function StatewideDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/cities/statewide-analytics')
      .then((res) => setData(res))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState message="Loading statewide analytics..." />;
  if (!data) return null;

  const { kpis, charts } = data;

  return (
    <section id="statewide-dashboard" style={{ marginTop: '48px', scrollMarginTop: '140px' }}>
      <div style={{ marginBottom: '20px' }}>
        <h2 className="tamil-text" style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--color-text-main)' }}>
          தமிழ்நாடு மாநில சாலை பாதுகாப்பு டாஷ்போர்டு
        </h2>
        <div style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--color-primary)', marginTop: '2px' }}>
          Tamil Nadu Statewide Road Safety Overview
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '16px',
          marginBottom: '20px',
        }}
      >
        <KpiCard label="Total Published Accidents" value={kpis.total_accidents.toLocaleString()} />
        <KpiCard label="Total Fatalities" value={kpis.total_fatalities.toLocaleString()} accent="var(--color-danger)" />
        <KpiCard label="Total Injuries" value={kpis.total_injuries.toLocaleString()} accent="var(--color-warning)" />
        <KpiCard label="Identified Hotspots" value={kpis.total_hotspots.toLocaleString()} accent="var(--color-success)" />
        <KpiCard
          label="Reporting Districts"
          value={`${kpis.reporting_cities} / ${kpis.registered_cities}`}
          subtitle="Districts with published data"
        />
      </div>

      {kpis.total_accidents === 0 ? (
        <EmptyState
          title="No verified accident records available"
          description="Statewide charts and hotspot distributions will appear automatically once approved accident datasets are imported and published via the Admin Portal."
        />
      ) : (
        <div className="grid-2">
          {charts.by_month.length > 0 && (
            <div className="card">
              <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '12px' }}>Monthly Accident Trend</h3>
              <div style={{ height: '250px' }}>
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

          {charts.by_district.length > 0 && (
            <div className="card">
              <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '12px' }}>District-wise Accident Distribution</h3>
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
          )}

          {charts.by_severity.length > 0 && (
            <div className="card">
              <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '12px' }}>Accident Severity Distribution</h3>
              <div style={{ height: '230px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={charts.by_severity} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={2}>
                      {charts.by_severity.map((entry, idx) => (
                        <Cell key={entry.name} fill={SEVERITY_COLORS[idx % SEVERITY_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', fontSize: '0.78rem', justifyContent: 'center' }}>
                {charts.by_severity.map((s, idx) => (
                  <span key={s.name} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: SEVERITY_COLORS[idx % SEVERITY_COLORS.length] }} />
                    {s.name} ({s.value})
                  </span>
                ))}
              </div>
            </div>
          )}

          {charts.by_hour.length > 0 && (
            <div className="card">
              <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '12px' }}>Time-of-Day Distribution</h3>
              <div style={{ height: '250px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.by_hour}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#DCE5ED" />
                    <XAxis dataKey="hour" fontSize={11} />
                    <YAxis fontSize={11} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#27865B" name="Accidents" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {charts.hotspots_by_district.length > 0 && (
            <div className="card">
              <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '12px' }}>District-wise Identified Hotspots</h3>
              <div style={{ height: '250px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.hotspots_by_district}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#DCE5ED" />
                    <XAxis dataKey="district" fontSize={11} />
                    <YAxis fontSize={11} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#D99A27" name="Hotspots" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
