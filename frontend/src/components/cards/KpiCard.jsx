export function KpiCard({ label, value, subtitle, accent = 'var(--color-primary)' }) {
  return (
    <div className="card" style={{ borderTop: `3px solid ${accent}` }}>
      <div style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
        {label}
      </div>
      <div style={{ fontSize: '1.75rem', fontWeight: 700, marginTop: '6px', color: 'var(--color-text-main)' }}>
        {value ?? '—'}
      </div>
      {subtitle && (
        <div style={{ fontSize: '0.78rem', color: 'var(--color-text-secondary)', marginTop: '4px' }}>
          {subtitle}
        </div>
      )}
    </div>
  );
}
