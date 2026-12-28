import { useState } from 'react';
import { MapContainer, TileLayer, Polyline, Circle, Popup } from 'react-leaflet';
import { Route as RouteIcon, AlertTriangle } from 'lucide-react';
import { useCity } from '../contexts/CityContext';
import { apiRequest } from '../services/api';
import { EmptyState, ErrorState } from '../components/common/StateViews';

export function RouteRiskPage() {
  const { city } = useCity();
  const [originLat, setOriginLat] = useState(city.center_lat ? String(city.center_lat) : '');
  const [originLng, setOriginLng] = useState(city.center_lng ? String(city.center_lng) : '');
  const [destLat, setDestLat] = useState(city.center_lat ? String((city.center_lat + 0.02).toFixed(5)) : '');
  const [destLng, setDestLng] = useState(city.center_lng ? String((city.center_lng + 0.02).toFixed(5)) : '');
  const [corridorMeters, setCorridorMeters] = useState(300);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function handleSearch(e) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        origin_lat: originLat,
        origin_lng: originLng,
        dest_lat: destLat,
        dest_lng: destLng,
        corridor_meters: String(corridorMeters),
      });
      const res = await apiRequest(`/cities/${city.city_id}/route-risk?${params.toString()}`);
      setResult(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const center =
    city.center_lat != null && city.center_lng != null ? [city.center_lat, city.center_lng] : [11.0168, 76.9558];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="card">
        <h2 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '6px' }}>
          Risk History on My Route
        </h2>
        <p style={{ fontSize: '0.88rem', color: 'var(--color-text-secondary)', marginBottom: '16px' }}>
          Examine historical accident hotspots within a configurable proximity corridor along a selected travel route.
        </p>

        <form onSubmit={handleSearch} className="grid-4" style={{ alignItems: 'end' }}>
          <div>
            <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Origin Latitude</label>
            <input className="input" value={originLat} onChange={(e) => setOriginLat(e.target.value)} required />
          </div>
          <div>
            <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Origin Longitude</label>
            <input className="input" value={originLng} onChange={(e) => setOriginLng(e.target.value)} required />
          </div>
          <div>
            <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Destination Latitude</label>
            <input className="input" value={destLat} onChange={(e) => setDestLat(e.target.value)} required />
          </div>
          <div>
            <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Destination Longitude</label>
            <input className="input" value={destLng} onChange={(e) => setDestLng(e.target.value)} required />
          </div>
          <div>
            <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Corridor Width (meters)</label>
            <input
              type="number"
              min="50"
              max="2000"
              className="input"
              value={corridorMeters}
              onChange={(e) => setCorridorMeters(e.target.value)}
            />
          </div>
          <div>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              <RouteIcon size={16} />
              {loading ? 'Analyzing Route...' : 'Analyze Route History'}
            </button>
          </div>
        </form>
      </div>

      {error && <ErrorState message={error} />}

      {result && (
        <>
          <div className="card" style={{ background: 'var(--color-secondary)', borderColor: 'var(--color-primary)' }}>
            <strong>Methodology & Disclaimer:</strong> {result.disclaimer} (Routing provider:{' '}
            <code>{result.routing_provider}</code>, Corridor: {result.corridor_meters}m)
          </div>

          <div className="grid-2">
            <div className="card" style={{ padding: '12px', height: '420px' }}>
              <MapContainer center={center} zoom={12} style={{ height: '100%', width: '100%' }}>
                <TileLayer
                  attribution="&copy; OpenStreetMap contributors"
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                {result.route?.coordinates?.length > 0 && (
                  <Polyline positions={result.route.coordinates} pathOptions={{ color: '#1769AA', weight: 5 }} />
                )}
                {result.hotspots.map((h) => (
                  <Circle
                    key={h.hotspot_id}
                    center={[h.center_lat, h.center_lng]}
                    radius={h.radius_meters || 250}
                    pathOptions={{ color: '#C84646', fillColor: '#C84646', fillOpacity: 0.3 }}
                  >
                    <Popup>
                      <strong>{h.hotspot_name}</strong>
                      <br />
                      Status: {h.corridor_status === 'on_route' ? 'On Route' : 'Near Route'} (
                      {h.distance_from_route_meters}m)
                      <br />
                      Accidents: {h.total_accidents}
                    </Popup>
                  </Circle>
                ))}
              </MapContainer>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {result.hotspots.length === 0 ? (
                <EmptyState
                  title="No historical hotspots along this corridor"
                  description="No published accident hotspots were found within the configured distance of this route."
                />
              ) : (
                result.hotspots.map((h) => (
                  <div key={h.hotspot_id} className="card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <AlertTriangle size={16} color="var(--color-danger)" />
                        {h.hotspot_name}
                      </strong>
                      <span className="badge badge-warning">
                        {h.corridor_status === 'on_route' ? 'On Route' : 'Near Route'} • {h.distance_from_route_meters}m
                      </span>
                    </div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)', marginTop: '6px' }}>
                      {h.road_or_junction} • Accidents: <strong>{h.total_accidents}</strong> • Fatalities:{' '}
                      <strong>{h.fatalities}</strong> • Injuries: <strong>{h.injuries}</strong>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
