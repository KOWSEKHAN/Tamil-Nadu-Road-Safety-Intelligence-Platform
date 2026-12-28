import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, MapPin, Search, Edit2, Save, X } from 'lucide-react';
import { useCity } from '../contexts/CityContext';
import { useAuth } from '../contexts/AuthContext';
import { apiRequest } from '../services/api';
import { fetchDistrictHotspots } from '../services/accidentDataService';
import { LoadingState, EmptyState, ErrorState } from '../components/common/StateViews';

export function AccidentHotspotsPage() {
  const { city } = useCity();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [hotspots, setHotspots] = useState([]);
  const [search, setSearch] = useState('');
  const [risk, setRisk] = useState('');
  const [sort, setSort] = useState('desc');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // City Admin inline description editing state
  const [editingId, setEditingId] = useState(null);
  const [draftDesc, setDraftDesc] = useState('');
  const [savingId, setSavingId] = useState(null);
  const [saveMessage, setSaveMessage] = useState(null);

  const canEditDescription =
    user?.role_id === 'city_admin' &&
    Boolean(user?.city_permissions?.some((p) => p.city_id === city?.city_id && p.can_edit));

  useEffect(() => {
    if (!city) return;
    setLoading(true);
    setError(null);
    fetchDistrictHotspots(city, { search, risk, sort })
      .then((res) => setHotspots(res.hotspots || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [city, search, risk, sort]);

  function startEdit(h) {
    setEditingId(h.hotspot_id);
    setDraftDesc(h.description || '');
    setSaveMessage(null);
    setError(null);
  }

  async function saveDescription(hotspotId) {
    setSavingId(hotspotId);
    setError(null);
    setSaveMessage(null);
    try {
      const res = await apiRequest(`/admin/hotspots/${hotspotId}/description`, {
        method: 'PATCH',
        body: JSON.stringify({ description: draftDesc }),
      });
      setHotspots((prev) =>
        prev.map((h) => (h.hotspot_id === hotspotId ? { ...h, description: res.hotspot.description } : h))
      );
      setEditingId(null);
      setSaveMessage('Hotspot description updated.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingId(null);
    }
  }

  const badgeClass = (level) => {
    if (level === 'critical' || level === 'high') return 'badge-danger';
    if (level === 'moderate') return 'badge-warning';
    return 'badge-primary';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="card">
        <h2 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '12px' }}>
          {city.city_name} — Identified Accident Hotspots
        </h2>
        <div className="grid-3">
          <div style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--color-text-secondary)' }} />
            <input
              className="input"
              placeholder="Search hotspot or road..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: '36px' }}
            />
          </div>
          <select className="select" value={risk} onChange={(e) => setRisk(e.target.value)}>
            <option value="">All Risk Classifications</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="moderate">Moderate</option>
            <option value="low">Low</option>
          </select>
          <select className="select" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="desc">Sort: Highest Accident Count</option>
            <option value="asc">Sort: Lowest Accident Count</option>
          </select>
        </div>
      </div>

      {saveMessage && (
        <div className="card" style={{ padding: '10px 14px', background: 'var(--color-success-bg)', borderColor: 'var(--color-success)', color: 'var(--color-success)', fontSize: '0.88rem' }}>
          {saveMessage}
        </div>
      )}
      {loading && <LoadingState message="Loading identified hotspots..." />}
      {error && <ErrorState message={error} />}
      {!loading && !error && hotspots.length === 0 && (
        <EmptyState
          title="No published hotspots found"
          description="Hotspots appear here after spatial analysis is run for this city."
        />
      )}

      {!loading && !error && hotspots.length > 0 && (
        <div className="grid-3">
          {hotspots.map((h) => {
            const isEditing = editingId === h.hotspot_id;
            return (
              <div key={h.hotspot_id} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '12px' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                    <h3 style={{ fontSize: '1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <AlertTriangle size={16} color="var(--color-danger)" />
                      {h.hotspot_name}
                    </h3>
                    <span className={`badge ${badgeClass(h.risk_classification)}`}>
                      {h.risk_classification.toUpperCase()}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)', marginTop: '4px' }}>
                    {h.road_or_junction}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--color-text-secondary)', marginTop: '4px' }}>
                    Lat: {h.center_lat}, Lng: {h.center_lng} • Status: {h.approval_status || 'approved'}
                  </div>

                  {/* Description Display / City Admin Inline Editor */}
                  <div style={{ marginTop: '10px', padding: '10px', background: 'var(--color-bg-light)', borderRadius: 'var(--radius-sm)' }}>
                    {isEditing ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <textarea
                          rows={3}
                          maxLength={2000}
                          className="input"
                          value={draftDesc}
                          onChange={(e) => setDraftDesc(e.target.value)}
                          placeholder="Describe observed accident characteristics and safety concerns..."
                        />
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px' }}>
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditingId(null)}>
                            <X size={13} /> Cancel
                          </button>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={savingId === h.hotspot_id}
                            onClick={() => saveDescription(h.hotspot_id)}
                          >
                            <Save size={13} /> {savingId === h.hotspot_id ? 'Saving...' : 'Save'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <p style={{ fontSize: '0.84rem', color: h.description ? 'var(--color-text-main)' : 'var(--color-text-secondary)', margin: 0 }}>
                          {h.description || 'Description not added yet.'}
                        </p>
                        {canEditDescription && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            style={{ alignSelf: 'flex-start', padding: '4px 10px', fontSize: '0.78rem' }}
                            onClick={() => startEdit(h)}
                          >
                            <Edit2 size={12} /> Edit Description
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '10px', fontSize: '0.84rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <span>Accidents: <strong>{h.total_accidents}</strong></span>
                    <span>Fatalities: <strong>{h.fatalities}</strong></span>
                    <span>Injuries: <strong>{h.injuries}</strong></span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ width: '100%' }}
                    onClick={() => navigate(`/city/${city.city_slug}`)}
                  >
                    <MapPin size={14} />
                    View on Map
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
