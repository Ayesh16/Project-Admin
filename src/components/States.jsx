import { Link } from 'react-router';

// Every screen that loads data has three extra states besides "here is the
// data": loading, failed and empty. Shared components keep them consistent.

export function Loading({ label = 'Loading…' }) {
  return (
    <div className="state" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className="state state--error" role="alert">
      <p>{error?.message ?? 'Something went wrong.'}</p>
      {onRetry && (
        <button className="btn btn--outline" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, children, action }) {
  return (
    <div className="state state--empty">
      <h2>{title}</h2>
      {children && <p className="muted">{children}</p>}
      {action && (
        <Link className="btn btn--primary" to={action.to}>
          {action.label}
        </Link>
      )}
    </div>
  );
}
