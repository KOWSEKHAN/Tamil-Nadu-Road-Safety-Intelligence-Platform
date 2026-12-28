import { useState, useEffect, useCallback } from 'react';
import { Plus, RefreshCw, RotateCcw, Edit2, Trash2, Eye, X, Search } from 'lucide-react';
import { apiRequest } from '../../services/api';
import { ErrorState, EmptyState, LoadingState } from '../common/StateViews';

const EMPTY_FORM = {
  city_id: '',
  // Section A — Essential (mandatory)
  accident_date: '',
  accident_time: '',
  latitude: '',
  longitude: '',
  location_name: '',
  road_name: '',
  accident_category: '',
  accident_severity: '',
  // Section B — Casualty & Injury (optional)
  fatalities: '',
  grievous_injuries: '',
  minor_injuries: '',
  other_injuries: '',
  // Section C — Road & Environmental (optional)
  road_type: '',
  road_surface: '',
  road_condition: '',
  junction_type: '',
  weather_condition: '',
  lighting_condition: '',
  traffic_condition: '',
  speed_limit: '',
  // Section D — Vehicle & Contributing Factors (optional)
  vehicle_type: '',
  vehicles_involved: '',
  contributing_factors: '',
  collision_type: '',
  pedestrian_involved: '',
  hit_and_run: '',
  // Section E — Data Source & Verification (optional)
  source_name: '',
  source_reference: '',
  verification_status: 'pending',
};

const valOrDash = (v) => (v === null || v === undefined || v === '' ? '—' : v);

