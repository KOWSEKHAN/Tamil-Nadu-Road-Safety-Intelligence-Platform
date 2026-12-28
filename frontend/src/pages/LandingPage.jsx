import { ShieldCheck } from 'lucide-react';
import { Header } from '../components/layout/Header';
import { LandingImageBanner } from '../components/layout/LandingImageBanner';
import { DistrictExplorer } from '../components/DistrictExplorer';
import { StatewideDashboard } from '../components/StatewideDashboard';
import { Footer } from '../components/layout/Footer';

export function LandingPage() {
  return (
    <div className="app-shell">
      <Header />
      <LandingImageBanner />

      <section
        style={{
          background: 'linear-gradient(180deg, var(--color-secondary) 0%, var(--color-bg-light) 100%)',
          borderBottom: '1px solid var(--color-border)',
          padding: '36px 0 32px',
        }}
      >
        <div style={{ width: '100%', padding: '0 28px' }}>
          <div style={{ maxWidth: '820px' }}>
            <div className="badge badge-primary" style={{ marginBottom: '12px' }}>
              <ShieldCheck size={14} style={{ marginRight: '6px' }} />
              Research & Decision-Support Platform
            </div>
            <h1 style={{ fontSize: '2rem', fontWeight: 700, lineHeight: 1.25, marginBottom: '10px' }}>
              Predictive Geospatial Intelligence for Road Accident Risk Assessment
            </h1>
            <p style={{ color: 'var(--color-text-secondary)', fontSize: '1rem' }}>
              Explore all 38 districts of Tamil Nadu to inspect road safety analytics, accident hotspots,
              corridor risk history, and geospatial distributions.
            </p>
          </div>
        </div>
      </section>

      <main style={{ flex: 1, width: '100%', padding: '24px 28px 48px' }}>
        <DistrictExplorer />
        <StatewideDashboard />

        <section id="about-project" className="card" style={{ marginTop: '40px', scrollMarginTop: '140px' }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '8px' }}>About This Research Project</h2>
          <p style={{ fontSize: '0.9rem', color: 'var(--color-text-secondary)' }}>
            Predictive Geospatial Intelligence for Road Accident Risk Assessment is an independent academic research
            platform designed to support multi-city and district-level road safety analysis, hotspot identification,
            and preventive infrastructure planning across Tamil Nadu.
          </p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
