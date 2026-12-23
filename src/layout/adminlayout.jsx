import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../auth/auth-context";

import Sidebar from "../components/sidebar";
import Topbar from "../components/topbar";

function AdminLayout() {
  const { configured, loading, session, needsPasswordSetup } = useAuth();
  const location = useLocation();

  if (!configured) return <Navigate to="/admin/login" replace state={{ from: location }} />;
  if (loading) return <div className="admin-auth-loading" role="status">Checking your session…</div>;
  if (!session) return <Navigate to="/admin/login" replace state={{ from: location }} />;
  if (needsPasswordSetup && location.pathname !== "/admin/set-password") {
    return <Navigate to="/admin/set-password" replace />;
  }

  return (
    <div className="admin-layout">
      <Sidebar />

      <div className="admin-main">
        <Topbar />

        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
