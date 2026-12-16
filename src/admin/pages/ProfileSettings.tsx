import { useEffect, useState } from "react";
import type { SyntheticEvent } from "react";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../auth/AuthContext";

export default function ProfileSettings() {
  const { user, profile, updateDisplayName } = useAuth();

  const [displayName, setDisplayName] = useState(profile?.display_name || "");

  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState("");
  const [profileError, setProfileError] = useState("");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  // Keep the input synchronized with the latest profile.
  useEffect(() => {
    setDisplayName(profile?.display_name || "");
  }, [profile?.display_name]);

  async function handleProfileSubmit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();

    setProfileMessage("");
    setProfileError("");
    setSavingProfile(true);

    try {
      await updateDisplayName(displayName);
      setProfileMessage("Your profile has been updated.");
    } catch (error) {
      console.error("Profile update failed:", error);
      setProfileError(
        error instanceof Error
          ? error.message
          : "Unable to update your profile.",
      );
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePasswordSubmit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();

    setPasswordMessage("");
    setPasswordError("");

    if (password.length < 8) {
      setPasswordError("Your password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setPasswordError("Your passwords do not match.");
      return;
    }

    setSavingPassword(true);

    try {
      const { error } = await supabase.auth.updateUser({ password });

      if (error) throw error;

      setPassword("");
      setConfirmPassword("");
      setPasswordMessage("Your password has been changed successfully.");
    } catch (error) {
      console.error("Password update failed:", error);
      setPasswordError(
        error instanceof Error
          ? error.message
          : "Unable to change your password.",
      );
    } finally {
      setSavingPassword(false);
    }
  }

  const roleLabel =
    profile?.role === "admin"
      ? "Administrator"
      : profile?.role === "editor"
      ? "Editor"
      : "Pending";

  return (
    <div className="profile-settings-page">
      <div className="admin-page-heading">
        <div>
          <span className="admin-page-eyebrow">ACCOUNT</span>
          <h2>Profile Settings</h2>
          <p>Manage your personal information and account security.</p>
        </div>
      </div>

      {/* PERSONAL INFORMATION */}
      <section className="profile-settings-card">
        <div className="profile-settings-card-heading">
          <div>
            <span className="profile-settings-kicker">YOUR ACCOUNT</span>
            <h3>Personal Information</h3>
            <p>Update the information associated with your account.</p>
          </div>

          <div className="profile-settings-avatar">
            {(displayName || "L").charAt(0).toUpperCase()}
          </div>
        </div>

        <form onSubmit={handleProfileSubmit}>
          <div className="profile-settings-fields">
            <div className="profile-settings-field">
              <label htmlFor="profile-name">Display Name</label>
              <input
                id="profile-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your name"
                maxLength={60}
                required
              />
            </div>

            <div className="profile-settings-field">
              <label htmlFor="profile-email">Email Address</label>
              <input
                id="profile-email"
                type="email"
                value={user?.email || ""}
                disabled
              />
              <span className="profile-settings-hint">
                Contact an administrator if you need to change your email.
              </span>
            </div>

            <div className="profile-settings-field">
              <label htmlFor="profile-role">Assigned Role</label>
              <input id="profile-role" type="text" value={roleLabel} disabled />
              <span className="profile-settings-hint">
                Your role and permissions are managed by an administrator.
              </span>
            </div>
          </div>

          {profileError && (
            <p className="profile-settings-error" role="alert">
              {profileError}
            </p>
          )}

          {profileMessage && (
            <p className="profile-settings-success" role="status">
              {profileMessage}
            </p>
          )}

          <div className="profile-settings-actions">
            <button type="submit" disabled={savingProfile}>
              {savingProfile ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </section>

      {/* PASSWORD */}
      <section className="profile-settings-card">
        <div className="profile-settings-card-heading">
          <div>
            <span className="profile-settings-kicker">SECURITY</span>
            <h3>Change Password</h3>
            <p>Choose a new password for your Letters account.</p>
          </div>
        </div>

        <form onSubmit={handlePasswordSubmit}>
          <div className="profile-settings-fields">
            <div className="profile-settings-field">
              <label htmlFor="new-password">New Password</label>
              <input
                id="new-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                minLength={8}
                autoComplete="new-password"
                required
              />
            </div>

            <div className="profile-settings-field">
              <label htmlFor="confirm-new-password">Confirm New Password</label>
              <input
                id="confirm-new-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Enter your new password again"
                minLength={8}
                autoComplete="new-password"
                required
              />
            </div>
          </div>

          {passwordError && (
            <p className="profile-settings-error" role="alert">
              {passwordError}
            </p>
          )}

          {passwordMessage && (
            <p className="profile-settings-success" role="status">
              {passwordMessage}
            </p>
          )}

          <div className="profile-settings-actions">
            <button type="submit" disabled={savingPassword}>
              {savingPassword ? "Updating..." : "Update Password"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
