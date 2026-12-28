import { NavLink } from 'react-router-dom';
import { X, Map, Route, BarChart3, AlertTriangle, Table2, Ambulance } from 'lucide-react';

export function BurgerDrawer({ isOpen, onClose, citySlug, cityName }) {
  if (!isOpen) return null;

  const items = [
    { to: `/city/${citySlug}`, label: 'City Map Overview', icon: Map, end: true },
    { to: `/city/${citySlug}/route-risk`, label: 'Risk History on My Route', icon: Route },
    { to: `/city/${citySlug}/dashboard`, label: 'Dashboard', icon: BarChart3 },
    { to: `/city/${citySlug}/hotspots`, label: 'Accident Hotspots', icon: AlertTriangle },
    { to: `/city/${citySlug}/data`, label: 'Data View', icon: Table2 },
    { to: `/city/${citySlug}/ambulance`, label: 'Ambulance — Future Upgrade', icon: Ambulance },
  ];

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1200,
        display: 'flex',
      }}
    >
      <div
        onClick={onClose}
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(24, 50, 71, 0.35)',
        }}
      />
      <aside
        aria-label="City navigation drawer"
        style={{
          position: 'relative',
          width: '290px',
          maxWidth: '85vw',
          background: 'var(--color-white)',
          height: '100%',
          borderRight: '1px solid var(--color-border)',
          display: 'flex',
          flexDirection: 'column',
          zIndex: 1201,
        }}
      >
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid var(--color-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'var(--color-bg-light)',
          }}
        >
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
              SELECTED CITY
            </div>
            <div style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--color-primary)' }}>
              {cityName || citySlug}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation drawer"
            className="btn btn-secondary btn-sm"
            style={{ padding: '6px' }}
          >
            <X size={18} />
          </button>
        </div>

        <nav style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onClose}
                style={({ isActive }) => ({
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '11px 14px',
                  borderRadius: 'var(--radius-sm)',
                  fontWeight: isActive ? 600 : 500,
                  fontSize: '0.92rem',
                  color: isActive ? 'var(--color-primary)' : 'var(--color-text-main)',
                  background: isActive ? 'var(--color-secondary)' : 'transparent',
                  textDecoration: 'none',
                })}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </aside>
    </div>
  );
}
