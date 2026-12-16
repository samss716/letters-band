import { Link, Outlet, useLocation } from "react-router-dom";
import AdminSidebar from "./components/AdminSidebar";
import { useAuth } from "../auth/AuthContext";
import "./admin.css";

const PRODUCTION_URL = "https://letters-band-samss716s-projects.vercel.app";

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
          <div className="admin-topbar-heading">
            <span className="admin-topbar-eyebrow">LETTERS / ADMIN</span>
            <h1>{pageTitle}</h1>
          </div>

          <div className="admin-topbar-actions">
            <div className="admin-topbar-account">
              <span className="admin-status-dot" />
              <span>
                Signed in as{" "}
                <strong>{profile?.display_name || profile?.email}</strong>
              </span>
            </div>

            <div className="admin-topbar-shortcuts">
              <a
                href={PRODUCTION_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="admin-shortcut-live"
              >
                <span className="admin-live-dot" />
                View Live Site ↗
              </a>
            </div>
          </div>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
