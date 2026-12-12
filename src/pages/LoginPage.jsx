import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { useAuth, useLogin } from '../hooks/useAuth.js';
import Field, { FormError } from '../components/Field.jsx';
import { Loading } from '../components/States.jsx';

export default function LoginPage() {
  const { user, isStaff, isLoading } = useAuth();
  const login = useLogin();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });

  // Go back to the page that sent us here (RequireAuth stored it), else the dashboard.
  const target = location.state?.from?.pathname ?? '/';

  if (isLoading) return <Loading />;
  if (user && isStaff) return <Navigate to={target} replace />;

  const fieldErrors = login.error?.fieldErrors?.() ?? {};
  const update = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = (e) => {
    e.preventDefault();
    login.mutate(form, { onSuccess: () => navigate(target, { replace: true }) });
  };

  return (
    <div className="login">
      <form className="card login__card" onSubmit={submit} noValidate>
        <div className="brand brand--dark">
          <img src="/favicon.svg" alt="" width="32" height="32" />
          <span>
            EstateHub <small>Admin</small>
          </span>
        </div>
        <h1>Staff sign in</h1>
        <FormError error={Object.keys(fieldErrors).length ? null : login.error} />
        <Field label="Email" error={fieldErrors.email}>
          {(props) => (
            <input {...props} type="email" autoComplete="username" value={form.email} onChange={update('email')} required />
          )}
        </Field>
        <Field label="Password" error={fieldErrors.password}>
          {(props) => (
            <input
              {...props}
              type="password"
              autoComplete="current-password"
              value={form.password}
              onChange={update('password')}
              required
            />
          )}
        </Field>
        <button className="btn btn--primary btn--block" disabled={login.isPending}>
          {login.isPending ? 'Signing in…' : 'Sign in'}
        </button>
        <p className="muted small">For EstateHub staff. Buyers and sellers use the main website.</p>
      </form>
    </div>
  );
}
