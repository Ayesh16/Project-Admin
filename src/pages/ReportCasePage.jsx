import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';
import { useReportCase, useResolveReports } from '../hooks/useAdmin.js';
import { EmptyState, ErrorState, Loading } from '../components/States.jsx';
import Field, { FormError } from '../components/Field.jsx';
import { PropertyStatus, UserStatus } from '../components/StatusPill.jsx';
import {
  PERMISSIONS, REPORT_OUTCOMES, REPORT_REASON_LABELS, REPORT_STATUS_LABELS, ROLE_LABELS, label,
} from '../config/labels.js';
import { formatDate, formatDateTime } from '../utils/format.js';

// Everything reported about one listing or user, and the decision on the open
// reports. The decision itself (pausing a listing, suspending an account) is
// made on the listing or user screen; here the moderator records the outcome,
// which tells each reporter and goes into the audit log.
export default function ReportCasePage() {
  const { targetType, targetId } = useParams();
  const { data, isPending, error, refetch } = useReportCase(targetType, targetId);
  const [outcome, setOutcome] = useState(null); // { resolved, outcome } or 'conflict'

  if (isPending) return <Loading />;
  if (error?.status === 404 || error?.status === 400) {
    return <EmptyState title="No reports found">Nothing has been reported about this. <Link to="/reports">Back to reports</Link></EmptyState>;
  }
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  const open = data.reports.filter((r) => r.status === 'open');
  const resolved = data.reports.filter((r) => r.status !== 'open');
  const isListing = data.targetType === 'Property';

  return (
    <>
      <p>
        <Link to="/reports">← Reports</Link>
      </p>
      <header className="page-head">
        <div>
          <h1>{isListing ? (data.target?.title ?? 'Deleted listing') : (data.target?.name ?? 'Deleted user')}</h1>
          <p className="muted">
            {data.openCount} open report{data.openCount === 1 ? '' : 's'} · {data.reports.length} in total
          </p>
        </div>
      </header>

      <div className="review">
        <div>
          <section aria-labelledby="open-h">
            <h2 id="open-h">Open reports</h2>
            {open.length ? <ReportList reports={open} /> : <p className="muted">None. Everything here has been resolved.</p>}
          </section>
          {resolved.length > 0 && (
            <section aria-labelledby="resolved-h">
              <h2 id="resolved-h">Resolved earlier</h2>
              <ReportList reports={resolved} />
            </section>
          )}
        </div>

        <div>
          {/* Kept here, not in the panel: once resolved, the case reloads with
              no open reports and the panel goes away. */}
          {outcome === 'conflict' && (
            <div className="alert alert--error" role="alert">
              These reports were just resolved by someone else. The page now shows the latest.
            </div>
          )}
          {outcome?.resolved && (
            <div className="alert alert--success" role="status">
              <p>
                Resolved {outcome.resolved} report{outcome.resolved === 1 ? '' : 's'} as{' '}
                <strong>{label(REPORT_STATUS_LABELS, outcome.outcome).toLowerCase()}</strong>. Each reporter has been told.
              </p>
              <p><Link className="btn btn--primary btn--small" to="/reports">Back to reports</Link></p>
            </div>
          )}
          {isListing ? <ListingCard listing={data.target} /> : <UserCard user={data.target} />}
          {data.openCount > 0 && <ResolvePanel key={data.openCount} data={data} onSettled={setOutcome} />}
        </div>
      </div>
    </>
  );
}

