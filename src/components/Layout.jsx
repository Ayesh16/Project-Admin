import { NavLink, Outlet, useNavigate } from 'react-router';
import { useAuth, useLogout } from '../hooks/useAuth.js';
import { useStats } from '../hooks/useAdmin.js';
import { PERMISSIONS, ROLE_LABELS, label } from '../config/labels.js';

// The menu is built from permissions: a support agent sees Users, a moderator
// sees the queue, a super admin sees everything. Same idea as RequireAuth:
// only links the user can actually use are shown.
const NAV = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/moderation', label: 'Moderation queue', permission: PERMISSIONS.MODERATION_REVIEW, badge: 'queue' },
  { to: '/properties', label: 'All listings', permission: PERMISSIONS.MODERATION_REVIEW },
  { to: '/reports', label: 'Reports', permission: PERMISSIONS.REPORT_REVIEW, badge: 'reports' },
  { to: '/users', label: 'Users', permission: PERMISSIONS.USER_VIEW },
  { to: '/audit', label: 'Audit log', permission: PERMISSIONS.AUDIT_VIEW },
];

function QueueBadge() {
  const { data } = useStats();
  const byStatus = data?.listings?.byStatus ?? {};
  const waiting = (byStatus.submitted ?? 0) + (byStatus.under_review ?? 0);
  if (!waiting) return null;
  return (
    <span className="badge" aria-label={`${waiting} waiting`}>
      {waiting}
    </span>
  );
}

// Open report cases (one per reported listing or user).
function ReportsBadge() {
  const { data } = useStats();
  const open = data?.reports?.openCases ?? 0;
  if (!open) return null;
  return (
    <span className="badge" aria-label={`${open} open`}>
      {open}
    </span>
  );
}

export default function Layout() {
  const { user, can } = useAuth();
  const logout = useLogout();
  const navigate = useNavigate();

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <img src="/favicon.svg" alt="" width="28" height="28" />
          <span>
            EstateHub <small>Admin</small>
          </span>
        </div>
        <nav aria-label="Admin">
          {NAV.filter((item) => !item.permission || can(item.permission)).map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className="nav-link">
              {item.label}
              {item.badge === 'queue' && <QueueBadge />}
              {item.badge === 'reports' && <ReportsBadge />}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar__user">
          <div>
            <strong>{user?.name}</strong>
            <span className="muted">{label(ROLE_LABELS, user?.role)}</span>
          </div>
          <button
            className="btn btn--ghost btn--small"
            disabled={logout.isPending}
            onClick={() => logout.mutate(undefined, { onSettled: () => navigate('/login', { replace: true }) })}
          >
            Log out
          </button>
        </div>
      </aside>
      <main className="main" id="main">
        <Outlet />
      </main>
    </div>
  );
}
