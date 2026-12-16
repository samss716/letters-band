import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "./AuthContext";
import "../admin/admin.css";

export default function RequireAdmin() {
  const { user, profile, authLoading, profileLoading, profileError } =
    useAuth();

  // Supabase checks the session.
  if (authLoading || (user && profileLoading)) {
    return <div className="admin-loading">Loading dashboard...</div>;
  }

  // If there is a profile loading error, fail closed.
  if (user && profileError) {
    return (
      <div className="admin-loading">
        Unable to verify account permissions. Please refresh or sign in again.
      </div>
    );
  }

  // Not logged in: go to login.
  if (!user) {
    return <Navigate to="/admin/login" replace />;
  }

  // No profile or pending role: deny access.
  if (!profile || profile.role === "pending") {
    return <Navigate to="/admin/access-denied" replace />;
  }

  // Only admins and editors can enter.
  if (profile.role !== "admin" && profile.role !== "editor") {
    return <Navigate to="/admin/access-denied" replace />;
  }

  // Authorized: render the nested admin route.
  return <Outlet />;
}
