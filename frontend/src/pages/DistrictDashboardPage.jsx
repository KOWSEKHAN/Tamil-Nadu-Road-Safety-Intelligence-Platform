import { useParams, Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { ArrowLeft, MapPin } from 'lucide-react';
import { resolveDistrict } from '../services/districtResolver';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { KpiCard } from '../components/cards/KpiCard';
import { EmptyState, LoadingState, ErrorState } from '../components/common/StateViews';

export function DistrictDashboardPage() {
  const { districtSlug } = useParams();
  const [city, setCity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    resolveDistrict(districtSlug)
      .then((res) => setCity(res))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [districtSlug]);

  return (
    <div className="app-shell">
      <Header showBackToCities />

      <main style={{ flex: 1, width: '100%', padding: '28px' }}>
        <div style={{ marginBottom: '20px' }}>
          <Link to="/#district-explorer" className="btn btn-secondary btn-sm">
            <ArrowLeft size={15} />
            Back to Districts
          </Link>
        </div>

        {loading && <LoadingState message="Loading district dashboard..." />}
        {error && <ErrorState message={error} />}
        {!loading && !error && !city && (
          <EmptyState title="District not found" description="The requested Tamil Nadu district could not be found." />
        )}
        {!loading && !error && city && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <MapPin size={22} color="var(--color-primary)" />
                <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>{city.city_name} District</h1>
              </div>
              <p style={{ color: 'var(--color-text-secondary)', marginTop: '6px', fontSize: '0.9rem' }}>
                {city.state}, {city.country}
                {city.reporting_period ? ` • Reporting Period: ${city.reporting_period}` : ''}
              </p>
            </div>

            <div className="grid-4">
              <KpiCard label="Published Accidents" value={city.stats?.total_accidents ?? 0} />
              <KpiCard label="Total Fatalities" value={city.stats?.total_fatalities ?? 0} accent="var(--color-danger)" />
              <KpiCard label="Total Injuries" value={city.stats?.total_injuries ?? 0} accent="var(--color-warning)" />
              <KpiCard label="Published Hotspots" value={city.stats?.total_hotspots ?? 0} accent="var(--color-success)" />
            </div>

            {(city.stats?.total_accidents ?? 0) === 0 && (
              <EmptyState
                title="No verified accident records available"
                description="Upload and publish verified accident datasets for this district through the Admin Portal to populate analytics."
              />
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
