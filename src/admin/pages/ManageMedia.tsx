import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { DragEvent } from "react";
import type { FileObject } from "@supabase/storage-js";
import { supabase } from "../../lib/supabase";

const BUCKET = "site-images";
const PAGE_SIZE = 100;

type MediaType = "image" | "audio" | "other";
type MediaFilter = "all" | "images" | "audio";

type SiteAssetKey =
  | "hero_image"
  | "band_img_HP"
  | "band_img_ABT"
  | "band_img_SHWS"
  | "hero_music"
  | "audio_track";

interface MediaAsset {
  name: string;
  path: string;
  type: MediaType;
  size: number | null;
  updatedAt: string | null;
  mimeType: string;
}

type SiteAssignments = Record<SiteAssetKey, string | null>;

const EMPTY_ASSIGNMENTS: SiteAssignments = {
  hero_image: null,
  band_img_HP: null,
  band_img_ABT: null,
  band_img_SHWS: null,
  hero_music: null,
  audio_track: null,
};

const ASSET_DESTINATIONS: {
  key: SiteAssetKey;
  label: string;
  type: "image" | "audio";
}[] = [
  { key: "hero_image", label: "Homepage — Hero Image", type: "image" },
  { key: "band_img_HP", label: "Homepage — Band Image", type: "image" },
  { key: "band_img_ABT", label: "About — Band Image", type: "image" },
  { key: "band_img_SHWS", label: "Shows — Band Image", type: "image" },
  { key: "hero_music", label: "Music — Hero Image", type: "image" },
  { key: "audio_track", label: "Music — Audio Track", type: "audio" },
];

function getMediaType(name: string, mimeType = ""): MediaType {
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.startsWith("audio/")) return "audio";

  const extension = name.split(".").pop()?.toLowerCase() ?? "";

  const imageExtensions = ["jpg", "jpeg", "png", "gif", "webp", "avif", "svg"];

  const audioExtensions = ["mp3", "wav", "ogg", "m4a", "aac", "flac"];

  if (imageExtensions.includes(extension)) return "image";
  if (audioExtensions.includes(extension)) return "audio";

  return "other";
}

