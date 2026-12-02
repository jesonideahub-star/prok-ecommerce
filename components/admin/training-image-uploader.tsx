"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { UploadCloud } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";

const bucketName = "Barista_Training";
const pageSize = 1000;
const signedUrlLifetime = 60 * 60;
const videoMimeTypes = new Set([
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "video/ogg",
  "video/x-matroska",
  "video/x-msvideo",
]);
const imageExtensions = new Set([
  "avif",
  "bmp",
  "gif",
  "heic",
  "heif",
  "jpeg",
  "jpg",
  "png",
  "svg",
  "tif",
  "tiff",
  "webp",
]);
const videoExtensions = new Set(["avi", "m4v", "mkv", "mov", "mp4", "ogv", "ogg", "webm"]);
const extensionContentTypes: Record<string, string> = {
  avif: "image/avif",
  bmp: "image/bmp",
  gif: "image/gif",
  jpeg: "image/jpeg",
  jpg: "image/jpeg",
  mkv: "video/x-matroska",
  mov: "video/quicktime",
  mp4: "video/mp4",
  ogg: "video/ogg",
  ogv: "video/ogg",
  png: "image/png",
  svg: "image/svg+xml",
  tif: "image/tiff",
  tiff: "image/tiff",
  webm: "video/webm",
  webp: "image/webp",
  avi: "video/x-msvideo",
  m4v: "video/mp4",
};

type MediaKind = "image" | "video";
type StorageEntry = {
  name: string;
  id: string | null;
  created_at: string | null;
  metadata: { mimetype?: string; size?: number } | null;
};
type TrainingMedia = {
  name: string;
  kind: MediaKind;
  createdAt: string | null;
  size: number | null;
  signedUrl: string;
};
type UploadResult = {
  fileName: string;
  error?: string;
};
type CourseImageReference = {
  id: string;
};

function mediaKind(name: string, mimeType?: string | null): MediaKind | null {
  const mime = mimeType?.toLowerCase() ?? "";
  const extension = name.split(".").pop()?.toLowerCase() ?? "";

  if (mime.startsWith("image/") || imageExtensions.has(extension)) return "image";
  if (mime.startsWith("video/") || videoExtensions.has(extension)) return "video";
  return null;
}

function displayName(path: string) {
  return path.replace(
    /^\d+-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-/i,
    ""
  );
}

