import { Link, Navigate, useSearchParams } from 'react-router';
import { useQueue } from '../hooks/useAdmin.js';
import { useFilters } from '../hooks/useFilters.js';
import { EmptyState, ErrorState, Loading } from '../components/States.jsx';
import Pagination from '../components/Pagination.jsx';
import { PropertyStatus } from '../components/StatusPill.jsx';
import { CATEGORY_LABELS, ROLE_LABELS, label } from '../config/labels.js';
import { formatPriceShort, isOverdue, waitingTime } from '../utils/format.js';

// The moderation queue: SUBMITTED and UNDER_REVIEW listings, OLDEST FIRST
// (FR-061). Oldest first is fair to listers (first come, first served) and
// keeps the "within one working day" target visible.
export default function ModerationPage() {
  const [filters, setFilters] = useFilters({ status: '' });
  const { data, isPending, error, refetch, isPlaceholderData } = useQueue({ status: filters.status, page: filters.page });

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Moderation queue</h1>
          <p className="muted">Oldest first. Aim to decide within one working day.</p>
        </div>
        {data?.properties?.length > 0 && (
          <Link className="btn btn--primary" to="/moderation/next">
            Review the oldest
          </Link>
        )}
      </header>

      <div className="toolbar" role="group" aria-label="Filter by status">
        {[
          ['', 'All waiting'],
          ['submitted', 'Not started'],
          ['under_review', 'Under review'],
        ].map(([value, text]) => (
          <button
            key={value}
            className={`chip ${filters.status === value ? 'is-active' : ''}`}
            aria-pressed={filters.status === value}
            onClick={() => setFilters({ status: value })}
          >
            {text}
          </button>
        ))}
      </div>

      {isPending ? (
        <Loading />
      ) : error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : !data.properties.length ? (
        <EmptyState title="Queue is empty">Nothing is waiting for review. Nice work.</EmptyState>
      ) : (
        <>
          <div className={`table-wrap ${isPlaceholderData ? 'is-stale' : ''}`}>
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Waiting</th>
                  <th scope="col">Listing</th>
                  <th scope="col">Listed by</th>
                  <th scope="col">Price</th>
                  <th scope="col">Status</th>
                  <th scope="col">
                    <span className="sr-only">Action</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.properties.map((p) => {
                  const since = p.moderation?.submittedAt;
                  return (
                    <tr key={p.id}>
                      <td className={isOverdue(since) ? 'overdue' : ''}>
                        {waitingTime(since)}
                        {isOverdue(since) && <span className="sr-only"> (overdue)</span>}
                      </td>
                      <td>
                        <Link to={`/properties/${p.id}`} className="strong">
                          {p.title}
                        </Link>
                        <div className="muted small">
                          {p.reference} · {label(CATEGORY_LABELS, p.category)} · {p.location?.locality}, {p.location?.city}
                        </div>
                      </td>
                      <td>
                        {p.listedBy?.name}
                        <div className="muted small">{label(ROLE_LABELS, p.listedBy?.role)}</div>
                      </td>
                      <td>{formatPriceShort(p.price)}</td>
                      <td>
                        <PropertyStatus status={p.status} />
                      </td>
                      <td>
                        <Link className="btn btn--outline btn--small" to={`/properties/${p.id}`}>
                          Review
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination page={filters.page} totalPages={data.meta.totalPages} onChange={(page) => setFilters({ page })} />
        </>
      )}
    </>
  );
}

// /moderation/next?after=<id>: open the oldest waiting listing. "after" skips
// the one just decided, in case it is still in the queue (e.g. "start review"
// keeps it there as under_review).
export function ModerationNext() {
  const [params] = useSearchParams();
  const after = params.get('after');
  const { data, isFetching, error, refetch } = useQueue({ page: 1, limit: 2 }, { staleTime: 0, refetchOnMount: 'always' });

  // Wait for FRESH data, not a cached copy: another moderator may have taken
  // the listing we would otherwise jump to.
  if (isFetching) return <Loading label="Finding the next listing…" />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  const next = data.properties.find((p) => p.id !== after);
  return next ? (
    <Navigate to={`/properties/${next.id}`} replace state={{ fromQueue: true }} />
  ) : (
    <EmptyState title="Queue is empty">There is nothing else waiting for review.</EmptyState>
  );
}
