import { Outlet, useLocation } from "react-router-dom";
import AdminSidebar from "./components/AdminSidebar";
import { useAuth } from "../auth/AuthContext";
import "./admin.css";

const pageTitles: Record<string, string> = {
  "/admin": "Overview",
  "/admin/shows": "Shows",
  "/admin/content": "Site Content",
  "/admin/media": "Media Library",
  "/admin/users": "Users",
  "/admin/profile": "Profile Settings",
};

export default function AdminLayout() {
  const location = useLocation();
  const { profile } = useAuth();

  const pageTitle = pageTitles[location.pathname] || "Dashboard";

  return (
    <div className="admin-shell">
      <AdminSidebar />

      <div className="admin-main">
        <header className="admin-topbar">
          <div>
            <span className="admin-topbar-eyebrow">LETTERS / ADMIN</span>
            <h1>{pageTitle}</h1>
          </div>

          <div className="admin-topbar-account">
            <span className="admin-status-dot" />
            <span>
              Signed in as{" "}
              <strong>{profile?.display_name || profile?.email}</strong>
            </span>
          </div>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
