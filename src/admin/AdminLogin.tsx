import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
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

  // Already signed in? Redirect declaratively instead of navigating during render.
  if (!authLoading && !profileLoading && user && profile) {
    if (profile.role === "admin" || profile.role === "editor") {
      return <Navigate to="/admin" replace />;
    }
    if (profile.role === "pending") {
      return <Navigate to="/admin/access-denied" replace />;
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
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Your email"
            required
          />

          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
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
