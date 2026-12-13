import { Link } from 'react-router';
import { ACTION_LABELS, ROLE_LABELS, label } from '../config/labels.js';
import { formatDateTime } from '../utils/format.js';

// One audit entry as a sentence: "Meena (Moderator) approved EH000012 · 12 Dec, 3:05 pm"
// followed by the reason, if one was given.
export default function AuditLine({ entry, showTarget = true }) {
  const { actor, actorRole, action, targetType, targetId, reason, metadata = {}, createdAt } = entry;
  // actorRole 'system': done by EstateHub itself, e.g. the listing expiry job.
  const who = actorRole === 'system' ? 'EstateHub' : (actor?.name ?? 'Deleted user');
  const role = label(ROLE_LABELS, actor?.role ?? actorRole);

  // On a listing's own History, the target is obvious, so "requested changes
  // to EH000009" becomes "requested changes".
  let verb = label(ACTION_LABELS, action);
  if (action.startsWith('report.') && metadata.count > 1) verb = verb.replace('reports', `${metadata.count} reports`);
  let target = null;
  if (!showTarget) verb = verb.replace(/ (to|about)$/, '');
  // "closed their account" already names its target: the person themselves.
  else if (action !== 'user.close') {
    target =
      targetType === 'Property' ? (
        <Link to={`/properties/${targetId}`}>{metadata.reference ?? 'a listing'}</Link>
      ) : (
        <span>{metadata.email ?? 'a user'}</span>
      );
  }

  return (
    <div className="audit-line">
      <p>
        <strong>{who}</strong> <span className="muted">({role})</span> {verb}
        {target && <> {target}</>}
        <time className="muted" dateTime={createdAt}>
          {' · '}
          {formatDateTime(createdAt)}
        </time>
      </p>
      {reason && <blockquote>{reason}</blockquote>}
    </div>
  );
}
