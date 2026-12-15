import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

export default function AccessDenied() {
  const { signOut } = useAuth();

  async function handleSignOut() {
    await signOut();
  }

  return (
    <main className="admin-login">
      <div className="admin-login-card">
        <h1>Access restricted</h1>

        <p>
          Your account does not currently have permission to access the Letters
          dashboard.
        </p>

        <p>
          If you believe this is a mistake, contact the website administrator.
        </p>

        <button onClick={handleSignOut}>Sign out</button>

        <Link to="/">Return to website</Link>
      </div>
    </main>
  );
}
