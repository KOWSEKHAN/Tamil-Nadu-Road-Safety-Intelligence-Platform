import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Map, Route, BarChart3, AlertTriangle, Table2, Ambulance, X } from 'lucide-react';

export function CitySidebar({
  citySlug,
  cityName,
  collapsed,
  mobileOpen,
  onCloseMobile,
  onSelectRouteRisk,
}) {
  const location = useLocation();
  const navigate = useNavigate();

  const isMapOverview =
    location.pathname === `/city/${citySlug}` || location.pathname === `/city/${citySlug}/`;
  const isRouteRiskActive = isMapOverview && location.hash === '#route-risk-section';

  const navItems = [
    { to: `/city/${citySlug}`, label: 'City Map Overview', icon: Map, end: true, isRoute: false },
    { to: `/city/${citySlug}#route-risk-section`, label: 'Risk History on My Route', icon: Route, isRoute: true },
    { to: `/city/${citySlug}/dashboard`, label: 'Dashboard', icon: BarChart3 },
    { to: `/city/${citySlug}/hotspots`, label: 'Accident Hotspots', icon: AlertTriangle },
    { to: `/city/${citySlug}/data`, label: 'Data View', icon: Table2 },
    { to: `/city/${citySlug}/ambulance`, label: 'Ambulance', icon: Ambulance },
  ];

  function handleRouteClick(e) {
    e.preventDefault();
    if (onCloseMobile) onCloseMobile();
    if (isMapOverview) {
      if (onSelectRouteRisk) onSelectRouteRisk();
      const el = document.getElementById('route-risk-section');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      window.history.replaceState(null, '', `/city/${citySlug}#route-risk-section`);
    } else {
      navigate(`/city/${citySlug}#route-risk-section`);
    }
  }

  const sidebarContent = (isMobile = false) => {
    const isRail = !isMobile && collapsed;
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          background: 'var(--color-white)',
          borderRight: '1px solid var(--color-border)',
        }}
      >
        <div
          style={{
            padding: isRail ? '14px 8px' : '14px 16px',
            borderBottom: '1px solid var(--color-border)',
            background: 'var(--color-bg-light)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: isRail ? 'center' : 'space-between',
            minHeight: '58px',
          }}
        >
          {!isRail && (
            <div style={{ overflow: 'hidden' }}>
              <div style={{ fontSize: '0.7rem', color: 'var(--color-text-secondary)', fontWeight: 700, textTransform: 'uppercase' }}>
                Selected City
              </div>
              <div style={{ fontWeight: 700, fontSize: '0.98rem', color: 'var(--color-primary)', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                {cityName || citySlug}
              </div>
            </div>
          )}
          {isRail && (
            <div
              title={cityName || citySlug}
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '6px',
                background: 'var(--color-secondary)',
                color: 'var(--color-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: '0.85rem',
              }}
            >
              {(cityName || citySlug || 'C').charAt(0).toUpperCase()}
            </div>
          )}
          {isMobile && (
            <button type="button" onClick={onCloseMobile} className="btn btn-secondary btn-sm" style={{ padding: '6px' }} aria-label="Close menu">
              <X size={16} />
            </button>
          )}
        </div>

        <nav style={{ padding: '10px 8px', display: 'flex', flexDirection: 'column', gap: '4px', flex: 1 }}>
          {navItems.map((item) => {
            const Icon = item.icon;
            if (item.isRoute) {
              return (
                <a
                  key={item.label}
                  href={item.to}
                  onClick={handleRouteClick}
                  title={isRail ? item.label : undefined}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: isRail ? 'center' : 'flex-start',
                    gap: '12px',
                    padding: isRail ? '10px' : '10px 12px',
                    borderRadius: 'var(--radius-sm)',
                    fontWeight: isRouteRiskActive ? 600 : 500,
                    fontSize: '0.9rem',
                    color: isRouteRiskActive ? 'var(--color-primary)' : 'var(--color-text-main)',
                    background: isRouteRiskActive ? 'var(--color-secondary)' : 'transparent',
                    textDecoration: 'none',
                  }}
                >
                  <Icon size={18} style={{ flexShrink: 0 }} />
                  {!isRail && <span>{item.label}</span>}
                </a>
              );
            }

            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={isMobile ? onCloseMobile : undefined}
                title={isRail ? item.label : undefined}
                style={({ isActive }) => {
                  const active = isActive && !(item.end && isRouteRiskActive);
                  return {
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: isRail ? 'center' : 'flex-start',
                    gap: '12px',
                    padding: isRail ? '10px' : '10px 12px',
                    borderRadius: 'var(--radius-sm)',
                    fontWeight: active ? 600 : 500,
                    fontSize: '0.9rem',
                    color: active ? 'var(--color-primary)' : 'var(--color-text-main)',
                    background: active ? 'var(--color-secondary)' : 'transparent',
                    textDecoration: 'none',
                  };
                }}
              >
                <Icon size={18} style={{ flexShrink: 0 }} />
                {!isRail && <span>{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside
        className="desktop-sidebar"
        aria-label="City navigation sidebar"
        style={{
          width: collapsed ? '68px' : '256px',
          flexShrink: 0,
          transition: 'width 0.15s ease',
          position: 'sticky',
          top: '65px',
          height: 'calc(100vh - 65px)',
          zIndex: 800,
        }}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="mobile-drawer-overlay" style={{ position: 'fixed', inset: 0, zIndex: 1200, display: 'flex' }}>
          <div
            onClick={onCloseMobile}
            style={{ position: 'fixed', inset: 0, background: 'rgba(24, 50, 71, 0.35)' }}
          />
          <aside
            aria-label="Mobile city navigation"
            style={{
              position: 'relative',
              width: '270px',
              maxWidth: '85vw',
              height: '100%',
              zIndex: 1201,
            }}
          >
            {sidebarContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
