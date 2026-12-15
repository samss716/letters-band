import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import { type SiteContent } from "../../hooks/useSiteContent";
import AssetDropZone, { type AssetKey } from "../components/AssetDropZone";

type ContentKey =
  | "abt_text_header"
  | "abt_text_body"
  | "hp_text_header"
  | "hp_text_body"
  | "shws_text_header"
  | "shws_text_body"
  | "shws_tagline"
  | "music_text_header"
  | "music_text_body"
  | "audio_track"
  | "audio_title"
  | "audio_number"
  | "hero_image"
  | "band_img_ABT"
  | "band_img_HP"
  | "band_img_SHWS"
  | "hero_music";

type ContentForm = Pick<SiteContent, ContentKey>;

const textSections: {
  title: string;
  description: string;
  fields: {
    key: ContentKey;
    label: string;
    multiline?: boolean;
  }[];
}[] = [
  {
    title: "Homepage",
    description: "Main landing page text.",
    fields: [
      { key: "hp_text_header", label: "Homepage heading" },
      { key: "hp_text_body", label: "Homepage body", multiline: true },
    ],
  },
  {
    title: "About",
    description: "Text displayed on the About page.",
    fields: [
      { key: "abt_text_header", label: "About heading" },
      { key: "abt_text_body", label: "About body", multiline: true },
    ],
  },
  {
    title: "Shows",
    description: "Text displayed above the upcoming performances.",
    fields: [
      { key: "shws_text_header", label: "Shows heading" },
      { key: "shws_tagline", label: "Shows tagline" },
      { key: "shws_text_body", label: "Shows body", multiline: true },
    ],
  },
  {
    title: "Music",
    description: "Text displayed on the Music page.",
    fields: [
      { key: "music_text_header", label: "Music heading" },
      { key: "music_text_body", label: "Music body", multiline: true },
    ],
  },
];

const assetFields: {
  key: ContentKey;
  label: string;
  type: "image" | "audio" | "text";
}[] = [
  { key: "hero_image", label: "Homepage hero image", type: "image" },
  { key: "band_img_HP", label: "Homepage band image", type: "image" },
  { key: "band_img_ABT", label: "About page image", type: "image" },
  { key: "band_img_SHWS", label: "Shows page image", type: "image" },
  { key: "hero_music", label: "Music page hero image", type: "image" },
  { key: "audio_track", label: "Audio file path", type: "audio" },
  { key: "audio_title", label: "Track title", type: "text" },
];

export default function ManageContent() {
  const [content, setContent] = useState<ContentForm | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function fetchContent() {
      setLoading(true);
      setError(null);

      const { data, error } = await supabase
        .from("site_content")
        .select("*")
        .eq("id", 1)
        .maybeSingle();

      if (cancelled) return;

      if (error) {
        setError(error.message);
      } else if (!data) {
        setError("No site content row was found. Expected a row with id = 1.");
      } else {
        setContent(data as ContentForm);
      }

      setLoading(false);
    }

    fetchContent();

    return () => {
      cancelled = true;
    };
  }, []);

  function updateField(key: ContentKey, value: string) {
    setContent((current) => (current ? { ...current, [key]: value } : current));
    setSuccess("");
  }

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!content) return;

    setSaving(true);
    setError(null);
    setSuccess("");

    const { error } = await supabase
      .from("site_content")
      .update({
        ...content,
        audio_number: content.audio_number,
        updated_at: new Date().toISOString(),
      })
      .eq("id", 1);

    if (error) {
      console.error("Error updating site content:", error);
      setError(error.message);
    } else {
      setSuccess("Website content saved successfully.");
    }

    setSaving(false);
  }

  if (loading) {
    return <p className="admin-empty-state">Loading website content...</p>;
  }

  if (!content) {
    return (
      <div className="admin-message admin-message-error">
        {error || "Unable to load website content."}
      </div>
    );
  }

  async function saveAssetPath(key: AssetKey, path: string) {
    const { error } = await supabase
      .from("site_content")
      .update({
        [key]: path,
        updated_at: new Date().toISOString(),
      })
      .eq("id", 1);

    if (error) {
      throw error;
    }

    setContent((current) => (current ? { ...current, [key]: path } : current));
  }

  return (
    <div className="manage-content">
      <div className="admin-page-heading">
        <div>
          <h2>Site Content</h2>
          <p>
            Update the text and asset references displayed across the public
            website.
          </p>
        </div>
      </div>

      {error && (
        <div className="admin-message admin-message-error">{error}</div>
      )}

      {success && (
        <div className="admin-message admin-message-success">{success}</div>
      )}

      <form onSubmit={handleSave}>
        {textSections.map((section) => (
          <section className="admin-panel" key={section.title}>
            <div className="admin-panel-heading">
              <div>
                <h3>{section.title}</h3>
                <p>{section.description}</p>
              </div>
            </div>

            <div className="admin-content-fields">
              {section.fields.map((field) => (
                <label className="admin-content-field" key={field.key}>
                  <span>{field.label}</span>

                  {field.multiline ? (
                    <textarea
                      rows={5}
                      value={content[field.key] ?? ""}
                      onChange={(e) => updateField(field.key, e.target.value)}
                    />
                  ) : (
                    <input
                      type="text"
                      value={content[field.key] ?? ""}
                      onChange={(e) => updateField(field.key, e.target.value)}
                    />
                  )}

                  <small>Database field: {field.key}</small>
                </label>
              ))}
            </div>
          </section>
        ))}

        <section className="admin-panel">
          <div className="admin-panel-heading">
            <div>
              <h3>Images & Audio</h3>
              <p>
                Drop a replacement file into the corresponding slot. Files are
                uploaded to your Supabase Storage bucket.
              </p>
            </div>
          </div>

          <div className="admin-content-fields">
            {assetFields.map((field) => {
              if (field.type === "text") {
                return (
                  <label className="admin-content-field" key={field.key}>
                    <span>{field.label}</span>
                    <input
                      type="text"
                      value={content[field.key] ?? ""}
                      onChange={(e) => updateField(field.key, e.target.value)}
                    />
                    <small>Database field: {field.key}</small>
                  </label>
                );
              }

              return (
                <AssetDropZone
                  key={field.key}
                  fieldKey={field.key as AssetKey}
                  label={field.label}
                  value={content[field.key] as string | null}
                  type={field.type}
                  onUploaded={(path) =>
                    saveAssetPath(field.key as AssetKey, path)
                  }
                />
              );
            })}
          </div>

          <label className="admin-content-field admin-audio-number">
            <span>Track number</span>
            <input
              type="number"
              min="0"
              value={content.audio_number ?? ""}
              onChange={(e) =>
                setContent((current) =>
                  current
                    ? {
                        ...current,
                        audio_number:
                          e.target.value === "" ? null : Number(e.target.value),
                      }
                    : current,
                )
              }
            />
            <small>Database field: audio_number</small>
          </label>
        </section>

        <div className="admin-save-bar">
          <button
            type="submit"
            className="admin-primary-button"
            disabled={saving}
          >
            {saving ? "Saving..." : "Save Website Content"}
          </button>
        </div>
      </form>
    </div>
  );
}
