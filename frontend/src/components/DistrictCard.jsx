import { MapPin, ArrowRight } from 'lucide-react';

export function DistrictCard({ item, isSelected, onSelect }) {
  const hasRecords = Number(item.published_accidents || 0) > 0;

  return (
    <div
      className="card district-card"
      onClick={() => onSelect(item)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') onSelect(item);
      }}
      style={{
        borderColor: isSelected ? 'var(--color-primary)' : undefined,
      }}
    >
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
            <MapPin size={17} color="var(--color-primary)" />
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>{item.city_name}</h3>
          </div>
          <span className={`badge ${hasRecords ? 'badge-primary' : 'badge-warning'}`}>
            {hasRecords ? 'Active Data' : 'No Data Yet'}
          </span>
        </div>

        {hasRecords ? (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '12px', fontSize: '0.8rem' }}>
            <div style={{ background: 'var(--color-bg-light)', padding: '8px', borderRadius: 'var(--radius-sm)' }}>
              <div style={{ color: 'var(--color-text-secondary)' }}>Published Records</div>
              <strong style={{ fontSize: '0.98rem' }}>{item.published_accidents.toLocaleString()}</strong>
            </div>
            <div style={{ background: 'var(--color-bg-light)', padding: '8px', borderRadius: 'var(--radius-sm)' }}>
              <div style={{ color: 'var(--color-text-secondary)' }}>Hotspots</div>
              <strong style={{ fontSize: '0.98rem' }}>{item.published_hotspots ?? 0}</strong>
            </div>
          </div>
        ) : (
          <p style={{ marginTop: '12px', fontSize: '0.82rem', color: 'var(--color-text-secondary)' }}>
            No verified accident records available yet.
          </p>
        )}
      </div>

      <div
        style={{
          borderTop: '1px solid var(--color-border)',
          paddingTop: '10px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: '0.8rem',
        }}
      >
        <span style={{ color: 'var(--color-text-secondary)' }}>Tamil Nadu District</span>
        <span style={{ color: 'var(--color-primary)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          VIEW CITY <ArrowRight size={14} />
        </span>
      </div>
    </div>
  );
}
