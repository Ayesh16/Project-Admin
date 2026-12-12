import { useState } from 'react';
import { useAuth } from '../hooks/useAuth.js';
import { useSetUserStatus, useUsers } from '../hooks/useAdmin.js';
import { useFilters } from '../hooks/useFilters.js';
import { EmptyState, ErrorState, Loading } from '../components/States.jsx';
import Pagination from '../components/Pagination.jsx';
import Field, { FormError } from '../components/Field.jsx';
import { UserStatus } from '../components/StatusPill.jsx';
import { PERMISSIONS, ROLE_LABELS, STAFF_ROLES, USER_STATUS_LABELS, label } from '../config/labels.js';
import { formatDate } from '../utils/format.js';

// Find users; suspend or reactivate them (FR-067). Support staff can look but
// not change (user:view without user:manage), so the buttons are only shown
// to those with user:manage, and staff accounts only to a super admin. The
// server enforces exactly the same rules.
export default function UsersPage() {
  const { user: me, can } = useAuth();
  const [filters, setFilters] = useFilters({ role: '', status: '', q: '' });
  const [q, setQ] = useState(filters.q);
  const [editing, setEditing] = useState(null); // the user whose status form is open
  const { data, isPending, error, refetch, isPlaceholderData } = useUsers({
    role: filters.role,
    status: filters.status,
    q: filters.q,
    page: filters.page,
  });

  const canChange = (u) =>
    can(PERMISSIONS.USER_MANAGE) &&
    u.id !== me.id &&
    u.status !== 'closed' &&
    (!STAFF_ROLES.includes(u.role) || can(PERMISSIONS.ADMIN_MANAGE));

  return (
    <>
      <header className="page-head">
        <h1>Users</h1>
      </header>

      <form
        className="toolbar"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          setFilters({ q: q.trim() });
        }}
      >
        <label className="sr-only" htmlFor="user-q">
          Name or email
        </label>
        <input id="user-q" placeholder="Name or email" value={q} onChange={(e) => setQ(e.target.value)} />
        <label className="sr-only" htmlFor="role">
          Role
        </label>
        <select id="role" value={filters.role} onChange={(e) => setFilters({ role: e.target.value })}>
          <option value="">Any role</option>
          {Object.entries(ROLE_LABELS).map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </select>
        <label className="sr-only" htmlFor="user-status">
          Status
        </label>
        <select id="user-status" value={filters.status} onChange={(e) => setFilters({ status: e.target.value })}>
          <option value="">Any status</option>
          {Object.entries(USER_STATUS_LABELS).map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </select>
        <button className="btn btn--primary">Search</button>
      </form>

      {isPending ? (
        <Loading />
      ) : error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : !data.users.length ? (
        <EmptyState title="No users found">Try a different search.</EmptyState>
      ) : (
        <>
          <p className="muted small">{data.meta.total} users</p>
          <div className={`table-wrap ${isPlaceholderData ? 'is-stale' : ''}`}>
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Role</th>
                  <th scope="col">Status</th>
                  <th scope="col">Joined</th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.users.map((u) => (
                  <UserRow
                    key={u.id}
                    user={u}
                    canChange={canChange(u)}
                    isEditing={editing === u.id}
                    onEdit={() => setEditing(editing === u.id ? null : u.id)}
                    onDone={() => setEditing(null)}
                  />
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

function UserRow({ user: u, canChange, isEditing, onEdit, onDone }) {
  const nextStatus = u.status === 'suspended' ? 'active' : 'suspended';
  return (
    <>
      <tr className={isEditing ? 'is-open' : ''}>
        <td>
          <span className="strong">{u.name}</span>
          <div className="muted small">
            {u.email}
            {u.phone && ` · ${u.phone}`}
          </div>
        </td>
        <td>{label(ROLE_LABELS, u.role)}</td>
        <td>
          <UserStatus status={u.status} />
        </td>
        <td>{formatDate(u.createdAt)}</td>
        <td>
          {canChange && (
            <button
              className={`btn btn--small ${nextStatus === 'suspended' ? 'btn--outline-bad' : 'btn--outline'}`}
              aria-expanded={isEditing}
              onClick={onEdit}
            >
              {nextStatus === 'suspended' ? 'Suspend' : 'Reactivate'}
            </button>
          )}
        </td>
      </tr>
      {isEditing && (
        <tr className="row-form">
          <td colSpan={5}>
            <StatusForm user={u} status={nextStatus} onDone={onDone} />
          </td>
        </tr>
      )}
    </>
  );
}

function StatusForm({ user, status, onDone }) {
  const setStatus = useSetUserStatus();
  const [reason, setReason] = useState('');
  const fieldError = setStatus.error?.fieldErrors?.().reason;
  const suspending = status === 'suspended';

  return (
    <form
      className="inline-form"
      onSubmit={(e) => {
        e.preventDefault();
        setStatus.mutate({ id: user.id, status, reason: reason.trim() }, { onSuccess: onDone });
      }}
      noValidate
    >
      <p>
        {suspending
          ? `Suspending ${user.name} logs them out at once and blocks sign-in. Their listings stay as they are.`
          : `Reactivating ${user.name} lets them sign in again.`}
      </p>
      <Field label="Reason (kept in the audit log)" error={fieldError}>
        {(props) => <input {...props} value={reason} maxLength={1000} onChange={(e) => setReason(e.target.value)} autoFocus />}
      </Field>
      {!fieldError && <FormError error={setStatus.error} />}
      <div className="actions">
        <button className={`btn btn--small ${suspending ? 'btn--bad' : 'btn--good'}`} disabled={setStatus.isPending || reason.trim().length < 5}>
          {setStatus.isPending ? 'Saving…' : suspending ? 'Confirm suspension' : 'Confirm reactivation'}
        </button>
        <button type="button" className="btn btn--ghost btn--small" onClick={onDone}>
          Cancel
        </button>
      </div>
    </form>
  );
}
