import { Link, Route, Routes } from 'react-router';
import Layout from './components/Layout.jsx';
import RequireAuth from './components/RequireAuth.jsx';
import LoginPage from './pages/LoginPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import ModerationPage, { ModerationNext } from './pages/ModerationPage.jsx';
import PropertiesPage from './pages/PropertiesPage.jsx';
import ReviewPage from './pages/review/ReviewPage.jsx';
import UsersPage from './pages/UsersPage.jsx';
import ReportsPage from './pages/ReportsPage.jsx';
import ReportCasePage from './pages/ReportCasePage.jsx';
import AuditPage from './pages/AuditPage.jsx';
import { PERMISSIONS } from './config/labels.js';

const P = PERMISSIONS;

// Every page except /login needs a staff session (the outer RequireAuth);
// each area also needs its own permission (the inner ones).
export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="moderation" element={<RequireAuth permission={P.MODERATION_REVIEW}><ModerationPage /></RequireAuth>} />
        <Route path="moderation/next" element={<RequireAuth permission={P.MODERATION_REVIEW}><ModerationNext /></RequireAuth>} />
        <Route path="properties" element={<RequireAuth permission={P.MODERATION_REVIEW}><PropertiesPage /></RequireAuth>} />
        <Route path="properties/:id" element={<RequireAuth permission={P.MODERATION_REVIEW}><ReviewPage /></RequireAuth>} />
        <Route path="reports" element={<RequireAuth permission={P.REPORT_REVIEW}><ReportsPage /></RequireAuth>} />
        <Route path="reports/:targetType/:targetId" element={<RequireAuth permission={P.REPORT_REVIEW}><ReportCasePage /></RequireAuth>} />
        <Route path="users" element={<RequireAuth permission={P.USER_VIEW}><UsersPage /></RequireAuth>} />
        <Route path="audit" element={<RequireAuth permission={P.AUDIT_VIEW}><AuditPage /></RequireAuth>} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

function NotFound() {
  return (
    <div className="state state--empty">
      <h2>Page not found</h2>
      <Link to="/">Back to the dashboard</Link>
    </div>
  );
}
