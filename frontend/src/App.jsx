import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { LandingPage } from './pages/LandingPage';
import { CityLayout } from './layouts/CityLayout';
import { CityNavigationPage } from './pages/CityNavigationPage';
import { CityDashboardPage } from './pages/CityDashboardPage';
import { AccidentHotspotsPage } from './pages/AccidentHotspotsPage';
import { DataViewPage } from './pages/DataViewPage';
import { AmbulancePage } from './pages/AmbulancePage';
import { DistrictDashboardPage } from './pages/DistrictDashboardPage';
import { AdminPortalPage } from './pages/admin/AdminPortalPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/city/:citySlug" element={<CityLayout />}>
            <Route index element={<CityNavigationPage />} />
            <Route path="route-risk" element={<CityNavigationPage />} />
            <Route path="dashboard" element={<CityDashboardPage />} />
            <Route path="hotspots" element={<AccidentHotspotsPage />} />
            <Route path="data" element={<DataViewPage />} />
            <Route path="ambulance" element={<AmbulancePage />} />
          </Route>
          <Route path="/district/:districtSlug" element={<DistrictDashboardPage />} />
          <Route path="/admin" element={<AdminPortalPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
