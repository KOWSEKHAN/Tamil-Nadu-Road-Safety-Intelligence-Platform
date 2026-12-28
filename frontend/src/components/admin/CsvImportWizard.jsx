import { useState, useMemo } from 'react';
import { Upload, ArrowRight, ArrowLeft, CheckCircle2, AlertTriangle, FileSpreadsheet, Plus, Trash2, Undo2, Search } from 'lucide-react';
import { apiRequest } from '../../services/api';

const UPLOAD_COLUMNS = [
  'accident_id',
  'accident_date',
  'accident_time',
  'latitude',
  'longitude',
  'location_name',
  'road_name',
  'area_name',
  'police_station',
  'accident_severity',
  'collision_type',
  'vehicles_involved',
  'fatalities',
  'injuries',
  'road_condition',
  'lighting_condition',
  'weather_condition',
];

function parseCsvText(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.length > 0);
  if (lines.length === 0) return { headers: [], rows: [] };
  const splitLine = (line) => {
    const out = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        out.push(cur);
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur);
    return out;
  };
  const headers = splitLine(lines[0]).map((h) => h.trim());
  const rows = lines.slice(1).map((line, rowIdx) => {
    const vals = splitLine(line);
    const obj = { __rowKey: `r-${rowIdx}-${Date.now()}` };
    headers.forEach((h, i) => {
      obj[h] = vals[i] ?? '';
    });
    return obj;
  });
  return { headers, rows };
}

function normalizeDate(val) {
  if (!val) return '';
  const s = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const dmy = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) {
    return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
  }
  const d = new Date(s);
  if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  return s;
}

function normalizeSeverity(val) {
  if (!val) return '';
  const s = String(val).trim().toLowerCase();
  if (s.includes('fatal')) return 'Fatal';
  if (s.includes('grievous') || s.includes('severe')) return 'Grievous Injury';
  if (s.includes('minor') || s.includes('simple')) return 'Minor Injury';
  if (s.includes('non')) return 'Non-Injury';
  return String(val).trim();
}

// Explicit non-colliding canonical field getter (never maps record_id / city_id / import_id to accident_id)
function getCanonicalValue(row, field) {
  if (field === 'accident_id') {
    return row.external_accident_id ?? row.accident_id ?? '';
  }
  if (field === 'vehicles_involved') {
    return row.vehicles_involved ?? row.vehicle_count ?? '';
  }
  if (field === 'location_name') {
    return row.location_name ?? row.location_description ?? '';
  }
  return row[field] ?? '';
}

function validateDataset(rows) {
  const validRows = [];
  const errors = [];
  const invalidRowKeys = new Set();
  const seen = new Set();
  let duplicates = 0;

  rows.forEach((r, idx) => {
    const rowNum = idx + 1;
    const rowErrors = [];
    const dateVal = String(getCanonicalValue(r, 'accident_date')).trim();
    const sevVal = String(getCanonicalValue(r, 'accident_severity')).trim();
    const latRaw = getCanonicalValue(r, 'latitude');
    const lngRaw = getCanonicalValue(r, 'longitude');
    const extId = String(getCanonicalValue(r, 'accident_id')).trim();
    const timeVal = String(getCanonicalValue(r, 'accident_time')).trim();

    if (!dateVal || !/^\d{4}-\d{2}-\d{2}$/.test(dateVal)) {
      rowErrors.push({ row: rowNum, field: 'accident_date', issue: 'Missing or invalid date (expected YYYY-MM-DD)' });
    }
    if (!sevVal) {
      rowErrors.push({ row: rowNum, field: 'accident_severity', issue: 'Missing accident_severity' });
    }
    if (latRaw !== '' && latRaw !== undefined && latRaw !== null) {
      const lat = Number(latRaw);
      if (Number.isNaN(lat) || lat < -90 || lat > 90) {
        rowErrors.push({ row: rowNum, field: 'latitude', issue: 'Latitude must be between -90 and 90' });
      }
    }
    if (lngRaw !== '' && lngRaw !== undefined && lngRaw !== null) {
      const lng = Number(lngRaw);
      if (Number.isNaN(lng) || lng < -180 || lng > 180) {
        rowErrors.push({ row: rowNum, field: 'longitude', issue: 'Longitude must be between -180 and 180' });
      }
    }

    const dedupeKey = extId
      ? `id:${extId}`
      : `${dateVal}|${timeVal}|${latRaw}|${lngRaw}`;
    if (seen.has(dedupeKey)) {
      duplicates += 1;
      rowErrors.push({ row: rowNum, field: 'duplicate', issue: 'Duplicate record in uploaded file' });
    } else {
      seen.add(dedupeKey);
    }

    if (rowErrors.length > 0) {
      invalidRowKeys.add(r.__rowKey);
      errors.push(...rowErrors);
    } else {
      validRows.push(r);
    }
  });

  return { validRows, errors, invalidRowKeys, duplicates };
}