function ReportList({ reports }) {
  return (
    <ul className="card list">
      {reports.map((r) => (
        <li key={r.id} className="report-item">
          <p>
            <strong className={r.reason === 'fraud' ? 'reason--urgent' : ''}>{label(REPORT_REASON_LABELS, r.reason)}</strong>{' '}
            <span className="muted">
              · {r.reference} · {r.reporter ? `${r.reporter.name} (${label(ROLE_LABELS, r.reporter.role)})` : 'Deleted user'} ·{' '}
              {formatDateTime(r.createdAt)}
            </span>
          </p>
          {r.details && <blockquote>{r.details}</blockquote>}
          {r.enquiryMessage && (
            <div className="small">
              <p className="muted">
                Their enquiry {r.enquiryReference} about listing {r.propertyReference}:
              </p>
              <blockquote>{r.enquiryMessage}</blockquote>
            </div>
          )}
          {r.resolution && (
            <p className="small">
              <span className={`pill pill--report-${r.status}`}>{label(REPORT_STATUS_LABELS, r.status)}</span>{' '}
              <span className="muted">
                by {r.resolution.by?.name ?? 'a former staff member'}, {formatDateTime(r.resolution.at)}:
              </span>{' '}
              {r.resolution.note}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}

function ListingCard({ listing }) {
  const { can } = useAuth();
  if (!listing) return <section className="card panel"><p className="muted">This listing no longer exists.</p></section>;
  return (
    <section className="card panel" aria-labelledby="target-h">
      <h2 id="target-h">The listing</h2>
      <dl className="details">
        <div className="details__row"><dt>Reference</dt><dd>{listing.reference}</dd></div>
        <div className="details__row"><dt>Status</dt><dd><PropertyStatus status={listing.status} />{listing.pausedBy === 'admin' && ' (by staff)'}</dd></div>
        <div className="details__row"><dt>Location</dt><dd>{listing.location?.locality}, {listing.location?.city}</dd></div>
        <div className="details__row">
          <dt>Listed by</dt>
          <dd>{listing.listedBy ? `${listing.listedBy.name} (${label(ROLE_LABELS, listing.listedBy.role)})` : '—'}</dd>
        </div>
      </dl>
      {can(PERMISSIONS.MODERATION_REVIEW) && (
        <p>
          <Link className="btn btn--outline btn--small" to={`/properties/${listing.id}`}>
            Open the listing to pause or remove it →
          </Link>
        </p>
      )}
    </section>
  );
}

function UserCard({ user }) {
  const { can } = useAuth();
  if (!user) return <section className="card panel"><p className="muted">This account no longer exists.</p></section>;
  return (
    <section className="card panel" aria-labelledby="target-h">
      <h2 id="target-h">The account</h2>
      <dl className="details">
        <div className="details__row"><dt>Name</dt><dd>{user.name}</dd></div>
        <div className="details__row"><dt>Role</dt><dd>{label(ROLE_LABELS, user.role)}</dd></div>
        <div className="details__row"><dt>Status</dt><dd><UserStatus status={user.status} /></dd></div>
        <div className="details__row"><dt>Joined</dt><dd>{formatDate(user.createdAt)}</dd></div>
      </dl>
      {can(PERMISSIONS.USER_MANAGE) ? (
        <p><Link to="/users">Suspend or reactivate on the Users page →</Link></p>
      ) : (
        <p className="muted small">Suspending an account needs an operations admin. Give them the report reference.</p>
      )}
    </section>
  );
}

function ResolvePanel({ data, onSettled }) {
  const resolve = useResolveReports(data.targetType === 'Property' ? 'property' : 'user', data.targetId);
  const [outcome, setOutcome] = useState('');
  const [note, setNote] = useState('');
  const chosen = REPORT_OUTCOMES[outcome];
  const noteError = resolve.error?.fieldErrors?.().note;
  const n = data.openCount;

  const submit = (e) => {
    e.preventDefault();
    onSettled(null);
    resolve.mutate(
      { outcome, note: note.trim() },
      {
        onSuccess: (result) => onSettled(result),
        onError: (err) => err.status === 409 && onSettled('conflict'),
      },
    );
  };

  return (
    <section className="card panel" aria-labelledby="resolve-h">
      <h2 id="resolve-h">Resolve {n === 1 ? 'the open report' : `all ${n} open reports`}</h2>
      <form onSubmit={submit} noValidate>
        <fieldset className="decisions">
          <legend className="sr-only">Outcome</legend>
          {Object.entries(REPORT_OUTCOMES).map(([key, o]) => (
            <label key={key} className={`decision decision--${o.tone} ${outcome === key ? 'is-active' : ''}`}>
              <input type="radio" name="outcome" value={key} checked={outcome === key} onChange={() => setOutcome(key)} />
              <span>
                <strong>{o.label}</strong>
                <span className="muted small">{o.help}</span>
              </span>
            </label>
          ))}
        </fieldset>

        <Field label="Note for the team (reporters don't see this)" error={noteError} hint='Say what you found and did, e.g. "Photos copied from another site; listing removed."'>
          {(props) => <textarea {...props} rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />}
        </Field>

        {resolve.error?.status !== 409 && !noteError && <FormError error={resolve.error} />}

        {chosen && (
          <button className={`btn btn--${chosen.tone} btn--block`} disabled={resolve.isPending || note.trim().length < 5}>
            {resolve.isPending ? 'Saving…' : `Confirm: ${chosen.label}`}
          </button>
        )}
        {chosen && note.trim().length < 5 && <p className="muted small">A note of at least 5 characters is needed.</p>}
      </form>
    </section>
  );
}
