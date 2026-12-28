import { AlertCircle, Inbox, Loader2 } from 'lucide-react';

export function LoadingState({ message = 'Loading data...' }) {
  return (
    <div
      className="card"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '48px 20px',
        gap: '12px',
        color: 'var(--color-text-secondary)',
      }}
    >
      <Loader2 size={28} />
      <span>{message}</span>
    </div>
  );
}

export function EmptyState({ title = 'No records available', description }) {
  return (
    <div
      className="card"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '48px 20px',
        textAlign: 'center',
        gap: '8px',
      }}
    >
      <Inbox size={32} color="var(--color-text-secondary)" />
      <h3 style={{ fontSize: '1.05rem', fontWeight: 600 }}>{title}</h3>
      {description && (
        <p style={{ fontSize: '0.88rem', color: 'var(--color-text-secondary)', maxWidth: '460px' }}>
          {description}
        </p>
      )}
    </div>
  );
}

export function ErrorState({ message }) {
  return (
    <div
      className="card"
      style={{
        borderColor: 'var(--color-danger)',
        background: 'var(--color-danger-bg)',
        color: 'var(--color-danger)',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
      }}
    >
      <AlertCircle size={20} />
      <span>{message}</span>
    </div>
  );
}
