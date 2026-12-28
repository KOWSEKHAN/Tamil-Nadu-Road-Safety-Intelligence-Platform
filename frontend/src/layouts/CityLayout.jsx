import { useState } from 'react';
import { Outlet, useParams } from 'react-router-dom';
import { CityProvider, useCity } from '../contexts/CityContext';
import { Header } from '../components/layout/Header';
import { CitySidebar } from '../components/layout/CitySidebar';
import { Footer } from '../components/layout/Footer';
import { LoadingState, ErrorState } from '../components/common/StateViews';

function CityShell() {
  const { citySlug } = useParams();
  const { city, loading, error } = useCity();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  function handleToggleMenu() {
    if (window.innerWidth < 768) {
      setMobileOpen((prev) => !prev);
    } else {
      setCollapsed((prev) => !prev);
    }
  }

  return (
    <div className="app-shell">
      <Header onMenuClick={handleToggleMenu} showBackToCities />

      <div style={{ display: 'flex', flex: 1, width: '100%' }}>
        <CitySidebar
          citySlug={citySlug}
          cityName={city?.city_name}
          collapsed={collapsed}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
        />

        <main style={{ flex: 1, minWidth: 0, padding: '24px', display: 'flex', flexDirection: 'column' }}>
          {loading && <LoadingState message="Loading city intelligence data..." />}
          {error && <ErrorState message={error} />}
          {!loading && !error && city && <Outlet />}
        </main>
      </div>

      <Footer />
    </div>
  );
}

export function CityLayout() {
  const { citySlug } = useParams();
  return (
    <CityProvider citySlug={citySlug}>
      <CityShell />
    </CityProvider>
  );
}
