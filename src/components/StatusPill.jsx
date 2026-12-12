import { PROPERTY_STATUS_LABELS, USER_STATUS_LABELS, label } from '../config/labels.js';

// A coloured label for a status. The colour comes from CSS
// (.pill--approved, .pill--suspended, …), so the meaning lives in one place.
export function PropertyStatus({ status }) {
  return <span className={`pill pill--${status}`}>{label(PROPERTY_STATUS_LABELS, status)}</span>;
}

export function UserStatus({ status }) {
  return <span className={`pill pill--${status}`}>{label(USER_STATUS_LABELS, status)}</span>;
}
