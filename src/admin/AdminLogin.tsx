import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { supabase } from "../lib/supabase";
import "./admin.css";

export default function AdminLogin() {
  const navigate = useNavigate();
  const { user, profile, authLoading, profileLoading } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Already signed in? Send authorized users to dashboard.
  if (!authLoading && !profileLoading && user && profile) {
    if (profile.role === "admin" || profile.role === "editor") {
      navigate("/admin", { replace: true });
    } else if (profile.role === "pending") {
      navigate("/admin/access-denied", { replace: true });
    }
  }

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError(error.message);
      setSubmitting(false);
      return;
    }

    // AuthContext will detect the new session.
    // The protected route will handle authorization.
    navigate("/admin", { replace: true });
  }

  return (
    <main className="admin-login">
      <div className="admin-login-card">
        <Link to="/" className="admin-back-link">
          ← Back to website
        </Link>

        <h1>Letters Admin</h1>
        <p>Sign in to manage the website.</p>

        <form onSubmit={handleLogin}>
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Your email"
            required
          />

          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Your password"
            required
          />

          {error && <p className="admin-error">{error}</p>}

          <button type="submit" disabled={submitting}>
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </div>
    </main>
  );
}
