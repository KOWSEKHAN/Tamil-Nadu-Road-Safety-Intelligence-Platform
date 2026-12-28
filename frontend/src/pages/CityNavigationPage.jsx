import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { MapContainer, TileLayer, CircleMarker, Popup, Circle, Polyline, Tooltip as LeafletTooltip } from 'react-leaflet';
import { Route as RouteIcon, AlertTriangle, X, MapPin } from 'lucide-react';
import { useCity } from '../contexts/CityContext';
import { apiRequest } from '../services/api';
import { fetchDistrictAccidents, fetchDistrictHotspots } from '../services/accidentDataService';
import { KpiCard } from '../components/cards/KpiCard';
import { EmptyState, ErrorState } from '../components/common/StateViews';

async function geocodeLocation(query, city) {
  const q = `${query.trim()}, ${city.city_name}, ${city.state}, ${city.country}`;
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error('Location lookup service unavailable');
  const data = await res.json();
  if (!Array.isArray(data) || data.length === 0) {
    throw new Error(`Could not find "${query}" in ${city.city_name}`);
  }
  return { lat: Number(data[0].lat), lng: Number(data[0].lon), label: data[0].display_name };
}

export function CityNavigationPage() {
  const { city } = useCity();
  const location = useLocation();
  const [accidents, setAccidents] = useState([]);
  const [hotspots, setHotspots] = useState([]);
  const [showAccidents, setShowAccidents] = useState(true);
  const [showHotspots, setShowHotspots] = useState(true);

  // Inline Route-Risk state (no technical lat/lng/corridor inputs exposed)
  const [startLocation, setStartLocation] = useState('');
  const [destination, setDestination] = useState('');
  const [routeResult, setRouteResult] = useState(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState(null);

  useEffect(() => {
    if (!city) return;
    let cancelled = false;
    setAccidents([]);
    setHotspots([]);

    fetchDistrictAccidents(city, { limit: 200 })
      .then((res) => {
        if (!cancelled) {
          setAccidents((res.records || []).filter((r) => r.latitude != null && r.longitude != null));
        }
      })
      .catch(() => {
        if (!cancelled) setAccidents([]);
      });

    fetchDistrictHotspots(city)
      .then((res) => {
        if (!cancelled) setHotspots(res.hotspots || []);
      })
      .catch(() => {
        if (!cancelled) setHotspots([]);
      });

    return () => {
      cancelled = true;
    };
  }, [city]);

  useEffect(() => {
    if (location.hash === '#route-risk-section') {
      const el = document.getElementById('route-risk-section');
      if (el) {
        setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
      }
    }
  }, [location.hash]);

  async function handleFindRoute(e) {
    e.preventDefault();
    if (!startLocation.trim() || !destination.trim()) return;
    setRouteLoading(true);
    setRouteError(null);
    try {
      const [originCoords, destCoords] = await Promise.all([
        geocodeLocation(startLocation, city),
        geocodeLocation(destination, city),
      ]);
      const params = new URLSearchParams({
        origin_lat: String(originCoords.lat),
        origin_lng: String(originCoords.lng),
        dest_lat: String(destCoords.lat),
        dest_lng: String(destCoords.lng),
        corridor_meters: '300',
      });
      const res = await apiRequest(`/cities/${city.city_id}/route-risk?${params.toString()}`);
      setRouteResult(res);
    } catch (err) {
      setRouteError(err.message);
    } finally {
      setRouteLoading(false);
    }
  }

  function handleClearRoute() {
    setStartLocation('');
    setDestination('');
    setRouteResult(null);
    setRouteError(null);
  }

  const hasCenter = city.center_lat != null && city.center_lng != null;
  const center = hasCenter ? [city.center_lat, city.center_lng] : [11.0168, 76.9558];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* 1. Existing City Map */}
      <div className="card" style={{ padding: '16px' }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            marginBottom: '12px',
          }}
        >
          <div>
            <h1 style={{ fontSize: '1.15rem', fontWeight: 700 }}>{city.city_name} — City Map Overview</h1>
            <p style={{ fontSize: '0.84rem', color: 'var(--color-text-secondary)' }}>
              {city.state}, {city.country}
              {city.reporting_period ? ` • Reporting Period: ${city.reporting_period}` : ''}
            </p>
          </div>
          <div style={{ display: 'flex', gap: '16px', fontSize: '0.86rem', flexWrap: 'wrap' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
              <input type="checkbox" checked={showAccidents} onChange={(e) => setShowAccidents(e.target.checked)} />
              Accident Markers ({accidents.length})
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
              <input type="checkbox" checked={showHotspots} onChange={(e) => setShowHotspots(e.target.checked)} />
              Hotspot Heatmap ({hotspots.length})
            </label>
          </div>
        </div>

        {!hasCenter && accidents.length === 0 && hotspots.length === 0 ? (
          <EmptyState
            title="No geographical coordinates configured"
            description="This city does not have center coordinates or published geolocated records yet."
          />
        ) : (
          <div style={{ height: '480px', borderRadius: 'var(--radius-sm)', overflow: 'hidden', border: '1px solid var(--color-border)' }}>
            <MapContainer key={city.city_slug} center={center} zoom={city.default_zoom || 12} style={{ height: '100%', width: '100%' }}>
              <TileLayer
                attribution="&copy; OpenStreetMap contributors"
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {showHotspots &&
                hotspots.map((h, idx) => {
                  const baseRadius = h.radius_meters || 1000;
                  return (
                    <Circle
                      key={h.hotspot_id}
                      center={[h.center_lat, h.center_lng]}
                      radius={baseRadius}
                      pathOptions={{ color: '#C84646', weight: 2, fillColor: '#FB923C', fillOpacity: 0.18 }}
                    >
                      <LeafletTooltip direction="top" offset={[0, -6]} sticky>
                        <div style={{ fontSize: '0.72rem', maxWidth: '240px', whiteSpace: 'normal' }}>
                          <strong>HOTSPOT {String(idx + 1).padStart(2, '0')} • {h.total_accidents} ACCIDENTS</strong>
                          <div style={{ marginTop: '2px', color: '#475569' }}>
                            {h.description || 'Description not added yet.'}
                          </div>
                        </div>
                      </LeafletTooltip>
                      <Popup>
                        <strong>{h.hotspot_name}</strong>
                        <br />
                        Accidents: <strong>{h.total_accidents}</strong> (Fatal: {h.fatalities}, Injuries: {h.injuries})
                        <br />
                        Radius: {baseRadius}m • Status: {h.approval_status || 'approved'}
                        {h.description && (
                          <>
                            <br />
                            <em>{h.description}</em>
                          </>
                        )}
                      </Popup>
                    </Circle>
                  );
                })}
              {showAccidents &&
                accidents.map((rec) => (
                  <CircleMarker
                    key={rec.record_id}
                    center={[rec.latitude, rec.longitude]}
                    radius={5}
                    pathOptions={{ color: '#FFFFFF', weight: 1.5, fillColor: '#D32F2F', fillOpacity: 0.92 }}
                  >
                    <Popup>
                      <strong>{rec.location_name || rec.road_name || 'Accident Record'}</strong>
                      <br />
                      Date: {rec.accident_date} {rec.accident_time || ''}
                      <br />
                      Severity: {rec.accident_severity}
                      <br />
                      Fatalities: {rec.fatalities} | Injuries: {rec.injuries}
                    </Popup>
                  </CircleMarker>
                ))}
              {routeResult?.route?.coordinates?.length > 0 && (
                <Polyline positions={routeResult.route.coordinates} pathOptions={{ color: '#1769AA', weight: 5 }} />
              )}
              {routeResult?.hotspots?.map((h) => (
                <Circle
                  key={`route-${h.hotspot_id}`}
                  center={[h.center_lat, h.center_lng]}
                  radius={h.radius_meters || 250}
                  pathOptions={{ color: '#D99A27', fillColor: '#D99A27', fillOpacity: 0.35 }}
                >
                  <Popup>
                    <strong>{h.hotspot_name}</strong>
                    <br />
                    {h.corridor_status === 'on_route' ? 'On Route' : 'Near Route'} ({h.distance_from_route_meters}m)
                    <br />
                    Accidents: {h.total_accidents}
                  </Popup>
                </Circle>
              ))}
            </MapContainer>
          </div>
        )}
      </div>

      {/* 2. Four Summary Cards */}
      <div className="grid-4">
        <KpiCard label="Published Accidents" value={city.stats?.total_accidents ?? 0} />
        <KpiCard label="Total Fatalities" value={city.stats?.total_fatalities ?? 0} accent="var(--color-danger)" />
        <KpiCard label="Total Injuries" value={city.stats?.total_injuries ?? 0} accent="var(--color-warning)" />
        <KpiCard label="Identified Hotspots" value={city.stats?.total_hotspots ?? 0} accent="var(--color-success)" />
      </div>

      {/* 3. Inline Risk History on My Route */}
      <section id="route-risk-section" className="card" style={{ scrollMarginTop: '80px' }}>
        <div style={{ marginBottom: '14px' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <RouteIcon size={18} color="var(--color-primary)" />
            Risk History on My Route
          </h2>
          <p style={{ fontSize: '0.86rem', color: 'var(--color-text-secondary)', marginTop: '4px' }}>
            Enter a starting location and destination within {city.city_name} to inspect historical accident hotspots along the route.
          </p>
        </div>

        <form onSubmit={handleFindRoute} style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'flex-end' }}>
          <div style={{ flex: '1 1 240px' }}>
            <label htmlFor="start-location" style={{ fontSize: '0.82rem', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
              Starting Location
            </label>
            <div style={{ position: 'relative' }}>
              <MapPin size={15} color="var(--color-text-secondary)" style={{ position: 'absolute', left: '10px', top: '12px' }} />
              <input
                id="start-location"
                className="input"
                placeholder={`Search starting location in ${city.city_name}...`}
                value={startLocation}
                onChange={(e) => setStartLocation(e.target.value)}
                style={{ paddingLeft: '32px' }}
                required
              />
            </div>
          </div>

          <div style={{ flex: '1 1 240px' }}>
            <label htmlFor="destination-location" style={{ fontSize: '0.82rem', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
              Destination
            </label>
            <div style={{ position: 'relative' }}>
              <MapPin size={15} color="var(--color-text-secondary)" style={{ position: 'absolute', left: '10px', top: '12px' }} />
              <input
                id="destination-location"
                className="input"
                placeholder={`Search destination in ${city.city_name}...`}
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                style={{ paddingLeft: '32px' }}
                required
              />
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="submit" className="btn btn-primary" disabled={routeLoading}>
              <RouteIcon size={16} />
              {routeLoading ? 'Finding Route...' : 'Find Route'}
            </button>
            {(routeResult || startLocation || destination) && (
              <button type="button" className="btn btn-secondary" onClick={handleClearRoute}>
                <X size={16} />
                Clear Route
              </button>
            )}
          </div>
        </form>

        {routeError && (
          <div style={{ marginTop: '14px' }}>
            <ErrorState message={routeError} />
          </div>
        )}

        {routeResult && (
          <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ padding: '10px 14px', background: 'var(--color-bg-light)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', fontSize: '0.84rem' }}>
              <strong>Historical Notice:</strong> {routeResult.disclaimer}
            </div>

            {routeResult.hotspots.length === 0 ? (
              <EmptyState
                title="No historical hotspots along this route"
                description="No published accident hotspots were found along or near the selected route."
              />
            ) : (
              <div className="grid-3">
                {routeResult.hotspots.map((h) => (
                  <div key={h.hotspot_id} className="card" style={{ padding: '14px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                      <strong style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.95rem' }}>
                        <AlertTriangle size={15} color="var(--color-danger)" />
                        {h.hotspot_name}
                      </strong>
                      <span className="badge badge-warning">
                        {h.corridor_status === 'on_route' ? 'On Route' : 'Near Route'}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.83rem', color: 'var(--color-text-secondary)', marginTop: '6px' }}>
                      {h.road_or_junction}
                    </div>
                    <div style={{ fontSize: '0.83rem', marginTop: '8px', display: 'flex', gap: '12px' }}>
                      <span>Accidents: <strong>{h.total_accidents}</strong></span>
                      <span>Fatalities: <strong>{h.fatalities}</strong></span>
                      <span>Injuries: <strong>{h.injuries}</strong></span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
