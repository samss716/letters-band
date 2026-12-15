import { useRef, useState } from "react";
import { supabase } from "../../lib/supabase";
import { getSiteImageUrl, getSiteAudioUrl } from "../../hooks/useSiteContent";

// Database columns that can receive uploaded files.
export type AssetKey =
  | "hero_image"
  | "band_img_HP"
  | "band_img_ABT"
  | "band_img_SHWS"
  | "hero_music"
  | "audio_track";

interface AssetDropZoneProps {
  fieldKey: AssetKey;
  label: string;
  value: string | null;
  type: "image" | "audio";
  onUploaded: (path: string) => Promise<void>;
}

export default function AssetDropZone({
  fieldKey,
  label,
  value,
  type,
  onUploaded,
}: AssetDropZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const accept = type === "image" ? "image/*" : "audio/*";

  // =========================================
  // FILE UPLOAD
  // =========================================

  async function uploadFile(file: File) {
    setError("");
    setSuccess("");

    // Prevent multiple uploads at once.
    if (uploading) return;

    // Validate file type.
    if (type === "image" && !file.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      return;
    }

    if (type === "audio" && !file.type.startsWith("audio/")) {
      setError("Please select a valid audio file.");
      return;
    }

    // File size limits.
    const maxSize = type === "image" ? 20 * 1024 * 1024 : 100 * 1024 * 1024;

    if (file.size > maxSize) {
      setError(
        type === "image"
          ? "Images must be 20 MB or smaller."
          : "Audio files must be 100 MB or smaller.",
      );
      return;
    }

    setUploading(true);

    // Clean filename for Storage.
    const safeName = file.name
      .normalize("NFKD")
      .replace(/[^a-zA-Z0-9._-]/g, "-")
      .replace(/-+/g, "-");

    // Organize uploads into folders.
    const folder = type === "image" ? "images" : "audio";

    // Generate a unique path so existing files are preserved.
    const path = `${folder}/${fieldKey}/${crypto.randomUUID()}-${safeName}`;

    let uploadSucceeded = false;

    try {
      // Upload file to Supabase Storage.
      const { error: uploadError } = await supabase.storage
        .from("site-images")
        .upload(path, file, {
          cacheControl: "3600",
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) {
        throw uploadError;
      }

      uploadSucceeded = true;

      // Update the corresponding site_content database field.
      await onUploaded(path);

      setSuccess("Successfully replaced asset!");
    } catch (uploadError) {
      console.error("Asset upload failed:", uploadError);

      // If the database update failed after uploading,
      // remove the unused uploaded file.
      if (uploadSucceeded) {
        const { error: removeError } = await supabase.storage
          .from("site-images")
          .remove([path]);

        if (removeError) {
          console.error("Could not clean up uploaded file:", removeError);
        }
      }

      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "Something went wrong while uploading the file.",
      );
    } finally {
      setUploading(false);

      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  }

  // =========================================
  // DRAG AND DROP
  // =========================================

  function handleDragOver(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
    setDragging(true);
  }

  function handleDragLeave(e: React.DragEvent<HTMLDivElement>) {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setDragging(false);
    }
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);

    if (uploading) return;

    const file = e.dataTransfer.files?.[0];

    if (file) {
      uploadFile(file);
    }
  }

  // =========================================
  // CLICK TO BROWSE
  // =========================================

  function handleBrowse() {
    if (!uploading) {
      inputRef.current?.click();
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleBrowse();
    }
  }

  // =========================================
  // PREVIEW URL
  // =========================================

  const previewUrl = value
    ? type === "image"
      ? getSiteImageUrl(value)
      : getSiteAudioUrl(value)
    : "";

  // =========================================
  // COMPONENT
  // =========================================

  return (
    <div className="admin-asset-slot">
      {/* SLOT LABEL */}
      <div className="admin-asset-target-heading">
        <strong>{label}</strong>
        <span>{fieldKey}</span>
      </div>

      {/* DROP ZONE */}
      <div
        className={`
          admin-asset-target
          ${dragging ? "dragging" : ""}
          ${uploading ? "uploading" : ""}
          ${value ? "has-asset" : "empty"}
        `}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={handleBrowse}
        onKeyDown={handleKeyDown}
        role="button"
        tabIndex={0}
        aria-label={`Drop a replacement ${type} or click to browse for ${label}`}
        aria-busy={uploading}
      >
        {/* HIDDEN FILE INPUT */}
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          hidden
          disabled={uploading}
          onChange={(e) => {
            const file = e.target.files?.[0];

            if (file) {
              uploadFile(file);
            }
          }}
        />

        {/* IMAGE PREVIEW */}
        {value && type === "image" && (
          <>
            <img
              className="admin-asset-target-image"
              src={previewUrl}
              alt={label}
            />

            <div className="admin-asset-target-overlay">
              <span className="admin-asset-target-icon">
                <svg
                  viewBox="0 0 24 24"
                  width="30"
                  height="30"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 16V3" />
                  <path d="m7 8 5-5 5 5" />
                  <path d="M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" />
                </svg>
              </span>

              <strong>
                {dragging ? "Drop to replace image" : "Drop image to replace"}
              </strong>

              <span>or click to browse files</span>
            </div>
          </>
        )}

        {/* AUDIO PREVIEW */}
        {value && type === "audio" && (
          <div className="admin-asset-audio-target">
            <span className="admin-asset-target-icon">♫</span>

            <strong>{value.split("/").pop()}</strong>

            <audio
              controls
              preload="none"
              src={previewUrl}
              onClick={(e) => e.stopPropagation()}
            />

            <span>Drop new audio here to replace</span>
          </div>
        )}

        {/* EMPTY SLOT */}
        {!value && (
          <div className="admin-asset-empty-target">
            <span className="admin-asset-target-icon">＋</span>

            <strong>
              {dragging ? `Drop ${type} to upload` : `Drop ${type} here`}
            </strong>

            <span>or click to browse files</span>
          </div>
        )}

        {/* UPLOAD PROGRESS OVERLAY */}
        {uploading && (
          <div className="admin-asset-upload-overlay">
            <span className="admin-asset-target-icon">↻</span>
            <strong>Uploading replacement...</strong>
            <span>Please wait while we update this slot.</span>
          </div>
        )}
      </div>

      {/* CURRENT STORAGE PATH */}
      {value && (
        <div className="admin-asset-current-path">
          Current file: <code>{value}</code>
        </div>
      )}

      {/* FEEDBACK */}
      {error && (
        <p className="admin-asset-error" role="alert">
          {error}
        </p>
      )}

      {success && (
        <p className="admin-asset-success" role="status">
          {success}
        </p>
      )}
    </div>
  );
}
