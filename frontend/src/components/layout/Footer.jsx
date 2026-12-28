import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer
      style={{
        background: 'var(--color-white)',
        borderTop: '1px solid var(--color-border)',
        marginTop: 'auto',
        padding: '24px 0',
      }}
    >
      <div
        style={{
          width: '100%',
          padding: '0 28px',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '20px',
        }}
      >
        <div style={{ maxWidth: '580px' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Tamil Nadu Road Safety Intelligence Platform
          </div>
          <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--color-text-main)', marginTop: '2px' }}>
            Predictive Geospatial Intelligence for Road Accident Risk Assessment
          </div>
          <p style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)', marginTop: '4px' }}>
            Independent Academic Research Project | Not affiliated with or endorsed by any government authority.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '0.85rem' }}>
            <Link to="/" style={{ color: 'var(--color-text-main)', fontWeight: 500 }}>
              City Directory
            </Link>
            <Link
              to="/admin"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                color: 'var(--color-primary)',
                fontWeight: 600,
              }}
            >
              <Lock size={14} />
              Admin Portal
            </Link>
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--color-text-secondary)' }}>
            &copy; {year} Tamil Nadu Road Safety Intelligence Platform
          </div>
        </div>
      </div>
    </footer>
  );
}
