import { useState, useEffect } from 'react';
import { LogOut, Plus, Upload, CheckCircle, Play, Edit2, Trash2, Power, X } from 'lucide-react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import { useAuth } from '../../contexts/AuthContext';
import { apiRequest } from '../../services/api';
import { Header } from '../../components/layout/Header';
import { Footer } from '../../components/layout/Footer';
import { KpiCard } from '../../components/cards/KpiCard';
import { ErrorState, LoadingState } from '../../components/common/StateViews';
import { CsvImportWizard } from '../../components/admin/CsvImportWizard';
import { AccidentRecordWorkspace } from '../../components/admin/AccidentRecordWorkspace';
import { DataArchiveHistory } from '../../components/admin/DataArchiveHistory';
import { RoleBasedAdminDashboard } from '../../components/admin/RoleBasedAdminDashboard';
import { AdminLoginPage } from './AdminLoginPage';

function MapCoordinatePicker({ lat, lng, onPick }) {
  useMapEvents({
    click(e) {
      onPick(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
    },
  });
  return lat && lng ? <Marker position={[Number(lat), Number(lng)]} /> : null;
}

export function AdminPortalPage() {
  const { user, loading: authLoading, logout } = useAuth();
  const [tab, setTab] = useState('dashboard');
  const [dashboard, setDashboard] = useState(null);
  const [cities, setCities] = useState([]);
  const [datasets, setDatasets] = useState([]);
  const [users, setUsers] = useState([]);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  // City filters & modal
  const [citySearch, setCitySearch] = useState('');
  const [cityStatusFilter, setCityStatusFilter] = useState('');
  const [cityModalOpen, setCityModalOpen] = useState(false);
  const [editingCity, setEditingCity] = useState(null);
  const [cityForm, setCityForm] = useState({
    city_name: '',
    city_slug: '',
    district: '',
    state: 'Tamil Nadu',
    description: '',
    center_lat: '',
    center_lng: '',
    reporting_period: '',
    status: 'active',
  });

  // Accident records state
  const [accidents, setAccidents] = useState([]);
  const [accPage, setAccPage] = useState(1);
  const [accPagination, setAccPagination] = useState({ page: 1, total: 0, total_pages: 1 });
  const [accSearch, setAccSearch] = useState('');
  const [accCityFilter, setAccCityFilter] = useState('');
  const [accModalOpen, setAccModalOpen] = useState(false);
  const [editingAccident, setEditingAccident] = useState(null);
  const [accForm, setAccForm] = useState({
    city_id: '',
    accident_date: '',
    accident_time: '',
    latitude: '',
    longitude: '',
    location_name: '',
    road_name: '',
    junction: '',
    police_station: '',
    accident_severity: 'Minor Injury',
    collision_type: '',
    vehicles_involved: 1,
    fatalities: 0,
    injuries: 0,
    description: '',
    data_source: '',
  });

  // Dataset upload
  const [uploadCityId, setUploadCityId] = useState('');
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadResult, setUploadResult] = useState(null);

  async function loadAdminData() {
    try {
      const cityParams = new URLSearchParams();
      if (citySearch.trim()) cityParams.set('search', citySearch.trim());
      if (cityStatusFilter) cityParams.set('status', cityStatusFilter);

      const [dashRes, citiesRes, dsRes] = await Promise.all([
        apiRequest('/admin/dashboard'),
        apiRequest(`/admin/cities?${cityParams.toString()}`),
        apiRequest('/admin/datasets'),
      ]);
      setDashboard(dashRes);
      setCities(citiesRes.cities || []);
      setDatasets(dsRes.datasets || []);
      if (citiesRes.cities?.length > 0 && !uploadCityId) {
        setUploadCityId(citiesRes.cities[0].city_id);
      }
      if (user?.role_id === 'super_admin') {
        const usersRes = await apiRequest('/admin/users');
        setUsers(usersRes.users || []);
      }
    } catch (err) {
      setError(err.message);
    }
  }

  async function loadAccidents() {
    try {
      const params = new URLSearchParams({ page: String(accPage), limit: '15' });
      if (accSearch.trim()) params.set('search', accSearch.trim());
      if (accCityFilter) params.set('city_id', accCityFilter);
      const res = await apiRequest(`/admin/accidents?${params.toString()}`);
      setAccidents(res.records || []);
      setAccPagination(res.pagination || { page: 1, total: 0, total_pages: 1 });
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    if (user) loadAdminData();
  }, [user, citySearch, cityStatusFilter]);

  useEffect(() => {
    if (user && tab === 'accidents') loadAccidents();
  }, [user, tab, accPage, accSearch, accCityFilter]);

  if (authLoading) return <LoadingState message="Verifying session..." />;
  if (!user) return <AdminLoginPage />;

  function openNewCityModal() {
    setEditingCity(null);
    setCityForm({
      city_name: '',
      city_slug: '',
      district: '',
      state: 'Tamil Nadu',
      description: '',
      center_lat: '',
      center_lng: '',
      reporting_period: '',
      status: 'active',
    });
    setCityModalOpen(true);
  }

  function openEditCityModal(c) {
    setEditingCity(c);
    setCityForm({
      city_name: c.city_name || '',
      city_slug: c.city_slug || '',
      district: c.district || '',
      state: c.state || 'Tamil Nadu',
      description: c.description || '',
      center_lat: c.center_lat ?? '',
      center_lng: c.center_lng ?? '',
      reporting_period: c.reporting_period || '',
      status: c.status || 'active',
    });
    setCityModalOpen(true);
  }

  async function handleSaveCity(e) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      const payload = {
        ...cityForm,
        center_lat: cityForm.center_lat !== '' ? Number(cityForm.center_lat) : null,
        center_lng: cityForm.center_lng !== '' ? Number(cityForm.center_lng) : null,
      };
      if (editingCity) {
        await apiRequest(`/admin/cities/${editingCity.city_id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setMessage('City updated successfully.');
      } else {
        await apiRequest('/admin/cities', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setMessage('City created successfully.');
      }
      setCityModalOpen(false);
      loadAdminData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleToggleCityStatus(c) {
    setError(null);
    const nextStatus = c.status === 'active' ? 'inactive' : 'active';
    try {
      await apiRequest(`/admin/cities/${c.city_id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setMessage(`City ${c.city_name} set to ${nextStatus}.`);
      loadAdminData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeleteCity(c) {
    if (!window.confirm(`Delete city "${c.city_name}"? Cities with linked records cannot be deleted.`)) return;
    setError(null);
    try {
      await apiRequest(`/admin/cities/${c.city_id}`, { method: 'DELETE' });
      setMessage(`City "${c.city_name}" deleted.`);
      loadAdminData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleClearCityData(c) {
    const typed = window.prompt(
      `Clear All Data for ${c.city_name}?\n\nThis permanently clears operational accident records, hotspots, and dataset imports for ${c.city_name}. The city registry and City Admin account will remain.\n\nType "${c.city_name}" to confirm:`
    );
    if (typed === null) return;
    if (typed.trim() !== c.city_name) {
      setError(`Confirmation cancelled: typed name did not match "${c.city_name}".`);
      return;
    }
    setError(null);
    setMessage(null);
    try {
      const res = await apiRequest(`/admin/cities/${c.city_id}/data`, { method: 'DELETE' });
      setMessage(
        `Cleared operational data for ${c.city_name}: ${res.deleted_counts.accident_records} accidents, ${res.deleted_counts.accident_hotspots} hotspots, ${res.deleted_counts.dataset_imports} imports.`
      );
      loadAdminData();
    } catch (err) {
      setError(err.message);
    }
  }

  function openNewAccidentModal() {
    setEditingAccident(null);
    setAccForm({
      city_id: cities[0]?.city_id || '',
      accident_date: new Date().toISOString().slice(0, 10),
      accident_time: '',
      latitude: '',
      longitude: '',
      location_name: '',
      road_name: '',
      junction: '',
      police_station: '',
      accident_severity: 'Minor Injury',
      collision_type: '',
      vehicles_involved: 1,
      fatalities: 0,
      injuries: 0,
      description: '',
      data_source: '',
    });
    setAccModalOpen(true);
  }

  function openEditAccidentModal(r) {
    setEditingAccident(r);
    setAccForm({
      city_id: r.city_id,
      accident_date: r.accident_date || '',
      accident_time: r.accident_time || '',
      latitude: r.latitude ?? '',
      longitude: r.longitude ?? '',
      location_name: r.location_name || '',
      road_name: r.road_name || '',
      junction: r.junction || '',
      police_station: r.police_station || '',
      accident_severity: r.accident_severity || 'Minor Injury',
      collision_type: r.collision_type || '',
      vehicles_involved: r.vehicles_involved ?? 1,
      fatalities: r.fatalities ?? 0,
      injuries: r.injuries ?? 0,
      description: r.description || '',
      data_source: r.data_source || '',
    });
    setAccModalOpen(true);
  }

  async function handleSaveAccident(e) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      if (editingAccident) {
        await apiRequest(`/admin/accidents/${editingAccident.record_id}`, {
          method: 'PUT',
          body: JSON.stringify(accForm),
        });
        setMessage('Accident record updated.');
      } else {
        await apiRequest('/admin/accidents', {
          method: 'POST',
          body: JSON.stringify(accForm),
        });
        setMessage('Accident record created.');
      }
      setAccModalOpen(false);
      loadAccidents();
      loadAdminData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeleteAccident(r) {
    if (!window.confirm(`Delete accident record on ${r.accident_date} (${r.road_name || r.location_name || r.record_id})?`)) return;
    setError(null);
    try {
      await apiRequest(`/admin/accidents/${r.record_id}`, { method: 'DELETE' });
      setMessage('Accident record deleted.');
      loadAccidents();
      loadAdminData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleUploadDataset(e) {
    e.preventDefault();
    if (!uploadFile || !uploadCityId) return;
    setError(null);
    setMessage(null);
    const formData = new FormData();
    formData.append('city_id', uploadCityId);
    formData.append('file', uploadFile);
    try {
      const res = await apiRequest('/admin/datasets/upload', { method: 'POST', body: formData });
      setUploadResult(res);
      setMessage(`Uploaded ${res.valid_rows} valid rows (${res.invalid_rows} invalid).`);
      loadAdminData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handlePublishDataset(datasetId, publish) {
    setError(null);
    try {
      await apiRequest(`/admin/datasets/${datasetId}/publish`, {
        method: 'POST',
        body: JSON.stringify({ publish }),
      });
      setMessage(publish ? 'Dataset published.' : 'Dataset withheld.');
      loadAdminData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAnalyzeHotspots(cityId) {
    setError(null);
    try {
      const res = await apiRequest('/admin/hotspots/analyze', {
        method: 'POST',
        body: JSON.stringify({ city_id: cityId, min_accidents: 3 }),
      });
      setMessage(`Hotspot analysis complete: ${res.generated_count} candidate hotspots generated.`);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="app-shell">
      <Header showBackToCities />

      <div style={{ width: '100%', minWidth: 0, padding: '20px 28px 40px', flex: 1 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {['dashboard', 'cities', 'accidents', 'datasets', ...(user.role_id === 'super_admin' ? ['users', 'archives'] : [])].map((t) => (
              <button
                key={t}
                type="button"
                className={`btn btn-sm ${tab === t ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setTab(t)}
                style={{ textTransform: 'capitalize' }}
              >
                {t === 'archives' ? 'Data Archive History' : t}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ fontSize: '0.84rem', color: 'var(--color-text-secondary)' }}>
              {user.full_name} ({user.role_id})
            </span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={logout}>
              <LogOut size={15} /> Sign Out
            </button>
          </div>
        </div>

        {error && <div style={{ marginBottom: '16px' }}><ErrorState message={error} /></div>}
        {message && (
          <div className="card" style={{ marginBottom: '16px', background: 'var(--color-success-bg)', borderColor: 'var(--color-success)', color: 'var(--color-success)' }}>
            {message}
          </div>
        )}

        {tab === 'dashboard' && (
          <RoleBasedAdminDashboard dashboard={dashboard} onNavigate={setTab} />
        )}

        {tab === 'cities' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="card" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', flex: 1 }}>
                <input
                  className="input"
                  placeholder="Search cities..."
                  value={citySearch}
                  onChange={(e) => setCitySearch(e.target.value)}
                  style={{ maxWidth: '240px' }}
                />
                <select className="select" value={cityStatusFilter} onChange={(e) => setCityStatusFilter(e.target.value)} style={{ maxWidth: '180px' }}>
                  <option value="">All Statuses</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
              {user.role_id === 'super_admin' && (
                <button type="button" className="btn btn-primary btn-sm" onClick={openNewCityModal}>
                  <Plus size={15} /> Add City
                </button>
              )}
            </div>

            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>City</th>
                    <th>District</th>
                    <th>State</th>
                    <th>Slug</th>
                    <th>Status</th>
                    <th>Accidents</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {cities.map((c) => (
                    <tr key={c.city_id}>
                      <td><strong>{c.city_name}</strong></td>
                      <td>{c.district || '—'}</td>
                      <td>{c.state}</td>
                      <td><code>{c.city_slug}</code></td>
                      <td>
                        <span className={`badge ${c.status === 'active' ? 'badge-success' : 'badge-warning'}`}>
                          {c.status}
                        </span>
                      </td>
                      <td>{c.accident_count ?? 0}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEditCityModal(c)} title="Edit">
                            <Edit2 size={13} />
                          </button>
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleToggleCityStatus(c)} title="Activate / Deactivate">
                            <Power size={13} />
                          </button>
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleAnalyzeHotspots(c.city_id)} title="Run Hotspot Analysis">
                            <Play size={13} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleClearCityData(c)}
                            title="Archive and Delete All Operational Data (preserves city & admin)"
                            style={{ color: 'var(--color-danger)', fontSize: '0.76rem' }}
                          >
                            Delete All Data
                          </button>
                          {user.role_id === 'super_admin' && (
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleDeleteCity(c)} title="Delete City">
                              <Trash2 size={13} color="var(--color-danger)" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'accidents' && (
          <AccidentRecordWorkspace cities={cities} onDataChange={loadAdminData} />
        )}

        {tab === 'datasets' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <CsvImportWizard cities={cities} onComplete={loadAdminData} />

            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>File</th>
                    <th>City</th>
                    <th>Valid / Total</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {datasets.map((d) => (
                    <tr key={d.import_id}>
                      <td>{d.file_name}</td>
                      <td>{d.city_name}</td>
                      <td>{d.valid_rows} / {d.total_rows}</td>
                      <td><span className="badge badge-primary">{d.status}</span></td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => handlePublishDataset(d.import_id, !d.is_published)}>
                            <CheckCircle size={14} />
                            {d.is_published ? 'Withhold' : 'Publish'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={async () => {
                              try {
                                const token = localStorage.getItem('rsi_token');
                                const resp = await fetch(`/api/v1/admin/datasets/${d.import_id}/export`, {
                                  headers: { Authorization: `Bearer ${token}` },
                                });
                                if (!resp.ok) throw new Error('Download failed');
                                const blob = await resp.blob();
                                const url = URL.createObjectURL(blob);
                                const a = document.createElement('a');
                                a.href = url;
                                a.download = `${d.city_name.toLowerCase()}_${d.file_name}`;
                                a.click();
                                URL.revokeObjectURL(url);
                              } catch (err) {
                                setError(err.message);
                              }
                            }}
                          >
                            Download CSV
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'users' && user.role_id === 'super_admin' && (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.user_id}>
                    <td>{u.full_name}</td>
                    <td>{u.email}</td>
                    <td><span className="badge badge-primary">{u.role_name}</span></td>
                    <td>{u.is_active ? 'Active' : 'Inactive'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'archives' && user.role_id === 'super_admin' && (
          <DataArchiveHistory cities={cities} />
        )}
      </div>

      {/* City Add/Edit Modal */}
      {cityModalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(24,50,71,0.45)', zIndex: 1300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div className="card" style={{ width: '100%', maxWidth: '580px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>{editingCity ? 'Edit City' : 'Add New City'}</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setCityModalOpen(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleSaveCity} className="grid-2">
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>City Name *</label>
                <input className="input" value={cityForm.city_name} onChange={(e) => setCityForm({ ...cityForm, city_name: e.target.value })} required />
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>City Slug</label>
                <input className="input" value={cityForm.city_slug} onChange={(e) => setCityForm({ ...cityForm, city_slug: e.target.value })} disabled={!!editingCity} />
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>District</label>
                <input className="input" value={cityForm.district} onChange={(e) => setCityForm({ ...cityForm, district: e.target.value })} />
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>State *</label>
                <input className="input" value={cityForm.state} onChange={(e) => setCityForm({ ...cityForm, state: e.target.value })} required />
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Centre Latitude</label>
                <input className="input" value={cityForm.center_lat} onChange={(e) => setCityForm({ ...cityForm, center_lat: e.target.value })} />
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Centre Longitude</label>
                <input className="input" value={cityForm.center_lng} onChange={(e) => setCityForm({ ...cityForm, center_lng: e.target.value })} />
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Reporting Period</label>
                <input className="input" value={cityForm.reporting_period} onChange={(e) => setCityForm({ ...cityForm, reporting_period: e.target.value })} />
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Status</label>
                <select className="select" value={cityForm.status} onChange={(e) => setCityForm({ ...cityForm, status: e.target.value })}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
              <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '8px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setCityModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save City</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Accident Add/Edit Modal with Map Picker */}
      {accModalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(24,50,71,0.45)', zIndex: 1300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div className="card" style={{ width: '100%', maxWidth: '720px', maxHeight: '92vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>{editingAccident ? 'Edit Accident Record' : 'Add Accident Record'}</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setAccModalOpen(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleSaveAccident} className="grid-3">
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>City *</label>
                <select className="select" value={accForm.city_id} onChange={(e) => setAccForm({ ...accForm, city_id: e.target.value })} required disabled={!!editingAccident}>
                  {cities.map((c) => <option key={c.city_id} value={c.city_id}>{c.city_name}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Date *</label>
                <input type="date" className="input" value={accForm.accident_date} onChange={(e) => setAccForm({ ...accForm, accident_date: e.target.value })} required />
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Time</label>
                <input type="time" className="input" value={accForm.accident_time} onChange={(e) => setAccForm({ ...accForm, accident_time: e.target.value })} />
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Severity *</label>
                <select className="select" value={accForm.accident_severity} onChange={(e) => setAccForm({ ...accForm, accident_severity: e.target.value })} required>
                  <option value="Fatal">Fatal</option>
                  <option value="Grievous Injury">Grievous Injury</option>
                  <option value="Minor Injury">Minor Injury</option>
                  <option value="Non-Injury">Non-Injury</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Road Name</label>
                <input className="input" value={accForm.road_name} onChange={(e) => setAccForm({ ...accForm, road_name: e.target.value })} />
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Location / Junction</label>
                <input className="input" value={accForm.location_name} onChange={(e) => setAccForm({ ...accForm, location_name: e.target.value })} />
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Vehicles Involved</label>
                <input type="number" min="0" className="input" value={accForm.vehicles_involved} onChange={(e) => setAccForm({ ...accForm, vehicles_involved: e.target.value })} />
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Fatalities</label>
                <input type="number" min="0" className="input" value={accForm.fatalities} onChange={(e) => setAccForm({ ...accForm, fatalities: e.target.value })} />
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Injuries</label>
                <input type="number" min="0" className="input" value={accForm.injuries} onChange={(e) => setAccForm({ ...accForm, injuries: e.target.value })} />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Click on Map to Select Coordinates (Lat: {accForm.latitude || '—'}, Lng: {accForm.longitude || '—'})</label>
                <div style={{ height: '200px', borderRadius: 'var(--radius-sm)', overflow: 'hidden', border: '1px solid var(--color-border)', marginTop: '4px' }}>
                  <MapContainer center={[11.0168, 76.9558]} zoom={12} style={{ height: '100%', width: '100%' }}>
                    <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                    <MapCoordinatePicker
                      lat={accForm.latitude}
                      lng={accForm.longitude}
                      onPick={(lat, lng) => setAccForm((f) => ({ ...f, latitude: lat, longitude: lng }))}
                    />
                  </MapContainer>
                </div>
              </div>
              <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '8px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setAccModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Record</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
