import { useCallback, useEffect, useState } from "react";
import type { SubmitEvent } from "react";
import { Shield, Trash2, UserPlus } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../auth/AuthContext";

type UserRole = "admin" | "editor" | "pending";

interface Profile {
  id: string;
  email: string | null;
  display_name: string | null;
  role: UserRole;
  created_at: string;
}

export default function ManageUsers() {
  const { user: currentUser } = useAuth();

  const [users, setUsers] = useState<Profile[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);

  const [sendingInvite, setSendingInvite] = useState(false);
  const [activeActionId, setActiveActionId] = useState<string | null>(null);

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"admin" | "editor">("editor");

  const [selectedRoles, setSelectedRoles] = useState<
    Record<string, "admin" | "editor">
  >({});

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const isBusy = sendingInvite || activeActionId !== null;

  // =========================================
  // LOAD USERS
  // =========================================

  const loadUsers = useCallback(async (clearError = true) => {
    setLoadingUsers(true);
    if (clearError) {
      setError("");
    }

    const { data, error: fetchError } = await supabase
      .from("profiles")
      .select("id, email, display_name, role, created_at")
      .order("created_at", { ascending: false });

    if (fetchError) {
      console.error("Unable to load users:", fetchError);
      setError(`Unable to load users: ${fetchError.message}`);
      setUsers([]);
    } else {
      const profiles = (data ?? []) as Profile[];

      setUsers(profiles);

      // Only active admins and editors can have editable role selections.
      // Pending users are intentionally excluded.
      const activeProfiles = profiles.filter(
        (profile): profile is Profile & { role: "admin" | "editor" } =>
          profile.role === "admin" || profile.role === "editor",
      );

      setSelectedRoles(
        Object.fromEntries(
          activeProfiles.map((profile) => [profile.id, profile.role] as const),
        ),
      );
    }

    setLoadingUsers(false);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadUsers();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadUsers]);

  // =========================================
  // FORMAT DATE
  // =========================================

  function formatDate(date: string) {
    return new Date(date).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

  // =========================================
  // READ EDGE FUNCTION ERRORS
  // =========================================

  async function getFunctionErrorMessage(
    functionError: { message: string; context?: unknown },
    fallback: string,
  ) {
    try {
      const response = functionError.context;

      if (response instanceof Response) {
        const responseBody = await response.clone().json();

        if (responseBody?.error) {
          return responseBody.error as string;
        }
      }
    } catch {
      // Fall back to the original error message.
    }

    return functionError.message || fallback;
  }

  // =========================================
  // INVITE USER
  // =========================================

  async function inviteUser(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();

    if (isBusy) return;

    setError("");
    setNotice("");

    const cleanName = displayName.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName || !cleanEmail) {
      setError("Please enter both a name and email address.");
      return;
    }

    setSendingInvite(true);

    try {
      const { data, error: inviteError } = await supabase.functions.invoke(
        "invite-editor",
        {
          body: {
            email: cleanEmail,
            display_name: cleanName,
            role: inviteRole,
          },
        },
      );

      if (inviteError) {
        throw new Error(
          await getFunctionErrorMessage(
            inviteError,
            "Unable to send the invitation.",
          ),
        );
      }

      if (!data?.success) {
        throw new Error(data?.error || "The invitation could not be sent.");
      }

      setNotice(
        data.message || `Invitation sent to ${cleanEmail} as ${inviteRole}.`,
      );

      setDisplayName("");
      setEmail("");
      setInviteRole("editor");

      await loadUsers();
    } catch (inviteError) {
      console.error("Invitation failed:", inviteError);

      setError(
        inviteError instanceof Error
          ? inviteError.message
          : "An unexpected error occurred while sending the invitation.",
      );
    } finally {
      setSendingInvite(false);
    }
  }

  // =========================================
  // CHANGE USER ROLE
  // =========================================

  async function changeUserRole(profile: Profile) {
    if (
      profile.role === "pending" ||
      profile.id === currentUser?.id ||
      isBusy
    ) {
      return;
    }

    const newRole = selectedRoles[profile.id];

    if (!newRole || newRole === profile.role) return;

    const confirmed = window.confirm(
      `Change ${profile.display_name || profile.email || "this user"} from ${
        profile.role
      } to ${newRole}?\n\n${
        newRole === "admin"
          ? "They will gain access to user management and administrator features."
          : "They will lose administrator access and retain content-management access."
      }`,
    );

    if (!confirmed) return;

    setError("");
    setNotice("");
    setActiveActionId(profile.id);

    try {
      const { data, error: roleError } = await supabase.functions.invoke(
        "manage-user-function",
        {
          body: {
            user_id: profile.id,
            new_role: newRole,
          },
        },
      );

      if (roleError) {
        throw new Error(
          await getFunctionErrorMessage(
            roleError,
            "Unable to update this user's role.",
          ),
        );
      }

      if (!data?.success) {
        throw new Error(data?.error || "Unable to update this user's role.");
      }

      setNotice(
        data.message ||
          `${profile.display_name || "User"} is now an ${newRole}.`,
      );

      await loadUsers();
    } catch (roleError) {
      console.error("Role update failed:", roleError);

      setError(
        roleError instanceof Error
          ? roleError.message
          : "An unexpected error occurred while changing the role.",
      );

      await loadUsers(false);
    } finally {
      setActiveActionId(null);
    }
  }

  // =========================================
  // DELETE EDITOR OR PENDING USER
  // =========================================

  async function deleteUser(profile: Profile) {
    if (profile.role === "admin") {
      setError(
        "Administrator accounts cannot be deleted directly. Demote the account to editor first.",
      );
      return;
    }

    if (isBusy) return;

    const isPending = profile.role === "pending";
    const description = profile.email || profile.display_name || "this user";

    const confirmed = window.confirm(
      `Are you sure you want to delete ${description}?\n\n${
        isPending
          ? "This removes the pending invitation and account."
          : "This permanently removes the editor's account and access to the admin dashboard."
      }\n\nThis action cannot be undone.`,
    );

    if (!confirmed) return;

    setError("");
    setNotice("");
    setActiveActionId(profile.id);

    try {
      const { data, error: deleteError } = await supabase.functions.invoke(
        "delete-editor-invite",
        {
          body: {
            user_id: profile.id,
          },
        },
      );

      if (deleteError) {
        throw new Error(
          await getFunctionErrorMessage(
            deleteError,
            "Unable to delete this account.",
          ),
        );
      }

      if (!data?.success) {
        throw new Error(data?.error || "Unable to delete this account.");
      }

      setNotice(data.message || `${description} was successfully deleted.`);

      await loadUsers();
    } catch (deleteError) {
      console.error("Account deletion failed:", deleteError);

      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "An unexpected error occurred while deleting this account.",
      );
    } finally {
      setActiveActionId(null);
    }
  }

  // =========================================
  // RENDER
  // =========================================

  return (
    <div className="admin-users-page">
      {/* PAGE INTRO */}

      <div className="admin-users-intro">
        <div>
          <span className="admin-users-eyebrow">ACCOUNT MANAGEMENT</span>
          <h2>Users</h2>
          <p>Manage administrator and editor access to the Letters website.</p>
        </div>

        <button
          type="button"
          className="admin-users-refresh"
          onClick={() => void loadUsers()}
          disabled={loadingUsers || isBusy}
        >
          ↻ {loadingUsers ? "Loading..." : "Refresh"}
        </button>
      </div>

      {/* FEEDBACK */}

      {notice && (
        <div className="admin-users-notice" role="status">
          {notice}
        </div>
      )}

      {error && (
        <div className="admin-users-error" role="alert">
          {error}
        </div>
      )}

      {/* INVITATION FORM */}

      <section className="admin-users-panel">
        <div className="admin-users-panel-heading">
          <div>
            <span className="admin-users-section-label">NEW ACCOUNT</span>
            <h3>Invite a user</h3>
            <p>
              Invite someone to help manage the Letters website. Choose their
              access level before sending the invitation.
            </p>
          </div>

          <span className="admin-users-panel-icon">
            <UserPlus size={20} />
          </span>
        </div>

        <form onSubmit={inviteUser} className="admin-users-form">
          <div className="admin-users-form-row">
            <div className="admin-users-field">
              <label htmlFor="invite-name">Display name</label>
              <input
                id="invite-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Jane Doe"
                maxLength={100}
                required
                disabled={isBusy}
              />
            </div>

            <div className="admin-users-field">
              <label htmlFor="invite-email">Email address</label>
              <input
                id="invite-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="jane@example.com"
                required
                disabled={isBusy}
              />
            </div>
          </div>

          <div className="admin-users-field admin-users-role-field">
            <label htmlFor="invite-role">Account role</label>

            <select
              id="invite-role"
              value={inviteRole}
              onChange={(e) =>
                setInviteRole(e.target.value as "admin" | "editor")
              }
              disabled={isBusy}
            >
              <option value="editor">Editor — manage website content</option>
              <option value="admin">
                Administrator — manage content and users
              </option>
            </select>

            <small>
              Administrators can invite users and manage account roles. Editors
              can manage website content only.
            </small>
          </div>

          <div className="admin-users-invite-footer">
            <p>
              The invited user will receive an email from Supabase to accept the
              invitation and set up their account.
            </p>

            <button
              type="submit"
              className="admin-users-invite-button"
              disabled={isBusy}
            >
              {sendingInvite ? "Sending invitation..." : "Send invitation"}
              {!sendingInvite && <span> ↗</span>}
            </button>
          </div>
        </form>
      </section>

      {/* USER DIRECTORY */}

      <section className="admin-users-directory">
        <div className="admin-users-directory-heading">
          <div>
            <span className="admin-users-section-label">ACCESS OVERVIEW</span>
            <h3>Website users</h3>
          </div>

          <span className="admin-users-count">
            {users.length} {users.length === 1 ? "account" : "accounts"}
          </span>
        </div>

        {loadingUsers ? (
          <div className="admin-users-empty">Loading user accounts...</div>
        ) : users.length === 0 ? (
          <div className="admin-users-empty">No user profiles found.</div>
        ) : (
          <div className="admin-users-table-wrapper">
            <table className="admin-users-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Date added</th>
                  <th className="admin-users-actions-heading">Actions</th>
                </tr>
              </thead>

              <tbody>
                {users.map((profile) => {
                  const isCurrentUser = profile.id === currentUser?.id;
                  const isPending = profile.role === "pending";
                  const isAdmin = profile.role === "admin";
                  const isEditor = profile.role === "editor";
                  const isWorking = activeActionId === profile.id;

                  return (
                    <tr key={profile.id}>
                      <td>
                        <div className="admin-users-user-cell">
                          <div className="admin-users-avatar">
                            {(profile.display_name || profile.email || "?")
                              .charAt(0)
                              .toUpperCase()}
                          </div>

                          <div className="admin-users-user-info">
                            <strong>
                              {profile.display_name || "Unnamed user"}
                              {isCurrentUser && (
                                <span className="admin-users-you">You</span>
                              )}
                            </strong>

                            <span>{profile.email || "No email available"}</span>
                          </div>
                        </div>
                      </td>

                      <td>
                        <span
                          className={`admin-users-role admin-users-role-${profile.role}`}
                        >
                          {profile.role}
                        </span>
                      </td>

                      <td>{formatDate(profile.created_at)}</td>

                      <td className="admin-users-actions-cell">
                        {isCurrentUser ? (
                          <span className="admin-users-no-action">
                            Your account
                          </span>
                        ) : isPending ? (
                          <button
                            type="button"
                            className="user-delete-button"
                            title="Delete pending invitation"
                            aria-label={`Delete invitation for ${
                              profile.email || "this user"
                            }`}
                            onClick={() => void deleteUser(profile)}
                            disabled={isBusy && !isWorking}
                          >
                            {isWorking ? (
                              <span className="user-delete-loading">...</span>
                            ) : (
                              <Trash2 size={16} />
                            )}
                          </button>
                        ) : (
                          <div className="admin-users-action-group">
                            <div className="admin-users-role-control">
                              <select
                                aria-label={`Change role for ${
                                  profile.email || profile.display_name
                                }`}
                                value={
                                  selectedRoles[profile.id] ?? profile.role
                                }
                                onChange={(e) =>
                                  setSelectedRoles((previous) => ({
                                    ...previous,
                                    [profile.id]: e.target.value as
                                      | "admin"
                                      | "editor",
                                  }))
                                }
                                disabled={isBusy}
                              >
                                <option value="admin">Admin</option>
                                <option value="editor">Editor</option>
                              </select>

                              <button
                                type="button"
                                className="admin-users-save-role"
                                onClick={() => void changeUserRole(profile)}
                                disabled={
                                  isBusy ||
                                  selectedRoles[profile.id] === undefined ||
                                  selectedRoles[profile.id] === profile.role
                                }
                              >
                                {isWorking ? "Saving..." : "Save"}
                              </button>
                            </div>

                            {isEditor && (
                              <button
                                type="button"
                                className="user-delete-button"
                                title="Delete editor account"
                                aria-label={`Delete account for ${
                                  profile.email || "this editor"
                                }`}
                                onClick={() => void deleteUser(profile)}
                                disabled={isBusy}
                              >
                                <Trash2 size={16} />
                              </button>
                            )}

                            {isAdmin && (
                              <span
                                className="admin-users-protected"
                                title="Demote this administrator to editor before deleting the account."
                              >
                                <Shield size={15} />
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="admin-users-directory-note">
          <Shield size={15} />
          <p>
            Administrator accounts are protected from direct deletion. The last
            remaining administrator cannot be demoted.
          </p>
        </div>
      </section>
    </div>
  );
}
