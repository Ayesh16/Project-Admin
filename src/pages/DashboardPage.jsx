import { Link } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';
import { useStats } from '../hooks/useAdmin.js';
import { ErrorState, Loading } from '../components/States.jsx';
import AuditLine from '../components/AuditLine.jsx';
import { PROPERTY_STATUS_LABELS, ROLE_LABELS, label } from '../config/labels.js';
import { isOverdue, waitingTime } from '../utils/format.js';

function Stat({ value, title, to, tone }) {
  const body = (
    <>
      <span className="stat__value">{value ?? 0}</span>
      <span className="stat__title">{title}</span>
    </>
  );
  return to ? (
    <Link className={`stat card ${tone ? `stat--${tone}` : ''}`} to={to}>
      {body}
    </Link>
  ) : (
    <div className="stat card">{body}</div>
  );
}

// The server sends only the sections this user's role may see, so the page
// simply renders whatever arrived.
export default function DashboardPage() {
  const { user } = useAuth();
  const { data, isPending, error, refetch } = useStats();

  if (isPending) return <Loading />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  const { listings, reports, users, recentActions } = data;
  const s = listings?.byStatus ?? {};
  const waiting = (s.submitted ?? 0) + (s.under_review ?? 0);

  return (
    <>
      <header className="page-head">
        <h1>Dashboard</h1>
        <p className="muted">Signed in as {user.name}</p>
      </header>

      {listings && (
        <section aria-labelledby="listings-h">
          <h2 id="listings-h">Listings</h2>
          <div className="stats">
            <Stat value={waiting} title="Waiting for review" to="/moderation" tone={waiting ? 'warn' : undefined} />
            <Stat value={s.approved} title="Live" to="/properties?status=approved" />
            <Stat value={s.changes_requested} title="Back with the lister" to="/properties?status=changes_requested" />
            <Stat value={s.paused} title="Paused" to="/properties?status=paused" />
          </div>
          {listings.oldestWaitingSince && (
            <p className={isOverdue(listings.oldestWaitingSince) ? 'alert alert--warn' : 'muted'}>
              The oldest listing has waited {waitingTime(listings.oldestWaitingSince)}.
              {isOverdue(listings.oldestWaitingSince) && ' That is over the one-working-day target.'}{' '}
              <Link to="/moderation/next">Review it now →</Link>
            </p>
          )}
          <details className="muted">
            <summary>Every status</summary>
            <ul className="inline-list">
              {Object.entries(s).map(([status, count]) => (
                <li key={status}>
                  <Link to={`/properties?status=${status}`}>{label(PROPERTY_STATUS_LABELS, status)}</Link>: {count}
                </li>
              ))}
            </ul>
          </details>
        </section>
      )}

      {reports && (
        <section aria-labelledby="reports-h">
          <h2 id="reports-h">Reports</h2>
          <div className="stats">
            <Stat value={reports.openCases} title="Listings and users reported" to="/reports" tone={reports.openCases ? 'warn' : undefined} />
            <Stat value={reports.open} title="Open reports" to="/reports" />
          </div>
          {reports.oldestOpenSince && (
            <p className={isOverdue(reports.oldestOpenSince) ? 'alert alert--warn' : 'muted'}>
              The oldest open report has waited {waitingTime(reports.oldestOpenSince)}. <Link to="/reports">Review reports →</Link>
            </p>
          )}
        </section>
      )}

      {users && (
        <section aria-labelledby="users-h">
          <h2 id="users-h">Users</h2>
          <div className="stats">
            <Stat value={users.newThisWeek} title="Joined this week" to="/users" />
            <Stat value={users.suspended} title="Suspended" to="/users?status=suspended" tone={users.suspended ? 'bad' : undefined} />
            {['buyer', 'owner', 'agent'].map((role) => (
              <Stat key={role} value={users.byRole[role]} title={`${label(ROLE_LABELS, role)}s`} to={`/users?role=${role}`} />
            ))}
          </div>
        </section>
      )}

      {recentActions && (
        <section aria-labelledby="recent-h">
          <h2 id="recent-h">Recent staff actions</h2>
          {recentActions.length ? (
            <ul className="card list">
              {recentActions.map((entry) => (
                <li key={entry.id}>
                  <AuditLine entry={entry} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">Nothing yet.</p>
          )}
          <Link to="/audit">Full audit log →</Link>
        </section>
      )}
    </>
  );
}