export function AccidentRecordWorkspace({ cities, onDataChange }) {
  const [selectedCityId, setSelectedCityId] = useState(cities[0]?.city_id || '');
  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState({ total_records: 0, latest_record_date: null });
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, total_pages: 1 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);

  // Filters
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [severity, setSeverity] = useState('');
  const [verificationStatus, setVerificationStatus] = useState('');

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [viewRecord, setViewRecord] = useState(null);
  const [editingRecord, setEditingRecord] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);

  const selectedCity = cities.find((c) => c.city_id === selectedCityId);

  useEffect(() => {
    if (!selectedCityId && cities.length > 0) {
      setSelectedCityId(cities[0].city_id);
    }
  }, [cities, selectedCityId]);

  const fetchRecords = useCallback(async () => {
    if (!selectedCityId) return;
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        city_id: selectedCityId,
        page: String(page),
        limit: '20',
      });
      if (search.trim()) params.set('search', search.trim());
      if (dateFrom) params.set('date_from', dateFrom);
      if (dateTo) params.set('date_to', dateTo);
      if (severity) params.set('severity', severity);
      if (verificationStatus) params.set('verification_status', verificationStatus);

      const res = await apiRequest(`/admin/accidents?${params.toString()}`);
      setRecords(res.records || []);
      setSummary(res.summary || { total_records: 0, latest_record_date: null });
      setPagination(res.pagination || { page: 1, limit: 20, total: 0, total_pages: 1 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [selectedCityId, page, search, dateFrom, dateTo, severity, verificationStatus]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  function resetFilters() {
    setSearch('');
    setDateFrom('');
    setDateTo('');
    setSeverity('');
    setVerificationStatus('');
    setPage(1);
  }

  function openAddModal() {
    setEditingRecord(null);
    setFormError(null);
    setForm({ ...EMPTY_FORM, city_id: selectedCityId });
    setModalOpen(true);
  }

  function openEditModal(r) {
    setEditingRecord(r);
    setFormError(null);
    setForm({
      ...EMPTY_FORM,
      city_id: r.city_id,
      accident_date: r.accident_date || '',
      accident_time: r.accident_time || '',
      latitude: r.latitude ?? '',
      longitude: r.longitude ?? '',
      location_name: r.location_name || '',
      road_name: r.road_name || '',
      accident_category: r.accident_category || '',
      accident_severity: r.accident_severity || '',
      fatalities: r.fatalities ?? '',
      grievous_injuries: r.grievous_injuries ?? '',
      minor_injuries: r.minor_injuries ?? '',
      other_injuries: r.other_injuries ?? '',
      road_type: r.road_type || '',
      road_surface: r.road_surface || '',
      road_condition: r.road_condition || '',
      junction_type: r.junction_type || '',
      weather_condition: r.weather_condition || '',
      lighting_condition: r.lighting_condition || '',
      traffic_condition: r.traffic_condition || '',
      speed_limit: r.speed_limit ?? '',
      vehicle_type: r.vehicle_type || '',
      vehicles_involved: r.vehicles_involved ?? '',
      contributing_factors: r.contributing_factors || '',
      collision_type: r.collision_type || '',
      pedestrian_involved: r.pedestrian_involved === 1 ? 'true' : r.pedestrian_involved === 0 ? 'false' : '',
      hit_and_run: r.hit_and_run === 1 ? 'true' : r.hit_and_run === 0 ? 'false' : '',
      source_name: r.data_source || '',
      source_reference: r.source_reference || '',
      verification_status: r.verification_status || 'pending',
    });
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setFormError(null);
    setMessage(null);

    // Mandatory Section A validation
    if (!form.accident_date) return setFormError('Accident Date is required (Section A).');
    if (!form.accident_time) return setFormError('Accident Time is required (Section A).');
    if (form.latitude === '' || Number.isNaN(Number(form.latitude))) return setFormError('Valid Latitude is required (Section A).');
    if (form.longitude === '' || Number.isNaN(Number(form.longitude))) return setFormError('Valid Longitude is required (Section A).');
    if (!form.location_name.trim()) return setFormError('Location Description is required (Section A).');
    if (!form.accident_category.trim()) return setFormError('Accident Category is required (Section A).');
    if (!form.accident_severity) return setFormError('Accident Severity is required (Section A).');

    setSaving(true);
    try {
      const payload = { ...form, data_source: form.source_name || null };
      if (editingRecord) {
        await apiRequest(`/admin/accidents/${editingRecord.record_id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setMessage('Accident record updated.');
      } else {
        await apiRequest('/admin/accidents', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setMessage('Accident record saved. Latest record is shown at the top.');
      }
      setModalOpen(false);
      setPage(1);
      await fetchRecords();
      if (onDataChange) onDataChange();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(r) {
    if (!window.confirm(`Delete accident record ${r.record_id.slice(0, 8)} on ${r.accident_date}?`)) return;
    setError(null);
    try {
      await apiRequest(`/admin/accidents/${r.record_id}`, { method: 'DELETE' });
      setMessage('Accident record deleted.');
      await fetchRecords();
      if (onDataChange) onDataChange();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '100%' }}>
      {/* Top Header Area */}
      <div className="card" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '14px' }}>
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-text-main)' }}>
            Accident Record Management
          </h2>
          <p style={{ fontSize: '0.86rem', color: 'var(--color-text-secondary)' }}>
            Manage district-wise road accident records across all 5 canonical schema categories.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            className="select"
            value={selectedCityId}
            onChange={(e) => { setSelectedCityId(e.target.value); setPage(1); }}
            style={{ width: '220px' }}
            aria-label="Select district"
          >
            {cities.map((c) => (
              <option key={c.city_id} value={c.city_id}>{c.city_name}</option>
            ))}
          </select>

          <button type="button" className="btn btn-primary" onClick={openAddModal} disabled={!selectedCityId}>
            <Plus size={16} /> Add Record
          </button>
        </div>
      </div>

      {/* District Summary Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
        <div className="card" style={{ padding: '12px 16px' }}>
          <div style={{ fontSize: '0.76rem', color: 'var(--color-text-secondary)', fontWeight: 600 }}>SELECTED DISTRICT</div>
          <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--color-primary)' }}>{selectedCity?.city_name || '—'}</div>
        </div>
        <div className="card" style={{ padding: '12px 16px' }}>
          <div style={{ fontSize: '0.76rem', color: 'var(--color-text-secondary)', fontWeight: 600 }}>TOTAL RECORDS</div>
          <div style={{ fontSize: '1.1rem', fontWeight: 700 }}>{summary.total_records ?? 0}</div>
        </div>
        <div className="card" style={{ padding: '12px 16px' }}>
          <div style={{ fontSize: '0.76rem', color: 'var(--color-text-secondary)', fontWeight: 600 }}>MATCHING FILTERS</div>
          <div style={{ fontSize: '1.1rem', fontWeight: 700 }}>{pagination.total ?? 0}</div>
        </div>
        <div className="card" style={{ padding: '12px 16px' }}>
          <div style={{ fontSize: '0.76rem', color: 'var(--color-text-secondary)', fontWeight: 600 }}>LATEST ACCIDENT DATE</div>
          <div style={{ fontSize: '1.1rem', fontWeight: 700 }}>{valOrDash(summary.latest_record_date)}</div>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="card" style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center', padding: '12px 16px' }}>
        <div style={{ position: 'relative', flex: '1 1 200px' }}>
          <Search size={15} color="var(--color-text-secondary)" style={{ position: 'absolute', left: '10px', top: '12px' }} />
          <input
            className="input"
            placeholder="Search ID, road, location..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            style={{ paddingLeft: '32px' }}
          />
        </div>
        <input type="date" className="input" style={{ width: '150px' }} value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1); }} aria-label="Date from" />
        <input type="date" className="input" style={{ width: '150px' }} value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1); }} aria-label="Date to" />
        <select className="select" style={{ width: '150px' }} value={severity} onChange={(e) => { setSeverity(e.target.value); setPage(1); }}>
          <option value="">All Severities</option>
          <option value="Fatal">Fatal</option>
          <option value="Grievous Injury">Grievous Injury</option>
          <option value="Minor Injury">Minor Injury</option>
          <option value="Non-Injury">Non-Injury</option>
        </select>
        <select className="select" style={{ width: '150px' }} value={verificationStatus} onChange={(e) => { setVerificationStatus(e.target.value); setPage(1); }}>
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="verified">Verified</option>
          <option value="rejected">Rejected</option>
        </select>
        <button type="button" className="btn btn-secondary btn-sm" onClick={resetFilters} title="Clear filters"><RotateCcw size={14} /></button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={fetchRecords} title="Refresh records"><RefreshCw size={14} /></button>
      </div>

      {error && <ErrorState message={error} />}
      {message && (
        <div className="card" style={{ padding: '10px 14px', background: 'var(--color-success-bg)', borderColor: 'var(--color-success)', color: 'var(--color-success)', fontSize: '0.88rem' }}>
          {message}
        </div>
      )}

      {/* Excel-Style Data Grid */}
      {loading ? (
        <LoadingState message="Loading district accident records..." />
      ) : records.length === 0 ? (
        <EmptyState
          title={`No accident records for ${selectedCity?.city_name || 'this district'}`}
          description="Click '+ Add Record' to enter a record manually or use the Datasets tab to import a CSV."
        />
      ) : (
        <>
          <div className="table-wrapper" style={{ maxHeight: '520px', overflow: 'auto' }}>
            <table style={{ fontSize: '0.83rem' }}>
              <thead style={{ position: 'sticky', top: 0, zIndex: 2 }}>
                <tr>
                  <th>Record ID</th>
                  <th>Accident Date</th>
                  <th>Time</th>
                  <th>Location</th>
                  <th>Road Name</th>
                  <th>Category</th>
                  <th>Severity</th>
                  <th>Fatalities</th>
                  <th>Grievous</th>
                  <th>Latitude</th>
                  <th>Longitude</th>
                  <th>Status</th>
                  <th>Created At</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r.record_id}>
                    <td><code>{r.record_id.slice(0, 8)}</code></td>
                    <td style={{ whiteSpace: 'nowrap' }}>{valOrDash(r.accident_date)}</td>
                    <td>{valOrDash(r.accident_time)}</td>
                    <td>{valOrDash(r.location_name)}</td>
                    <td>{valOrDash(r.road_name)}</td>
                    <td>{valOrDash(r.accident_category)}</td>
                    <td><span className="badge badge-primary">{valOrDash(r.accident_severity)}</span></td>
                    <td>{valOrDash(r.fatalities)}</td>
                    <td>{valOrDash(r.grievous_injuries)}</td>
                    <td>{valOrDash(r.latitude)}</td>
                    <td>{valOrDash(r.longitude)}</td>
                    <td><span className="badge badge-warning">{valOrDash(r.verification_status)}</span></td>
                    <td style={{ whiteSpace: 'nowrap' }}>{valOrDash(r.created_at)}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '4px' }}>
                        <button type="button" className="btn btn-secondary btn-sm" style={{ padding: '4px 6px' }} onClick={() => setViewRecord(r)} title="View Details"><Eye size={13} /></button>
                        <button type="button" className="btn btn-secondary btn-sm" style={{ padding: '4px 6px' }} onClick={() => openEditModal(r)} title="Edit"><Edit2 size={13} /></button>
                        <button type="button" className="btn btn-secondary btn-sm" style={{ padding: '4px 6px' }} onClick={() => handleDelete(r)} title="Delete"><Trash2 size={13} color="var(--color-danger)" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.84rem', color: 'var(--color-text-secondary)' }}>
              Page {pagination.page} of {Math.max(1, pagination.total_pages)} ({pagination.total} records • sorted newest first)
            </span>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="button" className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
              <button type="button" className="btn btn-secondary btn-sm" disabled={page >= pagination.total_pages} onClick={() => setPage((p) => p + 1)}>Next</button>
            </div>
          </div>
        </>
      )}

      {/* View Details Modal */}
      {viewRecord && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(24,50,71,0.45)', zIndex: 1300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div className="card" style={{ width: '100%', maxWidth: '760px', maxHeight: '88vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Accident Record Details</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setViewRecord(null)}><X size={16} /></button>
            </div>
            <div className="grid-3" style={{ fontSize: '0.84rem' }}>
              {Object.entries(viewRecord).map(([k, v]) => (
                <div key={k} style={{ padding: '6px 8px', background: 'var(--color-bg-light)', borderRadius: 'var(--radius-sm)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--color-text-secondary)', fontWeight: 600 }}>{k}</div>
                  <div>{valOrDash(v)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Record Modal (5 Canonical Sections) */}
      {modalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(24,50,71,0.45)', zIndex: 1300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div className="card" style={{ width: '100%', maxWidth: '980px', maxHeight: '92vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>
                  {editingRecord ? 'Edit Accident Record' : `Add Accident Record — ${selectedCity?.city_name || ''}`}
                </h3>
                <div style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)' }}>
                  Only Section A fields marked * are mandatory. Sections B–E are optional and remain NULL if blank.
                </div>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setModalOpen(false)}><X size={16} /></button>
            </div>

            {formError && <div style={{ marginBottom: '12px' }}><ErrorState message={formError} /></div>}

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {/* SECTION A — ESSENTIAL (MANDATORY) */}
              <div style={{ border: '1px solid var(--color-primary)', borderRadius: 'var(--radius-sm)', padding: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <strong style={{ color: 'var(--color-primary)' }}>Section A — Essential Accident Information</strong>
                  <span className="badge badge-danger">Mandatory</span>
                </div>
                <div className="grid-3">
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: 600 }}>Accident Date *</label>
                    <input type="date" className="input" value={form.accident_date} onChange={(e) => setForm({ ...form, accident_date: e.target.value })} required />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: 600 }}>Accident Time *</label>
                    <input type="time" className="input" value={form.accident_time} onChange={(e) => setForm({ ...form, accident_time: e.target.value })} required />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: 600 }}>Accident Severity *</label>
                    <select className="select" value={form.accident_severity} onChange={(e) => setForm({ ...form, accident_severity: e.target.value })} required>
                      <option value="">Select severity...</option>
                      <option value="Fatal">Fatal</option>
                      <option value="Grievous Injury">Grievous Injury</option>
                      <option value="Minor Injury">Minor Injury</option>
                      <option value="Non-Injury">Non-Injury</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: 600 }}>Latitude *</label>
                    <input type="number" step="any" className="input" value={form.latitude} onChange={(e) => setForm({ ...form, latitude: e.target.value })} required />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: 600 }}>Longitude *</label>
                    <input type="number" step="any" className="input" value={form.longitude} onChange={(e) => setForm({ ...form, longitude: e.target.value })} required />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: 600 }}>Accident Category *</label>
                    <input className="input" placeholder="e.g., Motor Vehicle" value={form.accident_category} onChange={(e) => setForm({ ...form, accident_category: e.target.value })} required />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: 600 }}>Location Description *</label>
                    <input className="input" value={form.location_name} onChange={(e) => setForm({ ...form, location_name: e.target.value })} required />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: 600 }}>Road Name</label>
                    <input className="input" value={form.road_name} onChange={(e) => setForm({ ...form, road_name: e.target.value })} />
                  </div>
                </div>
              </div>

              {/* SECTION B — CASUALTY & INJURY (OPTIONAL) */}
              <div style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', padding: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <strong>Section B — Casualty and Injury Information</strong>
                  <span className="badge badge-primary">Optional</span>
                </div>
                <div className="grid-4">
                  {[
                    ['fatalities', 'Fatalities'],
                    ['grievous_injuries', 'Grievous Injuries'],
                    ['minor_injuries', 'Minor Injuries'],
                    ['other_injuries', 'Other Injuries'],
                  ].map(([key, label]) => (
                    <div key={key}>
                      <label style={{ fontSize: '0.78rem', fontWeight: 600 }}>{label}</label>
                      <input type="number" min="0" className="input" value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
                    </div>
                  ))}
                </div>
              </div>

              {/* SECTION C — ROAD & ENVIRONMENTAL (OPTIONAL) */}
              <div style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', padding: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <strong>Section C — Road and Environmental Conditions</strong>
                  <span className="badge badge-primary">Optional</span>
                </div>
                <div className="grid-4">
                  {[
                    ['road_type', 'Road Type'],
                    ['road_surface', 'Road Surface'],
                    ['road_condition', 'Road Condition'],
                    ['junction_type', 'Junction Type'],
                    ['weather_condition', 'Weather Condition'],
                    ['lighting_condition', 'Lighting Condition'],
                    ['traffic_condition', 'Traffic Condition'],
                  ].map(([key, label]) => (
                    <div key={key}>
                      <label style={{ fontSize: '0.78rem', fontWeight: 600 }}>{label}</label>
                      <input className="input" value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
                    </div>
                  ))}
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: 600 }}>Speed Limit (km/h)</label>
                    <input type="number" min="0" className="input" value={form.speed_limit} onChange={(e) => setForm({ ...form, speed_limit: e.target.value })} />
                  </div>
                </div>
              </div>

              {/* SECTION D — VEHICLE & CONTRIBUTING FACTORS (OPTIONAL) */}
              <div style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', padding: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <strong>Section D — Vehicle and Contributing-Factor Information</strong>
                  <span className="badge badge-primary">Optional</span>
                </div>
                <div className="grid-3">
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: 600 }}>Vehicle Type</label>
                    <input className="input" value={form.vehicle_type} onChange={(e) => setForm({ ...form, vehicle_type: e.target.value })} />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: 600 }}>Vehicle Count</label>
                    <input type="number" min="0" className="input" value={form.vehicles_involved} onChange={(e) => setForm({ ...form, vehicles_involved: e.target.value })} />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: 600 }}>Collision Type</label>
                    <input className="input" value={form.collision_type} onChange={(e) => setForm({ ...form, collision_type: e.target.value })} />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: 600 }}>Contributing Factors</label>
                    <input className="input" placeholder="Comma-separated" value={form.contributing_factors} onChange={(e) => setForm({ ...form, contributing_factors: e.target.value })} />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: 600 }}>Pedestrian Involved</label>
                    <select className="select" value={form.pedestrian_involved} onChange={(e) => setForm({ ...form, pedestrian_involved: e.target.value })}>
                      <option value="">Unknown / Unreported</option>
                      <option value="true">Yes</option>
                      <option value="false">No</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: 600 }}>Hit and Run</label>
                    <select className="select" value={form.hit_and_run} onChange={(e) => setForm({ ...form, hit_and_run: e.target.value })}>
                      <option value="">Unknown / Unreported</option>
                      <option value="true">Yes</option>
                      <option value="false">No</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* SECTION E — DATA SOURCE & VERIFICATION (OPTIONAL) */}
              <div style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', padding: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <strong>Section E — Data Source and Verification</strong>
                  <span className="badge badge-primary">Optional</span>
                </div>
                <div className="grid-3">
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: 600 }}>Source Name</label>
                    <input className="input" value={form.source_name} onChange={(e) => setForm({ ...form, source_name: e.target.value })} />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: 600 }}>Source Reference</label>
                    <input className="input" value={form.source_reference} onChange={(e) => setForm({ ...form, source_reference: e.target.value })} />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: 600 }}>Verification Status</label>
                    <select className="select" value={form.verification_status} onChange={(e) => setForm({ ...form, verification_status: e.target.value })}>
                      <option value="pending">Pending</option>
                      <option value="verified">Verified</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
