import { Link } from 'react-router';
import { useReports } from '../hooks/useAdmin.js';
import { useFilters } from '../hooks/useFilters.js';
import { EmptyState, ErrorState, Loading } from '../components/States.jsx';
import Pagination from '../components/Pagination.jsx';
import { PropertyStatus, UserStatus } from '../components/StatusPill.jsx';
import { REPORT_REASON_LABELS, ROLE_LABELS, label } from '../config/labels.js';
import { formatDateTime, isOverdue, waitingTime } from '../utils/format.js';

const STATUS_TABS = [
  ['open', 'Open'],
  ['actioned', 'Action taken'],
  ['dismissed', 'Dismissed'],
];
const TYPE_TABS = [
  ['', 'Everything'],
  ['Property', 'Listings'],
  ['User', 'Users'],
];

// The URL of one case: /reports/property/<id> or /reports/user/<id>.
export const caseLink = (c) => `/reports/${c.targetType === 'Property' ? 'property' : 'user'}/${c.targetId}`;

// Reports and complaints (FR-066). One row per reported listing or user, not
// per report, so five reports about one listing are one decision. Open cases
// show fraud first, then the longest-waiting.
export default function ReportsPage() {
  const [filters, setFilters] = useFilters({ status: 'open', targetType: '' });
  const { data, isPending, error, refetch, isPlaceholderData } = useReports({
    status: filters.status,
    targetType: filters.targetType || undefined,
    page: filters.page,
  });
  const open = filters.status === 'open';

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Reports</h1>
          <p className="muted">What buyers and listers have reported. Fraud first, then oldest first.</p>
        </div>
      </header>

      <div className="toolbar" role="group" aria-label="Filter by status">
        {STATUS_TABS.map(([value, text]) => (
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
      <div className="toolbar" role="group" aria-label="Filter by what was reported">
        {TYPE_TABS.map(([value, text]) => (
          <button
            key={value}
            className={`chip ${filters.targetType === value ? 'is-active' : ''}`}
            aria-pressed={filters.targetType === value}
            onClick={() => setFilters({ targetType: value })}
          >
            {text}
          </button>
        ))}
      </div>

      {isPending ? (
        <Loading />
      ) : error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : !data.cases.length ? (
        <EmptyState title={open ? 'No open reports' : 'Nothing here yet'}>
          {open ? 'Nobody has reported anything that is waiting for review.' : 'Resolved reports will appear here.'}
        </EmptyState>
      ) : (
        <>
          <div className={`table-wrap ${isPlaceholderData ? 'is-stale' : ''}`}>
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">{open ? 'Waiting' : 'Resolved'}</th>
                  <th scope="col">Reported</th>
                  <th scope="col">Reports</th>
                  <th scope="col">Reasons</th>
                  <th scope="col">
                    <span className="sr-only">Action</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.cases.map((c) => (
                  <tr key={`${c.targetType}-${c.targetId}`}>
                    {open ? (
                      <td className={isOverdue(c.firstReportedAt) ? 'overdue' : ''}>
                        {waitingTime(c.firstReportedAt)}
                        {isOverdue(c.firstReportedAt) && <span className="sr-only"> (overdue)</span>}
                      </td>
                    ) : (
                      <td>{formatDateTime(c.resolvedAt)}</td>
                    )}
                    <td>
                      <Target c={c} />
                    </td>
                    <td>{c.count}</td>
                    <td>
                      <ul className="reasons">
                        {c.reasons.map((r) => (
                          <li key={r} className={r === 'fraud' ? 'reason--urgent' : ''}>
                            {label(REPORT_REASON_LABELS, r)}
                          </li>
                        ))}
                      </ul>
                    </td>
                    <td>
                      <Link className="btn btn--outline btn--small" to={caseLink(c)}>
                        {open ? 'Review' : 'View'}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={filters.page} totalPages={data.meta.totalPages} onChange={(page) => setFilters({ page })} />
        </>
      )}
    </>
  );
}

function Target({ c }) {
  const t = c.target;
  if (!t) return <span className="muted">No longer exists</span>;
  if (c.targetType === 'Property') {
    return (
      <>
        <Link to={caseLink(c)} className="strong">
          {t.title}
        </Link>
        <div className="muted small">
          Listing {t.reference} · {t.location?.locality}, {t.location?.city} · <PropertyStatus status={t.status} />
        </div>
      </>
    );
  }
  return (
    <>
      <Link to={caseLink(c)} className="strong">
        {t.name}
      </Link>
      <div className="muted small">
        {label(ROLE_LABELS, t.role)} account · <UserStatus status={t.status} />
      </div>
    </>
  );
}
