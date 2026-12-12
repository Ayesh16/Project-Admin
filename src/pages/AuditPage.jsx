import { useAudit } from '../hooks/useAdmin.js';
import { useFilters } from '../hooks/useFilters.js';
import { EmptyState, ErrorState, Loading } from '../components/States.jsx';
import Pagination from '../components/Pagination.jsx';
import AuditLine from '../components/AuditLine.jsx';
import { ACTION_LABELS } from '../config/labels.js';

// Who did what, when, and why (FR-068). Read-only by design: an audit log
// that staff could edit would prove nothing.
const ACTION_FILTERS = [
  ['', 'Everything'],
  ['property.', 'All listing decisions'],
  ['user.', 'All user changes'],
  ...Object.entries(ACTION_LABELS).map(([value, text]) => [value, `… ${text}`]),
];

export default function AuditPage() {
  const [filters, setFilters] = useFilters({ action: '' });
  const { data, isPending, error, refetch, isPlaceholderData } = useAudit({ action: filters.action, page: filters.page });

  return (
    <>
      <header className="page-head">
        <h1>Audit log</h1>
      </header>
      <div className="toolbar">
        <label htmlFor="action">Show</label>
        <select id="action" value={filters.action} onChange={(e) => setFilters({ action: e.target.value })}>
          {ACTION_FILTERS.map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </select>
      </div>

      {isPending ? (
        <Loading />
      ) : error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : !data.entries.length ? (
        <EmptyState title="Nothing logged">No staff actions match this filter.</EmptyState>
      ) : (
        <>
          <ul className={`card list ${isPlaceholderData ? 'is-stale' : ''}`}>
            {data.entries.map((entry) => (
              <li key={entry.id}>
                <AuditLine entry={entry} />
              </li>
            ))}
          </ul>
          <Pagination page={filters.page} totalPages={data.meta.totalPages} onChange={(page) => setFilters({ page })} />
        </>
      )}
    </>
  );
}
