import { useState } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext";

const navigation = [
  { label: "Overview", path: "/admin", icon: "◫" },
  { label: "Shows", path: "/admin/shows", icon: "♫" },
  { label: "Site Content", path: "/admin/content", icon: "▤" },
  { label: "Media Library", path: "/admin/media", icon: "▧" },
];

export default function AdminSidebar() {
  const { profile, signOut, isAdmin } = useAuth();
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  async function handleSignOut() {
    try {
      await signOut();
    } catch (error) {
      console.error("Sign out failed:", error);
    }
  }

  const displayName = profile?.display_name || "Letters User";
  const avatarInitial = displayName.charAt(0).toUpperCase();
  const roleLabel = profile?.role?.replace("_", " ") || "Unknown role";

  return (
    <aside className="admin-sidebar">
      <div className="admin-sidebar-brand">
        <span className="admin-brand-mark">L</span>
        <div>
          <h2>LETTERS</h2>
          <span>CONTENT MANAGEMENT</span>
        </div>
      </div>

      <div className="admin-sidebar-section">
        <span className="admin-sidebar-label">NAVIGATION</span>

        <nav className="admin-nav">
          {navigation.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/admin"}
              className={({ isActive }) =>
                `admin-nav-link ${isActive ? "active" : ""}`
              }
            >
              <span className="admin-nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}

          {isAdmin && (
            <NavLink
              to="/admin/users"
              className={({ isActive }) =>
                `admin-nav-link ${isActive ? "active" : ""}`
              }
            >
              <span className="admin-nav-icon">♙</span>
              <span>Users</span>
            </NavLink>
          )}
        </nav>
      </div>

      {/* PROFILE MENU */}
      <div className="admin-sidebar-bottom">
        {profileMenuOpen && (
          <div className="admin-profile-dropdown">
            <div className="admin-profile-dropdown-header">
              <strong>{displayName}</strong>
              <span>{profile?.email}</span>
            </div>

            <div className="admin-profile-dropdown-divider" />

            <NavLink
              to="/admin/profile"
              className="admin-profile-dropdown-link"
              onClick={() => setProfileMenuOpen(false)}
            >
              <span>⚙</span>
              Profile Settings
            </NavLink>

            <button
              className="admin-profile-dropdown-link admin-profile-signout"
              onClick={handleSignOut}
            >
              <span>↗</span>
              Sign Out
            </button>
          </div>
        )}

        <button
          type="button"
          className={`admin-user-info admin-profile-trigger ${
            profileMenuOpen ? "menu-open" : ""
          }`}
          onClick={() => setProfileMenuOpen((open) => !open)}
          aria-expanded={profileMenuOpen}
          aria-haspopup="menu"
        >
          <div className="admin-user-avatar">{avatarInitial}</div>

          <div className="admin-user-details">
            <strong>{displayName}</strong>
            <span>{roleLabel}</span>
          </div>

          <span className="admin-profile-chevron">
            {profileMenuOpen ? "⌄" : "⌃"}
          </span>
        </button>
      </div>
    </aside>
  );
}
