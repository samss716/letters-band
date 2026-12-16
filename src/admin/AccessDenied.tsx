import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import "./admin.css";

export default function AccessDenied() {
  const { signOut } = useAuth();

  async function handleSignOut() {
    await signOut();
  }

  return (
    <main className="admin-login admin-access-page">
      <div className="admin-login-card admin-access-card">
        <div className="admin-access-brand">LETTERS</div>

        <span className="admin-access-eyebrow">ADMINISTRATOR ACCESS</span>

        <div className="admin-access-icon">!</div>

        <h1>Access restricted</h1>

        <p>
          Your account does not currently have permission to access the Letters
          dashboard.
        </p>

        <p>
          If you believe this is a mistake, contact the website administrator.
        </p>

        <div className="admin-access-actions">
          <button onClick={handleSignOut}>Sign out</button>

          <Link to="/">Return to website</Link>
        </div>
      </div>
    </main>
  );
}
