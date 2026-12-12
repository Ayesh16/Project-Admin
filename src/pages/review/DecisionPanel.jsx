import { useState } from 'react';
import { Link } from 'react-router';
import { useDecision } from '../../hooks/useAdmin.js';
import Field, { FormError } from '../../components/Field.jsx';
import { DECISIONS, PROPERTY_STATUS_LABELS, label } from '../../config/labels.js';

// The moderator's decision. Only the actions the listing's CURRENT status
// allows are offered (DECISIONS[x].from mirrors the server's state machine),
// and a reason is required where the BRD says so (FR-064): a lister told
// "rejected" with no reason cannot fix anything.
export default function DecisionPanel({ property, fromQueue }) {
  const decision = useDecision(property.id);
  const [action, setAction] = useState('');
  const [reason, setReason] = useState('');
  const [done, setDone] = useState(null); // { action, status } after a successful decision

  const available = Object.entries(DECISIONS).filter(([, d]) => d.from.includes(property.status));
  const chosen = DECISIONS[action];
  const reasonError = decision.error?.fieldErrors?.().reason;

  // A stale screen: someone else decided first, or the status changed since
  // this page loaded. The server refuses (409); we say what happened.
  const conflict = decision.error?.status === 409;

  const choose = (key) => {
    setAction(key);
    setDone(null);
    decision.reset();
  };

  const submit = (e) => {
    e.preventDefault();
    decision.mutate(
      { action, reason: reason.trim() },
      {
        onSuccess: (updated) => {
          setDone({ action, status: updated.status });
          setAction('');
          setReason('');
        },
      },
    );
  };

  const inQueue = ['submitted', 'under_review'].includes(property.status);

  return (
    <section className="card panel" aria-labelledby="decide-h">
      <h2 id="decide-h">Decision</h2>

      {done && (
        <div className="alert alert--success" role="status">
          <p>
            Saved: {DECISIONS[done.action].label}. The listing is now <strong>{label(PROPERTY_STATUS_LABELS, done.status)}</strong>.
          </p>
          {(fromQueue || done.action !== 'start_review') && (
            <p className="actions">
              <Link className="btn btn--primary btn--small" to={`/moderation/next?after=${property.id}`}>
                Review next →
              </Link>
              <Link className="btn btn--ghost btn--small" to="/moderation">
                Back to queue
              </Link>
            </p>
          )}
        </div>
      )}

      {available.length === 0 ? (
        <p className="muted">No moderator action is possible while the listing is {label(PROPERTY_STATUS_LABELS, property.status).toLowerCase()}.</p>
      ) : (
        <form onSubmit={submit} noValidate>
          <fieldset className="decisions">
            <legend className="sr-only">Choose an action</legend>
            {available.map(([key, d]) => (
              <label key={key} className={`decision decision--${d.tone} ${action === key ? 'is-active' : ''}`}>
                <input type="radio" name="action" value={key} checked={action === key} onChange={() => choose(key)} />
                <span>
                  <strong>{d.label}</strong>
                  <span className="muted small">{d.help}</span>
                </span>
              </label>
            ))}
          </fieldset>

          {chosen?.reason && (
            <Field
              label="Reason (the lister will see this)"
              error={reasonError}
              hint={action === 'request_changes' ? 'Be specific: "Add a photo of the kitchen", not "Improve photos".' : undefined}
            >
              {(props) => <textarea {...props} rows={4} maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} />}
            </Field>
          )}

          {conflict ? (
            <div className="alert alert--error" role="alert">
              This listing changed since you opened it (another moderator may have decided). The page now shows its
              current status.
            </div>
          ) : (
            !reasonError && <FormError error={decision.error} />
          )}

          {chosen && (
            <button
              className={`btn btn--${chosen.tone} btn--block`}
              disabled={decision.isPending || (chosen.reason && reason.trim().length < 5)}
            >
              {decision.isPending ? 'Saving…' : `Confirm: ${chosen.label}`}
            </button>
          )}
          {chosen?.reason && reason.trim().length < 5 && <p className="muted small">A reason of at least 5 characters is needed.</p>}
        </form>
      )}

      {!inQueue && !done && fromQueue && (
        <p>
          <Link to="/moderation/next">Next listing in the queue →</Link>
        </p>
      )}
    </section>
  );
}
