import { useEffect, useState } from "react";
import type { SyntheticEvent } from "react";
import { supabase } from "../lib/supabase";
import "./admin.css";

export default function AcceptInvite() {
  const [checkingSession, setCheckingSession] = useState(true);
  const [sessionReady, setSessionReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;

    async function checkSession() {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (!active) return;

      if (sessionError || !session) {
        setError(
          "Your invitation link is invalid, expired, or has already been used. Please ask an administrator to send you a new invitation.",
        );
        setCheckingSession(false);
        return;
      }

      if (!session.user.email_confirmed_at) {
        setError(
          "Your email address has not been confirmed. Please open the invitation link from your email again.",
        );
        setCheckingSession(false);
        return;
      }

      setSessionReady(true);
      setCheckingSession(false);
    }

    void checkSession();

    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setNotice("");

    if (password.length < 8) {
      setError("Your password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }

    setSubmitting(true);

    try {
      const { error: passwordError } = await supabase.auth.updateUser({
        password,
      });

      if (passwordError) {
        throw new Error(passwordError.message);
      }

      const { data, error: activationError } = await supabase.functions.invoke(
        "complete-editor-invite",
        {
          body: {},
        },
      );

      if (activationError) {
        throw new Error(activationError.message);
      }

      if (!data?.success) {
        throw new Error(data?.error || "Unable to complete account setup.");
      }

      setNotice("Your editor account is ready!");

      await supabase.auth.refreshSession();

      window.location.assign("/admin");
    } catch (submitError) {
      console.error("Invitation acceptance failed:", submitError);

      setError(
        submitError instanceof Error
          ? submitError.message
          : "Something went wrong while setting up your account.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="accept-invite-page">
      <section className="accept-invite-card">
        <div className="accept-invite-brand">LETTERS</div>

        <span className="accept-invite-eyebrow">ADMINISTRATOR INVITATION</span>

        <h1>Welcome to the team.</h1>

        <p className="accept-invite-description">
          Set up your password to finish creating your Letters editor account.
        </p>

        {checkingSession ? (
          <div className="accept-invite-message">
            Verifying your invitation...
          </div>
        ) : sessionReady ? (
          <form className="accept-invite-form" onSubmit={handleSubmit}>
            <div className="accept-invite-field">
              <label htmlFor="invite-password">Create password</label>

              <input
                id="invite-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                minLength={8}
                autoComplete="new-password"
                required
                disabled={submitting}
              />
            </div>

            <div className="accept-invite-field">
              <label htmlFor="invite-confirm-password">Confirm password</label>

              <input
                id="invite-confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Enter your password again"
                minLength={8}
                autoComplete="new-password"
                required
                disabled={submitting}
              />
            </div>

            {error && (
              <div className="accept-invite-error" role="alert">
                {error}
              </div>
            )}

            {notice && (
              <div className="accept-invite-notice" role="status">
                {notice}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="accept-invite-button"
            >
              {submitting ? "Setting up account..." : "Complete account setup"}
            </button>
          </form>
        ) : (
          <div className="accept-invite-error" role="alert">
            {error}
          </div>
        )}

        <p className="accept-invite-footer">
          Need help? Contact your Letters administrator.
        </p>
      </section>
    </main>
  );
}