export function CsvImportWizard({ cities, onComplete }) {
  const [stage, setStage] = useState(1); // 1=LOAD, 2=TRANSFORM, 3=VERIFY, 4=UPLOAD
  const [cityId, setCityId] = useState(cities[0]?.city_id || '');
  const [fileInfo, setFileInfo] = useState(null);
  const [headers, setHeaders] = useState([]);
  const [rows, setRows] = useState([]);
  const [history, setHistory] = useState([]);
  const [modifiedCells, setModifiedCells] = useState(new Set());
  const [editingCell, setEditingCell] = useState(null); // { rowKey, col }
  const [editValue, setEditValue] = useState('');
  const [search, setSearch] = useState('');
  const [onlyInvalid, setOnlyInvalid] = useState(false);
  const [publishNow, setPublishNow] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [error, setError] = useState(null);

  const selectedCity = cities.find((c) => c.city_id === cityId);

  const validation = useMemo(() => validateDataset(rows), [rows]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (onlyInvalid && !validation.invalidRowKeys.has(r.__rowKey)) return false;
      if (!q) return true;
      return headers.some((h) => String(r[h] ?? '').toLowerCase().includes(q));
    });
  }, [rows, headers, search, onlyInvalid, validation.invalidRowKeys]);

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploadResult(null);
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseCsvText(String(reader.result || ''));
      if (parsed.headers.length === 0) {
        setError('CSV file appears empty or unreadable.');
        return;
      }
      setFileInfo({ name: file.name, size: file.size });
      setHeaders(parsed.headers);
      setRows(parsed.rows);
      setHistory([]);
      setModifiedCells(new Set());
      setSearch('');
      setOnlyInvalid(false);
    };
    reader.readAsText(file);
  }

  function pushHistory(prevRows) {
    setHistory((h) => [...h.slice(-14), prevRows]);
  }

  function handleUndo() {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setRows(prev);
  }

  function startEdit(rowKey, col, currentVal) {
    setEditingCell({ rowKey, col });
    setEditValue(String(currentVal ?? ''));
  }

  function commitEdit() {
    if (!editingCell) return;
    const { rowKey, col } = editingCell;
    const targetRow = rows.find((r) => r.__rowKey === rowKey);
    if (targetRow && String(targetRow[col] ?? '') !== editValue) {
      pushHistory(rows);
      setRows((prev) =>
        prev.map((r) => (r.__rowKey === rowKey ? { ...r, [col]: editValue } : r))
      );
      setModifiedCells((prev) => {
        const next = new Set(prev);
        next.add(`${rowKey}:${col}`);
        return next;
      });
    }
    setEditingCell(null);
  }

  function handleAddRow() {
    pushHistory(rows);
    const newRow = { __rowKey: `r-new-${Date.now()}` };
    headers.forEach((h) => {
      newRow[h] = '';
    });
    setRows((prev) => [newRow, ...prev]);
  }

  function handleDeleteRow(rowKey) {
    if (!window.confirm('Remove this temporary row from the import preview?')) return;
    pushHistory(rows);
    setRows((prev) => prev.filter((r) => r.__rowKey !== rowKey));
  }

  function applyBulkTransform(type) {
    pushHistory(rows);
    const newModified = new Set(modifiedCells);
    let nextRows = rows;

    if (type === 'removeEmpty') {
      nextRows = rows.filter((r) => headers.some((h) => String(r[h] ?? '').trim() !== ''));
    } else {
      nextRows = rows.map((r) => {
        const copy = { ...r };
        headers.forEach((h) => {
          const orig = String(copy[h] ?? '');
          let updated = orig;
          if (type === 'trim') updated = orig.trim();
          if (type === 'dates' && h.toLowerCase().includes('date')) updated = normalizeDate(orig);
          if (type === 'severity' && h.toLowerCase().includes('severity')) updated = normalizeSeverity(orig);
          if (updated !== orig) {
            copy[h] = updated;
            newModified.add(`${r.__rowKey}:${h}`);
          }
        });
        return copy;
      });
    }

    setRows(nextRows);
    setModifiedCells(newModified);
  }

  async function handleFinalUpload() {
    if (!cityId || validation.validRows.length === 0) return;
    setUploading(true);
    setError(null);
    try {
      const csvLines = [UPLOAD_COLUMNS.join(',')];
      for (const r of validation.validRows) {
        const line = UPLOAD_COLUMNS.map((c) => {
          const v = getCanonicalValue(r, c);
          return `"${String(v ?? '').replace(/"/g, '""')}"`;
        }).join(',');
        csvLines.push(line);
      }
      const blob = new Blob([csvLines.join('\n')], { type: 'text/csv' });
      const formData = new FormData();
      formData.append('city_id', cityId);
      formData.append('file', blob, fileInfo?.name || 'import.csv');

      const res = await apiRequest('/admin/datasets/upload', { method: 'POST', body: formData });
      if (publishNow && res.import_id) {
        await apiRequest(`/admin/datasets/${res.import_id}/publish`, {
          method: 'POST',
          body: JSON.stringify({ publish: true }),
        });
      }
      setUploadResult({ ...res, published: publishNow, district: selectedCity?.city_name });
      if (onComplete) onComplete();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }

  const stageLabels = ['1. LOAD', '2. TRANSFORM', '3. VERIFY & PREVIEW', '4. UPLOAD'];

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <FileSpreadsheet size={20} color="var(--color-primary)" />
        <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>CSV Dataset Import Workflow</h3>
      </div>

      {/* Stage progress indicator */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
        {stageLabels.map((lbl, idx) => {
          const active = stage === idx + 1;
          const done = stage > idx + 1;
          return (
            <div
              key={lbl}
              style={{
                padding: '8px 10px',
                textAlign: 'center',
                fontSize: '0.8rem',
                fontWeight: 700,
                borderRadius: 'var(--radius-sm)',
                background: active ? 'var(--color-primary)' : done ? 'var(--color-success-bg)' : 'var(--color-bg-light)',
                color: active ? '#fff' : done ? 'var(--color-success)' : 'var(--color-text-secondary)',
                border: '1px solid var(--color-border)',
              }}
            >
              {lbl}
            </div>
          );
        })}
      </div>

      {error && (
        <div style={{ padding: '10px', borderRadius: 'var(--radius-sm)', background: 'var(--color-danger-bg)', color: 'var(--color-danger)', fontSize: '0.86rem' }}>
          {error}
        </div>
      )}

      {/* STAGE 1: LOAD */}
      {stage === 1 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div className="grid-2">
            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Target District *</label>
              <select className="select" value={cityId} onChange={(e) => setCityId(e.target.value)}>
                {cities.map((c) => (
                  <option key={c.city_id} value={c.city_id}>{c.city_name}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Select CSV File *</label>
              <input type="file" accept=".csv" className="input" onChange={handleFileChange} />
            </div>
          </div>

          {fileInfo && (
            <>
              <div style={{ fontSize: '0.84rem', color: 'var(--color-text-secondary)' }}>
                Loaded: <strong>{fileInfo.name}</strong> ({(fileInfo.size / 1024).toFixed(1)} KB) • <strong>{rows.length}</strong> rows • <strong>{headers.length}</strong> columns
              </div>
              <div className="table-wrapper" style={{ maxHeight: '240px', overflow: 'auto' }}>
                <table style={{ fontSize: '0.78rem' }}>
                  <thead style={{ position: 'sticky', top: 0 }}>
                    <tr>
                      <th>#</th>
                      {headers.map((h) => <th key={h} style={{ whiteSpace: 'nowrap' }}>{h}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.slice(0, 5).map((r, i) => (
                      <tr key={r.__rowKey}>
                        <td>{i + 1}</td>
                        {headers.map((h) => (
                          <td key={h} style={{ whiteSpace: 'nowrap', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {r[h]}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => setStage(2)}>
                  Proceed to Spreadsheet Transform <ArrowRight size={15} />
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* STAGE 2: EXCEL-LIKE EDITABLE SPREADSHEET TRANSFORM */}
      {stage === 2 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {/* Validation summary counters */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '8px', fontSize: '0.82rem' }}>
            <div className="card" style={{ padding: '8px 12px' }}>Total Rows: <strong>{rows.length}</strong></div>
            <div className="card" style={{ padding: '8px 12px', borderTop: '3px solid var(--color-success)' }}>Valid: <strong>{validation.validRows.length}</strong></div>
            <button
              type="button"
              className="card"
              onClick={() => setOnlyInvalid((v) => !v)}
              style={{ padding: '8px 12px', borderTop: '3px solid var(--color-danger)', textAlign: 'left', cursor: 'pointer', background: onlyInvalid ? 'var(--color-danger-bg)' : undefined }}
            >
              Invalid: <strong>{validation.invalidRowKeys.size}</strong>
            </button>
            <div className="card" style={{ padding: '8px 12px', borderTop: '3px solid var(--color-primary)' }}>Modified Cells: <strong>{modifiedCells.size}</strong></div>
            <div className="card" style={{ padding: '8px 12px' }}>Columns: <strong>{headers.length}</strong></div>
          </div>

          {/* Compact transformation toolbar */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', background: 'var(--color-bg-light)', padding: '10px', borderRadius: 'var(--radius-sm)' }}>
            <div style={{ position: 'relative', width: '200px' }}>
              <Search size={14} color="var(--color-text-secondary)" style={{ position: 'absolute', left: '9px', top: '11px' }} />
              <input className="input" placeholder="Search rows..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ paddingLeft: '28px', padding: '6px 8px 6px 28px', fontSize: '0.82rem' }} />
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => applyBulkTransform('trim')}>Trim Whitespace</button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => applyBulkTransform('dates')}>Normalize Dates</button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => applyBulkTransform('severity')}>Normalize Severity</button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => applyBulkTransform('removeEmpty')}>Remove Empty Rows</button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleAddRow}><Plus size={13} /> Add Row</button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleUndo} disabled={history.length === 0}><Undo2 size={13} /> Undo</button>
          </div>

          <div style={{ fontSize: '0.78rem', color: 'var(--color-text-secondary)' }}>
            Click any cell to edit. Press <strong>Enter</strong> (or click outside) to save, <strong>Escape</strong> to cancel. Modified cells are highlighted in blue; invalid rows are highlighted in light red.
          </div>

          {/* Editable Spreadsheet Grid */}
          <div className="table-wrapper" style={{ maxHeight: '460px', overflow: 'auto', width: '100%' }}>
            <table style={{ fontSize: '0.76rem', borderCollapse: 'collapse' }}>
              <thead style={{ position: 'sticky', top: 0, zIndex: 3 }}>
                <tr>
                  <th style={{ position: 'sticky', left: 0, zIndex: 4, background: 'var(--color-bg-light)', minWidth: '42px' }}>#</th>
                  <th style={{ minWidth: '46px' }}>Del</th>
                  {headers.map((h) => (
                    <th key={h} style={{ whiteSpace: 'nowrap', borderRight: '1px solid var(--color-border)', padding: '6px 8px' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredRows.map((r, idx) => {
                  const isInvalid = validation.invalidRowKeys.has(r.__rowKey);
                  return (
                    <tr key={r.__rowKey} style={{ background: isInvalid ? '#FFF5F5' : undefined }}>
                      <td style={{ position: 'sticky', left: 0, zIndex: 2, background: isInvalid ? '#FBEAEA' : 'var(--color-bg-light)', fontWeight: 600, padding: '4px 8px' }}>
                        {idx + 1}
                      </td>
                      <td style={{ padding: '2px 6px' }}>
                        <button type="button" onClick={() => handleDeleteRow(r.__rowKey)} style={{ border: 'none', background: 'transparent', cursor: 'pointer' }} title="Delete row">
                          <Trash2 size={13} color="var(--color-danger)" />
                        </button>
                      </td>
                      {headers.map((h) => {
                        const isEditing = editingCell?.rowKey === r.__rowKey && editingCell?.col === h;
                        const isModified = modifiedCells.has(`${r.__rowKey}:${h}`);
                        return (
                          <td
                            key={h}
                            onClick={() => !isEditing && startEdit(r.__rowKey, h, r[h])}
                            style={{
                              padding: isEditing ? '0' : '4px 8px',
                              borderRight: '1px solid var(--color-border)',
                              whiteSpace: 'nowrap',
                              maxWidth: '200px',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              cursor: 'text',
                              background: isModified ? '#DCEEFF' : undefined,
                            }}
                            title={String(r[h] ?? '')}
                          >
                            {isEditing ? (
                              <input
                                autoFocus
                                value={editValue}
                                onChange={(e) => setEditValue(e.target.value)}
                                onBlur={commitEdit}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') commitEdit();
                                  if (e.key === 'Escape') setEditingCell(null);
                                }}
                                style={{ width: '100%', minWidth: '120px', padding: '4px 6px', fontSize: '0.76rem', border: '2px solid var(--color-primary)', outline: 'none' }}
                              />
                            ) : (
                              String(r[h] ?? '')
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setStage(1)}>
              <ArrowLeft size={15} /> Back to Load
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setStage(3)}>
              Verify & Preview ({validation.validRows.length} valid) <ArrowRight size={15} />
            </button>
          </div>
        </div>
      )}

      {/* STAGE 3: VERIFY & PREVIEW */}
      {stage === 3 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div className="grid-4">
            <div className="card" style={{ padding: '12px' }}><div style={{ fontSize: '0.78rem' }}>Total Rows</div><strong>{rows.length}</strong></div>
            <div className="card" style={{ padding: '12px', borderTop: '3px solid var(--color-success)' }}><div style={{ fontSize: '0.78rem' }}>Valid Rows</div><strong>{validation.validRows.length}</strong></div>
            <div className="card" style={{ padding: '12px', borderTop: '3px solid var(--color-danger)' }}><div style={{ fontSize: '0.78rem' }}>Validation Issues</div><strong>{validation.errors.length}</strong></div>
            <div className="card" style={{ padding: '12px', borderTop: '3px solid var(--color-warning)' }}><div style={{ fontSize: '0.78rem' }}>Duplicates</div><strong>{validation.duplicates}</strong></div>
          </div>

          {validation.errors.length > 0 && (
            <div className="table-wrapper" style={{ maxHeight: '220px' }}>
              <table>
                <thead>
                  <tr><th>Row</th><th>Field</th><th>Issue</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {validation.errors.slice(0, 100).map((err, i) => (
                    <tr key={i}>
                      <td>{err.row}</td>
                      <td><code>{err.field}</code></td>
                      <td>{err.issue}</td>
                      <td><span className="badge badge-danger"><AlertTriangle size={12} /> Error</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setStage(2)}>
              <ArrowLeft size={15} /> Back to Spreadsheet
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={validation.validRows.length === 0}
              onClick={() => setStage(4)}
            >
              Proceed to Upload ({validation.validRows.length} valid) <ArrowRight size={15} />
            </button>
          </div>
        </div>
      )}

      {/* STAGE 4: UPLOAD */}
      {stage === 4 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {uploadResult ? (
            <div style={{ padding: '14px', borderRadius: 'var(--radius-sm)', background: 'var(--color-success-bg)', color: 'var(--color-success)' }}>
              <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                <CheckCircle2 size={18} /> Import Complete — {uploadResult.district}
              </div>
              <div style={{ fontSize: '0.86rem', marginTop: '6px' }}>
                Batch ID: <code>{uploadResult.import_id}</code> • Inserted: <strong>{uploadResult.valid_rows}</strong> • Status: <strong>{uploadResult.published ? 'Published' : 'Validated (Unpublished)'}</strong>
              </div>
            </div>
          ) : (
            <>
              <div style={{ fontSize: '0.88rem', background: 'var(--color-bg-light)', padding: '12px', borderRadius: 'var(--radius-sm)' }}>
                Ready to import <strong>{validation.validRows.length}</strong> valid accident records into <strong>{selectedCity?.city_name}</strong>.
                <div style={{ marginTop: '8px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input type="checkbox" checked={publishNow} onChange={(e) => setPublishNow(e.target.checked)} />
                    Publish immediately so records appear on the district map & dashboard
                  </label>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setStage(3)}>
                  <ArrowLeft size={15} /> Back to Verify
                </button>
                <button type="button" className="btn btn-primary btn-sm" disabled={uploading} onClick={handleFinalUpload}>
                  <Upload size={15} /> {uploading ? 'Uploading...' : 'Confirm & Upload'}
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