function formatFileSize(bytes: number | null) {
  if (bytes === null || !Number.isFinite(bytes)) {
    return "Size unavailable";
  }

  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatFileDate(date: string | null) {
  if (!date) return "Date unavailable";

  return new Date(date).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function safeFileName(name: string) {
  return name
    .normalize("NFKD")
    .replace(/[^a-zA-Z0-9._-]/g, "-")
    .replace(/-+/g, "-");
}

export default function ManageMedia() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [assignments, setAssignments] =
    useState<SiteAssignments>(EMPTY_ASSIGNMENTS);

  const [assignmentDrafts, setAssignmentDrafts] = useState<
    Record<string, SiteAssetKey | "">
  >({});

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);

  const [filter, setFilter] = useState<MediaFilter>("all");
  const [search, setSearch] = useState("");

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [savingAssignment, setSavingAssignment] = useState<string | null>(null);

  // =========================================
  // LOAD MEDIA FROM SUPABASE STORAGE
  // =========================================

  const loadAssets = useCallback(async (showRefresh = false) => {
    if (showRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const foundAssets: MediaAsset[] = [];

      async function readFolder(folder: string) {
        let offset = 0;

        while (true) {
          const { data, error: listError } = await supabase.storage
            .from(BUCKET)
            .list(folder, {
              limit: PAGE_SIZE,
              offset,
              sortBy: { column: "name", order: "asc" },
            });

          if (listError) throw listError;

          const entries = data ?? [];

          for (const entry of entries as FileObject[]) {
            if (entry.name === ".emptyFolderPlaceholder") continue;

            const path = folder ? `${folder}/${entry.name}` : entry.name;

            if (entry.id === null && !entry.metadata) {
              await readFolder(path);
              continue;
            }

            const metadata = entry.metadata as {
              size?: number;
              mimetype?: string;
            } | null;

            const mimeType = metadata?.mimetype ?? "";

            foundAssets.push({
              name: entry.name,
              path,
              type: getMediaType(entry.name, mimeType),
              size: metadata?.size ?? null,
              updatedAt: entry.updated_at ?? entry.created_at ?? null,
              mimeType,
            });
          }

          if (entries.length < PAGE_SIZE) break;
          offset += PAGE_SIZE;
        }
      }

      await readFolder("");

      foundAssets.sort((a, b) => a.name.localeCompare(b.name));

      setAssets(foundAssets);
    } catch (loadError) {
      console.error("Unable to load media:", loadError);

      setError(
        loadError instanceof Error
          ? loadError.message
          : "Unable to load your media library.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // =========================================
  // LOAD CURRENT WEBSITE ASSIGNMENTS
  // =========================================

  const loadAssignments = useCallback(async () => {
    const { data, error: assignmentError } = await supabase
      .from("site_content")
      .select(
        "hero_image, band_img_HP, band_img_ABT, band_img_SHWS, hero_music, audio_track",
      )
      .eq("id", 1)
      .maybeSingle();

    if (assignmentError) {
      console.error("Unable to load assignments:", assignmentError);
      setError(assignmentError.message);
      return;
    }

    if (!data) {
      setError("Could not find the site_content record with id = 1.");
      return;
    }

    setAssignments({
      hero_image: data.hero_image,
      band_img_HP: data.band_img_HP,
      band_img_ABT: data.band_img_ABT,
      band_img_SHWS: data.band_img_SHWS,
      hero_music: data.hero_music,
      audio_track: data.audio_track,
    });
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadAssets();
      void loadAssignments();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadAssets, loadAssignments]);

  async function refreshLibrary() {
    await Promise.all([loadAssets(true), loadAssignments()]);
  }

  // =========================================
  // UPLOAD FILES
  // =========================================

  async function uploadFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList);

    if (!files.length || uploading) return;

    setUploading(true);
    setError("");
    setNotice("");

    let successfulUploads = 0;
    const failedUploads: string[] = [];

    for (const file of files) {
      const type = getMediaType(file.name, file.type);

      if (type === "other") {
        failedUploads.push(`${file.name}: unsupported file type`);
        continue;
      }

      const maxSize = type === "image" ? 20 * 1024 * 1024 : 100 * 1024 * 1024;

      if (file.size > maxSize) {
        failedUploads.push(
          `${file.name}: exceeds the ${
            type === "image" ? "20 MB" : "100 MB"
          } limit`,
        );
        continue;
      }

      const folder = type === "image" ? "images" : "audio";

      const path = `${folder}/${crypto.randomUUID()}-${safeFileName(
        file.name,
      )}`;

      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(path, file, {
          cacheControl: "3600",
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) {
        failedUploads.push(`${file.name}: ${uploadError.message}`);
      } else {
        successfulUploads++;
      }
    }

    setUploading(false);

    if (successfulUploads > 0) {
      setNotice(
        `${successfulUploads} file${
          successfulUploads === 1 ? "" : "s"
        } uploaded successfully.`,
      );

      await loadAssets(true);
    }

    if (failedUploads.length > 0) {
      setError(failedUploads.join("\n"));
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  // =========================================
  // DRAG AND DROP
  // =========================================

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);

    if (e.dataTransfer.files.length > 0) {
      void uploadFiles(e.dataTransfer.files);
    }
  }

  // =========================================
  // FILTER AND SEARCH
  // =========================================

  const filteredAssets = useMemo(() => {
    return assets.filter((asset) => {
      const matchesFilter =
        filter === "all" ||
        (filter === "images" && asset.type === "image") ||
        (filter === "audio" && asset.type === "audio");

      const matchesSearch =
        asset.name.toLowerCase().includes(search.toLowerCase()) ||
        asset.path.toLowerCase().includes(search.toLowerCase());

      return matchesFilter && matchesSearch;
    });
  }, [assets, filter, search]);

  const imageCount = assets.filter((asset) => asset.type === "image").length;

  const audioCount = assets.filter((asset) => asset.type === "audio").length;

  // =========================================
  // COPY STORAGE PATH
  // =========================================

  async function copyPath(path: string) {
    try {
      await navigator.clipboard.writeText(path);
      setNotice("Storage path copied.");
      setError("");
    } catch {
      setError("Unable to copy the path. Please copy it manually.");
    }
  }

  // =========================================
  // GET DESTINATIONS FOR AN ASSET
  // =========================================

  function getAssetAssignments(asset: MediaAsset) {
    return ASSET_DESTINATIONS.filter(
      (destination) => assignments[destination.key] === asset.path,
    );
  }

  // =========================================
  // SAFELY DELETE AN UNASSIGNED FILE
  // =========================================

  async function deleteAsset(asset: MediaAsset) {
    setError("");
    setNotice("");

    // 1. Check the current assignments directly in Supabase.
    const { data, error: checkError } = await supabase
      .from("site_content")
      .select(
        "hero_image, band_img_HP, band_img_ABT, band_img_SHWS, hero_music, audio_track",
      )
      .eq("id", 1)
      .maybeSingle();

    if (checkError) {
      setError(`Could not verify file usage: ${checkError.message}`);
      return;
    }

    if (!data) {
      setError("Could not verify file usage. Site content record not found.");
      return;
    }

    // 2. Find every destination currently using this file.
    const activeAssignments = ASSET_DESTINATIONS.filter(
      (destination) => data[destination.key] === asset.path,
    );

    // 3. Never delete a file that is still assigned.
    if (activeAssignments.length > 0) {
      setError(
        `Cannot delete "${
          asset.name
        }". It is still assigned to: ${activeAssignments
          .map((item) => item.label)
          .join(", ")}. Unassign it first.`,
      );

      await loadAssignments();
      return;
    }

    // 4. Confirm the exact filename.
    const confirmed = window.confirm(
      `Permanently delete "${asset.name}"?\n\n` +
        `Storage path: ${asset.path}\n\n` +
        `This cannot be undone.`,
    );

    if (!confirmed) return;

    setSavingAssignment(`${asset.path}:delete`);

    // 5. Remove the file from Supabase Storage.
    const { error: deleteError } = await supabase.storage
      .from(BUCKET)
      .remove([asset.path]);

    setSavingAssignment(null);

    if (deleteError) {
      console.error("Media deletion failed:", deleteError);
      setError(`Unable to delete "${asset.name}": ${deleteError.message}`);
      return;
    }

    // 6. Update the interface.
    setAssignmentDrafts((previous) => {
      const next = { ...previous };
      delete next[asset.path];
      return next;
    });

    setNotice(`"${asset.name}" was permanently deleted.`);

    await refreshLibrary();
  }

  // =========================================
  // ASSIGN AN ASSET TO A DESTINATION
  // =========================================

  async function assignAsset(asset: MediaAsset, destinationKey: SiteAssetKey) {
    const destination = ASSET_DESTINATIONS.find(
      (item) => item.key === destinationKey,
    );

    if (!destination) return;

    if (destination.type !== asset.type) {
      setError(`This destination requires a ${destination.type} file.`);
      return;
    }

    const existingPath = assignments[destinationKey];

    if (existingPath && existingPath !== asset.path) {
      const confirmed = window.confirm(
        `This destination already has an assigned file.\n\n` +
          `Assigning "${asset.name}" will replace it.\n\nContinue?`,
      );

      if (!confirmed) return;
    }

    setSavingAssignment(`${asset.path}:${destinationKey}`);
    setError("");
    setNotice("");

    const { error: updateError } = await supabase
      .from("site_content")
      .update({
        [destinationKey]: asset.path,
        updated_at: new Date().toISOString(),
      })
      .eq("id", 1);

    setSavingAssignment(null);

    if (updateError) {
      console.error("Asset assignment failed:", updateError);
      setError(updateError.message);
      return;
    }

    setAssignments((previous) => ({
      ...previous,
      [destinationKey]: asset.path,
    }));

    setAssignmentDrafts((previous) => ({
      ...previous,
      [asset.path]: "",
    }));

    setNotice(`"${asset.name}" assigned to ${destination.label}.`);
  }

  // =========================================
  // REMOVE AN ASSIGNMENT
  // =========================================

  async function unassignAsset(
    asset: MediaAsset,
    destinationKey: SiteAssetKey,
  ) {
    const destination = ASSET_DESTINATIONS.find(
      (item) => item.key === destinationKey,
    );

    if (!destination) return;

    const confirmed = window.confirm(
      `Remove "${asset.name}" from ${destination.label}?\n\n` +
        `The file will remain in your media library.`,
    );

    if (!confirmed) return;

    const saveKey = `${asset.path}:remove:${destinationKey}`;

    setSavingAssignment(saveKey);
    setError("");
    setNotice("");

    const { error: updateError } = await supabase
      .from("site_content")
      .update({
        [destinationKey]: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", 1);

    setSavingAssignment(null);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setAssignments((previous) => ({
      ...previous,
      [destinationKey]: null,
    }));

    setNotice(`Removed assignment from ${destination.label}.`);
  }

  // =========================================
  // RENDER
  // =========================================

  return (
    <div className="admin-media-page">
      {/* PAGE INTRO */}

      <div className="admin-media-intro">
        <div>
          <span className="admin-media-eyebrow">ASSET MANAGEMENT</span>

          <h2>Your Media Library</h2>

          <p>
            Upload, browse, organize, and assign the images and audio used
            throughout your website.
          </p>
        </div>

        <button
          type="button"
          className="admin-media-refresh"
          onClick={() => void refreshLibrary()}
          disabled={loading || refreshing || uploading}
        >
          ↻ {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {/* SUMMARY */}

      <div className="admin-media-stats">
        <div className="admin-media-stat">
          <span>ALL FILES</span>
          <strong>{assets.length}</strong>
        </div>

        <div className="admin-media-stat">
          <span>IMAGES</span>
          <strong>{imageCount}</strong>
        </div>

        <div className="admin-media-stat">
          <span>AUDIO</span>
          <strong>{audioCount}</strong>
        </div>
      </div>

      {/* UPLOAD AREA */}

      <div
        className={`admin-media-upload ${dragging ? "dragging" : ""} ${
          uploading ? "uploading" : ""
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          if (!uploading) setDragging(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setDragging(false);
          }
        }}
        onDrop={handleDrop}
        onClick={() => {
          if (!uploading) fileInputRef.current?.click();
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (!uploading) fileInputRef.current?.click();
          }
        }}
        aria-label="Upload images or audio files"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,audio/*"
          multiple
          hidden
          disabled={uploading}
          onChange={(e) => {
            if (e.target.files) {
              void uploadFiles(e.target.files);
            }
          }}
        />

        <div className="admin-media-upload-icon">↥</div>

        <strong>
          {uploading
            ? "Uploading files..."
            : dragging
            ? "Drop files to upload"
            : "Drop your files here"}
        </strong>

        <span>
          {uploading
            ? "Please wait while your files are uploaded."
            : "Drag images or audio here, or click to browse your computer."}
        </span>

        {!uploading && <small>Images up to 20 MB · Audio up to 100 MB</small>}
      </div>

      {/* FEEDBACK */}

      {notice && (
        <div className="admin-media-notice" role="status">
          {notice}
        </div>
      )}

      {error && (
        <div className="admin-media-error" role="alert">
          {error}
        </div>
      )}

      {/* LIBRARY TOOLBAR */}

      <div className="admin-media-toolbar">
        <div>
          <h3>Library</h3>
          <span>{filteredAssets.length} files</span>
        </div>

        <input
          type="search"
          className="admin-media-search"
          placeholder="Search filenames..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search media files"
        />
      </div>

      {/* FILTERS */}

      <div className="admin-media-filters">
        <button
          type="button"
          className={filter === "all" ? "active" : ""}
          onClick={() => setFilter("all")}
        >
          All files
        </button>

        <button
          type="button"
          className={filter === "images" ? "active" : ""}
          onClick={() => setFilter("images")}
        >
          Images
        </button>

        <button
          type="button"
          className={filter === "audio" ? "active" : ""}
          onClick={() => setFilter("audio")}
        >
          Audio
        </button>
      </div>

      {/* ASSET GRID */}

      {loading ? (
        <div className="admin-media-empty">Loading your media library...</div>
      ) : filteredAssets.length === 0 ? (
        <div className="admin-media-empty">
          <span>▧</span>

          <strong>
            {assets.length === 0
              ? "Your library is empty"
              : "No matching files"}
          </strong>

          <p>
            {assets.length === 0
              ? "Upload your first image or audio file above."
              : "Try another search or filter."}
          </p>
        </div>
      ) : (
        <div className="admin-media-grid">
          {filteredAssets.map((asset) => {
            const { data } = supabase.storage
              .from(BUCKET)
              .getPublicUrl(asset.path);

            const currentAssignments = getAssetAssignments(asset);

            const compatibleDestinations = ASSET_DESTINATIONS.filter(
              (destination) => destination.type === asset.type,
            );

            const selectedDestination = assignmentDrafts[asset.path] ?? "";

            const saving =
              savingAssignment?.startsWith(`${asset.path}:`) ?? false;

            return (
              <article className="admin-media-card" key={asset.path}>
                {/* PREVIEW */}

                <div className="admin-media-preview">
                  {asset.type === "image" ? (
                    <img src={data.publicUrl} alt={asset.name} loading="lazy" />
                  ) : asset.type === "audio" ? (
                    <div className="admin-media-audio">
                      <span>♫</span>
                      <audio controls preload="none" src={data.publicUrl} />
                    </div>
                  ) : (
                    <div className="admin-media-other">
                      <span>▤</span>
                      <small>FILE</small>
                    </div>
                  )}
                </div>

                {/* FILE INFORMATION */}

                <div className="admin-media-card-info">
                  <div className="admin-media-file-name" title={asset.name}>
                    {asset.name}
                  </div>

                  <div className="admin-media-file-meta">
                    <span>{asset.type.toUpperCase()}</span>
                    <span>{formatFileSize(asset.size)}</span>
                  </div>

                  <div className="admin-media-file-date">
                    Updated {formatFileDate(asset.updatedAt)}
                  </div>

                  {/* CURRENT ASSIGNMENTS */}

                  <div className="admin-media-current-assignments">
                    <div className="admin-media-section-label">
                      WEBSITE USAGE
                    </div>

                    {currentAssignments.length > 0 ? (
                      currentAssignments.map((destination) => {
                        const removeKey = `${asset.path}:remove:${destination.key}`;

                        const removing = savingAssignment === removeKey;

                        return (
                          <div
                            className="admin-media-assignment-tag"
                            key={destination.key}
                          >
                            <span>
                              <span className="admin-media-active-dot" />
                              {destination.label}
                            </span>

                            <button
                              type="button"
                              onClick={() =>
                                void unassignAsset(asset, destination.key)
                              }
                              disabled={saving}
                              aria-label={`Remove ${destination.label} assignment`}
                            >
                              {removing ? "..." : "×"}
                            </button>
                          </div>
                        );
                      })
                    ) : (
                      <span className="admin-media-unassigned">
                        Not currently used on the website
                      </span>
                    )}
                  </div>

                  {/* INDIVIDUAL ASSIGNMENT CONTROL */}

                  <div className="admin-media-card-assignment">
                    <label htmlFor={`assign-${asset.path}`}>
                      Assign to website
                    </label>

                    <select
                      id={`assign-${asset.path}`}
                      value={selectedDestination}
                      disabled={saving}
                      onChange={(e) =>
                        setAssignmentDrafts((previous) => ({
                          ...previous,
                          [asset.path]: e.target.value as SiteAssetKey | "",
                        }))
                      }
                    >
                      <option value="">Choose destination...</option>

                      {compatibleDestinations.map((destination) => (
                        <option key={destination.key} value={destination.key}>
                          {destination.label}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      className="admin-media-assign"
                      disabled={!selectedDestination || saving}
                      onClick={() => {
                        if (selectedDestination) {
                          void assignAsset(asset, selectedDestination);
                        }
                      }}
                    >
                      {saving ? "Saving..." : "Save assignment"}
                    </button>
                  </div>

                  {/* COPY PATH */}

                  <div className="admin-media-card-actions">
                    <button
                      type="button"
                      className="admin-media-copy"
                      onClick={() => void copyPath(asset.path)}
                      disabled={saving}
                    >
                      Copy Storage path
                    </button>

                    <button
                      type="button"
                      className="admin-media-delete"
                      onClick={() => void deleteAsset(asset)}
                      disabled={saving || currentAssignments.length > 0}
                      title={
                        currentAssignments.length > 0
                          ? "Unassign this file before deleting it."
                          : "Permanently delete this file."
                      }
                    >
                      {savingAssignment === `${asset.path}:delete`
                        ? "Deleting..."
                        : "Delete file"}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
