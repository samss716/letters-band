import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "./AuthContext";
import "../admin/admin.css";

export default function RequireSuperAdmin() {
  const { user, profile, authLoading, profileLoading, profileError } =
    useAuth();

  if (authLoading || (user && profileLoading)) {
    return <div className="admin-loading">Verifying admin access...</div>;
  }

  if (user && profileError) {
    return (
      <div className="admin-loading">
        Unable to verify account permissions. Please refresh or sign in again.
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/admin/login" replace />;
  }

  if (profile?.role !== "admin") {
    return <Navigate to="/admin/access-denied" replace />;
  }

  return <Outlet />;
}
