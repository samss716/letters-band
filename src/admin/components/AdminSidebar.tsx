import { NavLink } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext";

const navigation = [
  {
    label: "Overview",
    path: "/admin",
    icon: "◫",
  },
  {
    label: "Shows",
    path: "/admin/shows",
    icon: "♫",
  },
  {
    label: "Site Content",
    path: "/admin/content",
    icon: "▤",
  },
  {
    label: "Media Library",
    path: "/admin/media",
    icon: "▧",
  },
];

export default function AdminSidebar() {
  const { profile, signOut, isAdmin } = useAuth();

  async function handleSignOut() {
    try {
      await signOut();
    } catch (error) {
      console.error("Sign out failed:", error);
    }
  }

  return (
    <aside className="admin-sidebar">
      <div className="admin-sidebar-brand">
        <span className="admin-brand-mark">L.</span>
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

      <div className="admin-sidebar-bottom">
        <div className="admin-user-info">
          <div className="admin-user-avatar">
            {profile?.display_name?.charAt(0).toUpperCase() || "L"}
          </div>

          <div className="admin-user-details">
            <strong>{profile?.display_name || "Letters User"}</strong>
            <span>{profile?.role || "Unknown role"}</span>
          </div>
        </div>

        <button className="admin-signout" onClick={handleSignOut}>
          <span>↗</span>
          Sign out
        </button>
      </div>
    </aside>
  );
}
