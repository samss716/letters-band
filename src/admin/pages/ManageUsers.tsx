import { useCallback, useEffect, useState } from "react";
import type { SubmitEvent } from "react";
import { Trash2 } from "lucide-react";
import { supabase } from "../../lib/supabase";

type UserRole = "admin" | "editor" | "pending";

interface Profile {
  id: string;
  email: string | null;
  display_name: string | null;
  role: UserRole;
  created_at: string;
}

export default function ManageUsers() {
  const [users, setUsers] = useState<Profile[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [sendingInvite, setSendingInvite] = useState(false);
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // =========================================
  // LOAD USERS
  // =========================================

  const loadUsers = useCallback(async () => {
    setLoadingUsers(true);
    setError("");

    const { data, error: fetchError } = await supabase
      .from("profiles")
      .select("id, email, display_name, role, created_at")
      .order("created_at", { ascending: false });

    if (fetchError) {
      console.error("Unable to load users:", fetchError);
      setError(`Unable to load users: ${fetchError.message}`);
      setUsers([]);
    } else {
      setUsers((data ?? []) as Profile[]);
    }

    setLoadingUsers(false);
  }, []);

  useEffect(() => {
    void loadUsers();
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
  // READ EDGE FUNCTION ERROR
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
      // Use the original error message if the response isn't JSON.
    }

    return functionError.message || fallback;
  }

  // =========================================
  // INVITE EDITOR
  // =========================================

  async function inviteEditor(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();

    if (sendingInvite || deletingUserId) return;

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

      setNotice(data.message || `Invitation sent to ${cleanEmail}.`);

      setDisplayName("");
      setEmail("");

      await loadUsers();
    } catch (inviteError) {
      console.error("Editor invitation failed:", inviteError);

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
  // DELETE PENDING INVITATION
  // =========================================

  async function deleteEditorInvite(user: Profile) {
    if (user.role !== "pending") {
      setError("Only pending invitations can be deleted.");
      return;
    }

    if (sendingInvite || deletingUserId) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete the pending invitation for ${
        user.email || user.display_name || "this user"
      }?\n\nThis removes the account so you can send a new invitation to the same email address.`,
    );

    if (!confirmed) return;

    setError("");
    setNotice("");
    setDeletingUserId(user.id);

    try {
      const { data, error: deleteError } = await supabase.functions.invoke(
        "delete-editor-invite",
        {
          body: {
            user_id: user.id,
          },
        },
      );

      if (deleteError) {
        throw new Error(
          await getFunctionErrorMessage(
            deleteError,
            "Unable to delete this invitation.",
          ),
        );
      }

      if (!data?.success) {
        throw new Error(data?.error || "Unable to delete this invitation.");
      }

      setNotice(
        data.message ||
          `The pending invitation for ${
            user.email || "this user"
          } was deleted.`,
      );

      await loadUsers();
    } catch (deleteError) {
      console.error("Invitation deletion failed:", deleteError);

      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "An unexpected error occurred while deleting the invitation.",
      );
    } finally {
      setDeletingUserId(null);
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
          disabled={loadingUsers || sendingInvite || !!deletingUserId}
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
            <h3>Invite an editor</h3>
            <p>
              Send an invitation to someone who needs access to manage website
              content.
            </p>
          </div>

          <span className="admin-users-panel-icon">✉</span>
        </div>

        <form onSubmit={inviteEditor} className="admin-users-form">
          <div className="admin-users-form-row">
            <div className="admin-users-field">
              <label htmlFor="editor-name">Display name</label>
              <input
                id="editor-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Alex Smith"
                maxLength={100}
                required
                disabled={sendingInvite || !!deletingUserId}
              />
            </div>

            <div className="admin-users-field">
              <label htmlFor="editor-email">Email address</label>
              <input
                id="editor-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex@example.com"
                required
                disabled={sendingInvite || !!deletingUserId}
              />
            </div>
          </div>

          <div className="admin-users-invite-footer">
            <p>
              Invited users will receive an email from Supabase to accept their
              invitation and set up access.
            </p>

            <button
              type="submit"
              className="admin-users-invite-button"
              disabled={sendingInvite || !!deletingUserId}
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
                {users.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <div className="admin-users-user-cell">
                        <div className="admin-users-avatar">
                          {(user.display_name || user.email || "?")
                            .charAt(0)
                            .toUpperCase()}
                        </div>

                        <div className="admin-users-user-info">
                          <strong>{user.display_name || "Unnamed user"}</strong>
                          <span>{user.email || "No email available"}</span>
                        </div>
                      </div>
                    </td>

                    <td>
                      <span
                        className={`admin-users-role admin-users-role-${user.role}`}
                      >
                        {user.role}
                      </span>
                    </td>

                    <td>{formatDate(user.created_at)}</td>

                    <td className="admin-users-actions-cell">
                      {user.role === "pending" ? (
                        <button
                          type="button"
                          className="user-delete-button"
                          title="Delete pending invitation"
                          aria-label={`Delete invitation for ${
                            user.email || user.display_name || "this user"
                          }`}
                          onClick={() => void deleteEditorInvite(user)}
                          disabled={
                            sendingInvite ||
                            (!!deletingUserId && deletingUserId !== user.id)
                          }
                        >
                          {deletingUserId === user.id ? (
                            <span className="user-delete-loading">...</span>
                          ) : (
                            <Trash2 size={16} />
                          )}
                        </button>
                      ) : (
                        <span className="admin-users-no-action">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
