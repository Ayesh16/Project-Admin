import { Navigate, useLocation } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';
import { Loading } from './States.jsx';

// Guards a route. Not logged in (or not staff): go to the login page, and
// remember where they were heading. Logged in without the page's permission:
// say so instead of showing a broken page.
//
// This only improves the experience. The real protection is on the server,
// which checks the permission on every request; hiding a page in React can
// never stop someone calling the API directly.
export default function RequireAuth({ permission, children }) {
  const { user, isStaff, isLoading, can } = useAuth();
  const location = useLocation();

  if (isLoading) return <Loading label="Checking your session…" />;
  if (!user || !isStaff) return <Navigate to="/login" replace state={{ from: location }} />;
  if (permission && !can(permission)) {
    return (
      <div className="state state--empty">
        <h2>No access</h2>
        <p className="muted">Your role cannot open this page. Ask a super admin if you need it.</p>
      </div>
    );
  }
  return children;
}
