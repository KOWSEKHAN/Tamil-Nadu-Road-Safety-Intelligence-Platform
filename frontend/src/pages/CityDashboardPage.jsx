import { useState, useEffect } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
} from 'recharts';
import { useCity } from '../contexts/CityContext';
import { fetchDistrictDashboard } from '../services/accidentDataService';
import { KpiCard } from '../components/cards/KpiCard';
import { LoadingState, EmptyState, ErrorState } from '../components/common/StateViews';

export function CityDashboardPage() {
  const { city } = useCity();
  const [data, setData] = useState(null);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!city) return;
    setLoading(true);
    setError(null);
    fetchDistrictDashboard(city, { dateFrom, dateTo })
      .then((res) => setData(res))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [city, dateFrom, dateTo]);

  if (loading) return <LoadingState message="Calculating city analytics..." />;
  if (error) return <ErrorState message={error} />;
  if (!data) return null;

  const { kpis, charts } = data;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="card" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
        <div>
          <h2 style={{ fontSize: '1.15rem', fontWeight: 700 }}>{city.city_name} — Road Safety Analytics</h2>
          <p style={{ fontSize: '0.84rem', color: 'var(--color-text-secondary)' }}>
            All metrics are computed directly from verified, published city records.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <input type="date" className="input" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} aria-label="Date from" />
          <span>to</span>
          <input type="date" className="input" value={dateTo} onChange={(e) => setDateTo(e.target.value)} aria-label="Date to" />
        </div>
      </div>

      <div className="grid-4">
        <KpiCard label="Total Recorded Accidents" value={kpis.total_accidents} />
        <KpiCard label="Total Fatalities" value={kpis.total_fatalities} accent="var(--color-danger)" />
        <KpiCard label="Total Injuries" value={kpis.total_injuries} accent="var(--color-warning)" />
        <KpiCard label="Identified Hotspots" value={kpis.identified_hotspots} accent="var(--color-success)" />
      </div>

      {kpis.total_accidents === 0 ? (
        <EmptyState
          title="No published accident data for this period"
          description="Charts will appear once verified accident datasets are published for this city."
        />
      ) : (
        <div className="grid-2">
          <div className="card">
            <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '12px' }}>Monthly Accident Trend</h3>
            <div style={{ height: '260px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={charts.by_month}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#DCE5ED" />
                  <XAxis dataKey="month" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip />
                  <Line type="monotone" dataKey="count" stroke="#1769AA" strokeWidth={2} name="Accidents" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card">
            <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '12px' }}>Severity Distribution</h3>
            <div style={{ height: '260px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.by_severity}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#DCE5ED" />
                  <XAxis dataKey="label" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#1769AA" name="Accidents" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card">
            <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '12px' }}>Time-of-Day Distribution</h3>
            <div style={{ height: '260px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.by_hour}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#DCE5ED" />
                  <XAxis dataKey="hour" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#27865B" name="Accidents" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card">
            <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '12px' }}>High-Concentration Areas</h3>
            <div style={{ height: '260px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.top_areas} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#DCE5ED" />
                  <XAxis type="number" fontSize={12} />
                  <YAxis dataKey="area" type="category" width={120} fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#D99A27" name="Accidents" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