function formatBytes(bytes: number | null) {
  if (bytes === null) return "Size unavailable";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function isSupportedUpload(file: File) {
  const mime = file.type.toLowerCase();
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  return (
    mime.startsWith("image/") ||
    imageExtensions.has(extension) ||
    videoMimeTypes.has(mime) ||
    videoExtensions.has(extension)
  );
}

function uploadContentType(file: File) {
  const mime = file.type.toLowerCase();
  if (mime.startsWith("image/") || videoMimeTypes.has(mime)) return mime;
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  return extensionContentTypes[extension];
}

function createStoragePath(fileName: string) {
  return `${Date.now()}-${crypto.randomUUID()}-${fileName}`;
}

async function fetchTrainingMedia() {
  const bucket = createClient().storage.from(bucketName);
  const entries: StorageEntry[] = [];

  for (let offset = 0; ; offset += pageSize) {
    const { data, error: listError } = await bucket.list("", {
      limit: pageSize,
      offset,
      sortBy: { column: "created_at", order: "desc" },
    });
    if (listError) throw listError;

    const page = (data ?? []).filter((entry) => entry.id !== null);
    entries.push(...page);
    if (page.length < pageSize) break;
  }

  const supportedEntries = entries.flatMap((entry) => {
    const kind = mediaKind(entry.name, entry.metadata?.mimetype);
    return kind ? [{ entry, kind }] : [];
  });
  const signedUrls = new Map<string, string>();

  for (let index = 0; index < supportedEntries.length; index += 100) {
    const batch = supportedEntries.slice(index, index + 100);
    const { data, error: signingError } = await bucket.createSignedUrls(
      batch.map(({ entry }) => entry.name),
      signedUrlLifetime
    );
    if (signingError) throw signingError;
    for (const signed of data ?? []) {
      const url = signed.signedUrl ?? signed.signedURL;
      if (signed.path && url) signedUrls.set(signed.path, url);
    }
  }

  const media = supportedEntries.map(({ entry, kind }) => ({
    name: entry.name,
    kind,
    createdAt: entry.created_at,
    size: typeof entry.metadata?.size === "number" ? entry.metadata.size : null,
    signedUrl: signedUrls.get(entry.name) ?? "",
  }));
  return {
    media,
    hasPreviewErrors: media.some((item) => !item.signedUrl),
  };
}

export function TrainingImageUploader() {
  const fileInput = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [media, setMedia] = useState<TrainingMedia[]>([]);
  const [results, setResults] = useState<UploadResult[]>([]);
  const [editingPath, setEditingPath] = useState("");
  const [editName, setEditName] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<TrainingMedia | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadMedia() {
    setLoading(true);
    setError("");

    try {
      const { media: nextMedia, hasPreviewErrors } = await fetchTrainingMedia();
      setMedia(nextMedia);
      if (hasPreviewErrors) {
        setError("Some media previews could not be loaded. You can still manage those files.");
      }
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Unable to load training media."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    void fetchTrainingMedia()
      .then(({ media: loadedMedia, hasPreviewErrors }) => {
        if (!active) return;
        setMedia(loadedMedia);
        if (hasPreviewErrors) {
          setError("Some media previews could not be loaded. You can still manage those files.");
        }
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Unable to load training media."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  function selectFiles(event: ChangeEvent<HTMLInputElement>) {
    setFiles(Array.from(event.currentTarget.files ?? []));
    setResults([]);
    setError("");
    setMessage("");
  }

  async function uploadFiles() {
    if (files.length === 0 || busy) return;

    setBusy(true);
    setError("");
    setMessage("");
    const bucket = createClient().storage.from(bucketName);
    const uploadResults: UploadResult[] = [];

    for (const file of files) {
      if (!isSupportedUpload(file)) {
        uploadResults.push({
          fileName: file.name,
          error: "Choose an image or a supported video file.",
        });
        continue;
      }

      const safeName = file.name.replace(/[^\w.\-]+/g, "-").toLowerCase();
      const path = createStoragePath(safeName);
      const contentType = uploadContentType(file);

      try {
        const { error: uploadError } = await bucket.upload(path, file, {
          cacheControl: "31536000",
          upsert: false,
          ...(contentType ? { contentType } : {}),
        });
        uploadResults.push({
          fileName: file.name,
          ...(uploadError ? { error: uploadError.message } : {}),
        });
      } catch (uploadError) {
        uploadResults.push({
          fileName: file.name,
          error:
            uploadError instanceof Error
              ? uploadError.message
              : "The media upload failed.",
        });
      }
    }

    setResults(uploadResults);
    setFiles([]);
    if (fileInput.current) fileInput.current.value = "";
    setBusy(false);
    const uploadedCount = uploadResults.filter((result) => !result.error).length;
    if (uploadedCount > 0) {
      setMessage(`Uploaded ${uploadedCount} of ${uploadResults.length} file(s).`);
      await loadMedia();
    }
  }

  async function getCourseImageReferences(publicUrl: string) {
    const { data, error: queryError } = await createClient()
      .from("training_courses")
      .select("id")
      .eq("image_src", publicUrl);
    if (queryError) throw queryError;
    return (data ?? []) as CourseImageReference[];
  }

  async function setCourseImage(
    item: TrainingMedia,
    courseTitle: "Barista 101" | "Barista 102"
  ) {
    if (busy) return;

    setBusy(true);
    setError("");
    setMessage("");

    try {
      const supabase = createClient();
      const imageUrl = supabase.storage.from(bucketName).getPublicUrl(item.name).data.publicUrl;
      const { data, error: updateError } = await supabase
        .from("training_courses")
        .update({ image_src: imageUrl })
        .eq("title", courseTitle)
        .select("id");

      if (updateError) throw updateError;
      if (!data?.length) {
        throw new Error(`No "${courseTitle}" course was found to update.`);
      }

      setMessage(`${displayName(item.name)} is now the ${courseTitle} course image.`);
    } catch (updateError) {
      setError(
        updateError instanceof Error
          ? updateError.message
          : `Unable to set the ${courseTitle} course image.`
      );
    } finally {
      setBusy(false);
    }
  }

  async function renameMedia(item: TrainingMedia) {
    if (busy) return;

    const extension = item.name.match(/\.[^.]+$/)?.[0] ?? "";
    const baseName = editName.trim().replace(/\.[^.]+$/, "");
    const safeBaseName = baseName
      .replace(/[^\w.\-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .toLowerCase();
    if (!safeBaseName) {
      setError("Enter a valid file name.");
      return;
    }

    setBusy(true);
    setError("");
    setMessage("");
    const supabase = createClient();
    const bucket = supabase.storage.from(bucketName);
    const newPath = createStoragePath(`${safeBaseName}${extension}`);
    const oldPublicUrl = bucket.getPublicUrl(item.name).data.publicUrl;
    const newPublicUrl = bucket.getPublicUrl(newPath).data.publicUrl;

    try {
      const references = await getCourseImageReferences(oldPublicUrl);
      const { error: moveError } = await bucket.move(item.name, newPath);
      if (moveError) throw moveError;

      if (references.length > 0) {
        const { error: updateError } = await supabase
          .from("training_courses")
          .update({ image_src: newPublicUrl })
          .in("id", references.map((reference) => reference.id));
        if (updateError) {
          const { error: rollbackError } = await bucket.move(newPath, item.name);
          throw new Error(
            rollbackError
              ? `${updateError.message} The storage rename could not be rolled back: ${rollbackError.message}`
              : updateError.message
          );
        }
      }

      setEditingPath("");
      setMessage(`${displayName(item.name)} renamed.`);
      await loadMedia();
    } catch (renameError) {
      setError(
        renameError instanceof Error
          ? renameError.message
          : "Unable to rename this file."
      );
    } finally {
      setBusy(false);
    }
  }

  async function deleteMedia() {
    if (!deleteTarget || busy) return;

    setBusy(true);
    setError("");
    setMessage("");
    const supabase = createClient();
    const bucket = supabase.storage.from(bucketName);
    const publicUrl = bucket.getPublicUrl(deleteTarget.name).data.publicUrl;

    try {
      const references = await getCourseImageReferences(publicUrl);
      if (references.length > 0) {
        const { error: clearError } = await supabase
          .from("training_courses")
          .update({ image_src: null })
          .in("id", references.map((reference) => reference.id));
        if (clearError) throw clearError;
      }

      const { error: removeError } = await bucket.remove([deleteTarget.name]);
      if (removeError) {
        if (references.length > 0) {
          const { error: restoreError } = await supabase
            .from("training_courses")
            .update({ image_src: publicUrl })
            .in("id", references.map((reference) => reference.id));
          throw new Error(
            restoreError
              ? `${removeError.message} Course image references could not be restored: ${restoreError.message}`
              : removeError.message
          );
        }
        throw removeError;
      }

      setDeleteTarget(null);
      setMessage(
        references.length > 0
          ? `Deleted ${displayName(deleteTarget.name)} and cleared its course image reference.`
          : `${displayName(deleteTarget.name)} deleted.`
      );
      await loadMedia();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Unable to delete this file."
      );
    } finally {
      setBusy(false);
    }
  }

  const images = media.filter((item) => item.kind === "image");
  const videos = media.filter((item) => item.kind === "video");

  return (
    <section className="space-y-5 rounded-xl border border-[#eadfce] bg-white p-5">
      <div>
        <h2 className="font-serif text-xl text-[#2b2118]">Training media</h2>
        <p className="mt-1 text-sm text-zinc-500">
          Upload and manage images and videos in the Barista_Training storage bucket.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Input
          ref={fileInput}
          type="file"
          accept="image/*,video/mp4,video/webm,video/quicktime,video/ogg,video/x-matroska,video/x-msvideo"
          multiple
          disabled={busy}
          onChange={selectFiles}
        />
        <Button
          type="button"
          disabled={busy || files.length === 0}
          onClick={() => void uploadFiles()}
        >
          <UploadCloud className="mr-2 size-4" />
          {busy
            ? "Uploading…"
            : files.length > 0
              ? `Upload ${files.length} file${files.length === 1 ? "" : "s"}`
              : "Upload media"}
        </Button>
      </div>

      {error ? (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}
      {message ? (
        <p role="status" className="text-sm text-[#d0122d]">
          {message}
        </p>
      ) : null}
      {results.length > 0 ? (
        <ul className="space-y-1 text-sm" aria-live="polite">
          {results.map((result, index) => (
            <li
              key={`${result.fileName}-${index}`}
              className={result.error ? "text-red-700" : "text-green-700"}
            >
              {result.fileName}
              {result.error ? `: ${result.error}` : " — uploaded"}
            </li>
          ))}
        </ul>
      ) : null}

      {deleteTarget ? (
        <div
          role="alertdialog"
          aria-labelledby="delete-training-media-title"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4"
        >
          <p id="delete-training-media-title" className="text-sm text-red-900">
            Delete &quot;{displayName(deleteTarget.name)}&quot;? Any course using this image
            will have its image cleared.
          </p>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => setDeleteTarget(null)}
            >
              Cancel
            </Button>
            <Button type="button" disabled={busy} onClick={() => void deleteMedia()}>
              {busy ? "Deleting…" : "Delete"}
            </Button>
          </div>
        </div>
      ) : null}

      {loading ? (
        <p role="status" className="text-sm text-zinc-500">
          Loading training media…
        </p>
      ) : media.length === 0 ? (
        <p role="status" className="rounded-lg bg-[#faf6ef] p-4 text-sm text-zinc-500">
          No training images or videos have been uploaded.
        </p>
      ) : (
        <div className="space-y-6">
          <section aria-label="Training images">
            <h3 className="mb-3 text-sm font-semibold text-[#2b2118]">
              Images ({images.length})
            </h3>
            {images.length > 0 ? (
              <div className="overflow-x-auto rounded-lg border border-[#eadfce]">
                <table className="w-full min-w-[800px] text-left text-sm">
                  <thead className="bg-[#faf6ef] text-[#9b1020]">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-medium">Preview</th>
                      <th scope="col" className="px-4 py-3 font-medium">File name</th>
                      <th scope="col" className="px-4 py-3 font-medium">Size</th>
                      <th scope="col" className="px-4 py-3 font-medium">Uploaded</th>
                      <th scope="col" className="px-4 py-3 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {images.map((item) => (
                      <tr key={item.name} className="border-t border-[#eadfce]">
                        <td className="px-4 py-2">
                          <div className="flex size-14 items-center justify-center overflow-hidden rounded bg-[#faf6ef]">
                            {item.signedUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={item.signedUrl}
                                alt={displayName(item.name)}
                                className="h-full w-full object-contain"
                              />
                            ) : (
                              <span className="px-1 text-center text-[10px] text-zinc-500">
                                Preview unavailable
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="max-w-[280px] px-4 py-2">
                          {editingPath === item.name ? (
                            <form
                              className="flex flex-wrap items-center gap-2"
                              onSubmit={(event) => {
                                event.preventDefault();
                                void renameMedia(item);
                              }}
                            >
                              <Input
                                value={editName}
                                disabled={busy}
                                onChange={(event) => setEditName(event.currentTarget.value)}
                                aria-label={`File name for ${displayName(item.name)}`}
                                className="min-w-40 flex-1"
                              />
                              <Button type="submit" size="sm" disabled={busy}>
                                {busy ? "Saving…" : "Save"}
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={busy}
                                onClick={() => setEditingPath("")}
                              >
                                Cancel
                              </Button>
                            </form>
                          ) : (
                            <span className="block truncate font-medium text-[#2b2118]">
                              {displayName(item.name)}
                            </span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2 text-zinc-600">
                          {formatBytes(item.size)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2 text-zinc-600">
                          {item.createdAt
                            ? new Date(item.createdAt).toLocaleDateString()
                            : "—"}
                        </td>
                        <td className="px-4 py-2">
                          {editingPath === item.name ? null : (
                            <div className="flex flex-wrap gap-2">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={busy}
                                onClick={() => void setCourseImage(item, "Barista 101")}
                              >
                                Set as Barista 101 image
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={busy}
                                onClick={() => void setCourseImage(item, "Barista 102")}
                              >
                                Set as Barista 102 image
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={busy}
                                onClick={() => {
                                  setError("");
                                  setMessage("");
                                  setEditName(displayName(item.name));
                                  setEditingPath(item.name);
                                  setDeleteTarget(null);
                                }}
                              >
                                Edit
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={busy}
                                onClick={() => {
                                  setError("");
                                  setMessage("");
                                  setDeleteTarget(item);
                                  setEditingPath("");
                                }}
                              >
                                Delete
                              </Button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-zinc-400">No images uploaded.</p>
            )}
          </section>

          <section aria-label="Training videos">
            <h3 className="mb-3 text-sm font-semibold text-[#2b2118]">
              Videos ({videos.length})
            </h3>
            {videos.length > 0 ? (
              <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {videos.map((item) => (
                  <li
                    key={item.name}
                    className="overflow-hidden rounded-lg border border-[#eadfce] bg-white"
                  >
                    <div className="flex aspect-video items-center justify-center bg-[#faf6ef]">
                      {item.signedUrl ? (
                        <video
                          src={item.signedUrl}
                          controls
                          preload="none"
                          className="h-full w-full"
                        />
                      ) : (
                        <span className="px-3 text-center text-xs text-zinc-500">
                          Preview unavailable
                        </span>
                      )}
                    </div>
                    <div className="space-y-3 p-3">
                      {editingPath === item.name ? (
                        <form
                          className="space-y-2"
                          onSubmit={(event) => {
                            event.preventDefault();
                            void renameMedia(item);
                          }}
                        >
                          <label className="block space-y-1">
                            <span className="text-xs font-medium text-zinc-600">
                              File name
                            </span>
                            <Input
                              value={editName}
                              disabled={busy}
                              onChange={(event) => setEditName(event.currentTarget.value)}
                              aria-label={`File name for ${displayName(item.name)}`}
                            />
                          </label>
                          <div className="flex gap-2">
                            <Button type="submit" size="sm" disabled={busy}>
                              {busy ? "Saving…" : "Save"}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={busy}
                              onClick={() => setEditingPath("")}
                            >
                              Cancel
                            </Button>
                          </div>
                        </form>
                      ) : (
                        <>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-[#2b2118]">
                              {displayName(item.name)}
                            </p>
                            <p className="mt-1 text-xs text-zinc-500">
                              {formatBytes(item.size)}
                              {item.createdAt
                                ? ` · ${new Date(item.createdAt).toLocaleDateString()}`
                                : ""}
                            </p>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={busy}
                              onClick={() => {
                                setError("");
                                setMessage("");
                                setEditName(displayName(item.name));
                                setEditingPath(item.name);
                                setDeleteTarget(null);
                              }}
                            >
                              Edit
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={busy}
                              onClick={() => {
                                setError("");
                                setMessage("");
                                setDeleteTarget(item);
                                setEditingPath("");
                              }}
                            >
                              Delete
                            </Button>
                          </div>
                        </>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-zinc-400">No videos uploaded.</p>
            )}
          </section>
        </div>
      )}
    </section>
  );
}
