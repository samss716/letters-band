import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import type { Show } from "../../hooks/useShows";
import { formatShowDate } from "../../hooks/useShows";

const emptyForm = {
  date: "",
  venue: "",
  city: "",
  state: "",
  ticket_url: "",
  notes: "",
  is_published: false,
};

type ShowForm = typeof emptyForm;

export default function ManageShows() {
  const [shows, setShows] = useState<Show[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState<ShowForm>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);

  // Fetch ALL shows, including drafts and past performances.
  async function fetchShows() {
    setLoading(true);
    setError(null);

    const { data, error } = await supabase
      .from("shows")
      .select("*")
      .order("date", { ascending: true });

    if (error) {
      console.error("Error fetching shows:", error);
      setError(error.message);
      setShows([]);
    } else {
      setShows((data ?? []) as Show[]);
    }

    setLoading(false);
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchShows();
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function updateField<K extends keyof ShowForm>(field: K, value: ShowForm[K]) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function openNewShow() {
    setEditingId(null);
    setForm(emptyForm);
    setError(null);
    setSuccess("");
    setShowForm(true);
  }

  function openEditShow(show: Show) {
    setEditingId(show.id);

    setForm({
      date: show.date,
      venue: show.venue,
      city: show.city,
      state: show.state,
      ticket_url: show.ticket_url ?? "",
      notes: show.notes ?? "",
      is_published: show.is_published,
    });

    setError(null);
    setSuccess("");
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setSaving(true);
    setError(null);
    setSuccess("");

    const showData = {
      date: form.date,
      venue: form.venue.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      ticket_url: form.ticket_url.trim() || null,
      notes: form.notes.trim() || null,
      is_published: form.is_published,
    };

    const result =
      editingId !== null
        ? await supabase.from("shows").update(showData).eq("id", editingId)
        : await supabase.from("shows").insert(showData);

    if (result.error) {
      console.error("Error saving show:", result.error);
      setError(result.error.message);
      setSaving(false);
      return;
    }

    await fetchShows();

    setSuccess(
      editingId !== null
        ? "Show updated successfully."
        : "New show added successfully.",
    );

    setSaving(false);
    closeForm();
    setSuccess(
      editingId !== null
        ? "Show updated successfully."
        : "New show added successfully.",
    );
  }

  async function togglePublished(show: Show) {
    setError(null);
    setSuccess("");

    const { error } = await supabase
      .from("shows")
      .update({ is_published: !show.is_published })
      .eq("id", show.id);

    if (error) {
      setError(error.message);
      return;
    }

    setSuccess(show.is_published ? "Show unpublished." : "Show published.");

    await fetchShows();
  }

  async function deleteShow(show: Show) {
    const confirmed = window.confirm(
      `Are you sure you want to delete the show at ${show.venue}? This cannot be undone.`,
    );

    if (!confirmed) return;

    setError(null);
    setSuccess("");

    const { error } = await supabase.from("shows").delete().eq("id", show.id);

    if (error) {
      setError(error.message);
      return;
    }

    setSuccess("Show deleted successfully.");
    await fetchShows();
  }

  return (
    <div className="manage-shows">
      <div className="admin-page-heading">
        <div>
          <h2>Manage Shows</h2>
          <p>
            Add performances, update show information, and control which events
            appear publicly.
          </p>
        </div>

        <button className="admin-primary-button" onClick={openNewShow}>
          + Add Show
        </button>
      </div>

      {error && (
        <div className="admin-message admin-message-error">{error}</div>
      )}

      {success && (
        <div className="admin-message admin-message-success">{success}</div>
      )}

      {showForm && (
        <section className="admin-panel admin-show-form">
          <div className="admin-panel-heading">
            <div>
              <h3>{editingId !== null ? "Edit Show" : "Add New Show"}</h3>
              <p>Enter the performance details below.</p>
            </div>

            <button
              type="button"
              className="admin-secondary-button"
              onClick={closeForm}
            >
              Cancel
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="admin-form-grid">
              <label>
                Show Date *
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => updateField("date", e.target.value)}
                  required
                />
              </label>

              <label>
                Venue *
                <input
                  type="text"
                  value={form.venue}
                  onChange={(e) => updateField("venue", e.target.value)}
                  placeholder="Venue name"
                  required
                />
              </label>

              <label>
                City *
                <input
                  type="text"
                  value={form.city}
                  onChange={(e) => updateField("city", e.target.value)}
                  placeholder="Denton"
                  required
                />
              </label>

              <label>
                State *
                <input
                  type="text"
                  value={form.state}
                  onChange={(e) => updateField("state", e.target.value)}
                  placeholder="TX"
                  required
                />
              </label>

              <label className="admin-form-full">
                Ticket URL
                <input
                  type="url"
                  value={form.ticket_url}
                  onChange={(e) => updateField("ticket_url", e.target.value)}
                  placeholder="https://..."
                />
              </label>

              <label className="admin-form-full">
                Internal Notes
                <textarea
                  value={form.notes}
                  onChange={(e) => updateField("notes", e.target.value)}
                  placeholder="Optional notes for the band..."
                  rows={3}
                />
              </label>
            </div>

            <label className="admin-checkbox-label">
              <input
                type="checkbox"
                checked={form.is_published}
                onChange={(e) => updateField("is_published", e.target.checked)}
              />
              Publish this show on the public website
            </label>

            <div className="admin-form-actions">
              <button
                type="button"
                className="admin-secondary-button"
                onClick={closeForm}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="admin-primary-button"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingId !== null
                  ? "Save Changes"
                  : "Create Show"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="admin-panel">
        <div className="admin-panel-heading">
          <div>
            <h3>All Performances</h3>
            <p>{shows.length} total shows</p>
          </div>
        </div>

        {loading ? (
          <p className="admin-empty-state">Loading shows...</p>
        ) : shows.length === 0 ? (
          <div className="admin-empty-state">
            <h3>No shows yet</h3>
            <p>Add your first performance to get started.</p>
          </div>
        ) : (
          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Venue</th>
                  <th>Location</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {shows.map((show) => (
                  <tr key={show.id}>
                    <td>{formatShowDate(show.date)}</td>

                    <td>
                      <strong>{show.venue}</strong>
                    </td>

                    <td>
                      {show.city}, {show.state}
                    </td>

                    <td>
                      <span
                        className={`admin-show-status ${
                          show.is_published ? "published" : "draft"
                        }`}
                      >
                        {show.is_published ? "Published" : "Draft"}
                      </span>
                    </td>

                    <td>
                      <div className="admin-table-actions">
                        <button
                          className="admin-text-button"
                          onClick={() => openEditShow(show)}
                        >
                          Edit
                        </button>

                        <button
                          className="admin-text-button"
                          onClick={() => togglePublished(show)}
                        >
                          {show.is_published ? "Unpublish" : "Publish"}
                        </button>

                        <button
                          className="admin-text-button danger"
                          onClick={() => deleteShow(show)}
                        >
                          Delete
                        </button>
                      </div>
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
