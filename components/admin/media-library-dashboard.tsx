"use client";

import {
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from "react";
import {
  Check,
  Clock3,
  Download,
  FileImage,
  Folder,
  FolderOpen,
  Grid2X2,
  HardDrive,
  ImagePlus,
  List,
  LoaderCircle,
  MoveRight,
  Plus,
  Search,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { zip } from "fflate";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import { mediaPublicPath } from "@/lib/admin/utils";
import { mediaUrl } from "@/lib/supabase/media";
import { cn } from "@/lib/utils";

export type AdminMediaItem = {
  id: string;
  file_name: string;
  storage_path: string;
  alt: string | null;
  assigned_to: string | null;
  created_at: string;
};

type Props = {
  items: AdminMediaItem[];
  initialSearch: string;
  initialFolder?: string;
  mediaError: string | null;
  storageBytes: number | null;
  storageError: string | null;
};

function folderLabel(value: string) {
  return value.replace(/[-_]+/g, " ");
}

function pageFolderTitle(value: string) {
  return folderLabel(value).replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatBytes(bytes: number | null) {
  if (bytes === null) return "Unavailable";
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const unitIndex = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );
  return `${(bytes / 1024 ** unitIndex).toFixed(unitIndex > 1 ? 1 : 0)} ${units[unitIndex]}`;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-PH", {
    dateStyle: "medium",
    timeZone: "Asia/Manila",
  }).format(new Date(value));
}

function uniqueArchiveName(fileName: string, usedNames: Set<string>) {
  const baseName =
    fileName
      .replace(/\\/g, "/")
      .split("/")
      .pop()
      ?.replace(/[\u0000-\u001f]/g, "_")
      .trim() || "image";
  const extensionIndex = baseName.lastIndexOf(".");
  const stem =
    extensionIndex > 0 ? baseName.slice(0, extensionIndex) : baseName;
  const extension =
    extensionIndex > 0 ? baseName.slice(extensionIndex) : "";
  let candidate = baseName;
  let duplicateIndex = 2;

  while (usedNames.has(candidate.toLowerCase())) {
    candidate = `${stem} (${duplicateIndex})${extension}`;
    duplicateIndex += 1;
  }
  usedNames.add(candidate.toLowerCase());
  return candidate;
}

function MiniTrend({ color }: { color: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 34"
      className="h-9 w-24 shrink-0"
      fill="none"
    >
      <path
        d="M2 29 15 24 25 26 37 15 49 19 61 10 70 14 82 5 98 8"
        stroke={color}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
      />
    </svg>
  );
}

export function MediaLibraryDashboard({
  items,
  initialSearch,
  initialFolder,
  mediaError,
  storageBytes,
  storageError,
}: Props) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState(initialSearch);
  const [activeFolder, setActiveFolder] = useState(initialFolder ?? "all");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [customFolders, setCustomFolders] = useState<string[]>([]);
  const [addingFolder, setAddingFolder] = useState(false);
  const [folderName, setFolderName] = useState("");
  const [moveTarget, setMoveTarget] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState("");
  const [progress, setProgress] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [view, setView] = useState<"grid" | "list">("grid");

  const counts = useMemo(() => {
    const result = new Map<string, number>();
    for (const item of items) {
      const key = item.assigned_to || "unassigned";
      result.set(key, (result.get(key) ?? 0) + 1);
    }
    return result;
  }, [items]);

  const folders = useMemo(() => {
    const knownFolders = [...counts.keys()].filter((name) => name !== "unassigned");
    const initialFolders =
      initialFolder && initialFolder !== "all" && initialFolder !== "unassigned"
        ? [initialFolder]
        : [];
    return [...new Set([...knownFolders, ...customFolders, ...initialFolders])].sort(
      (a, b) => a.localeCompare(b)
    );
  }, [counts, customFolders, initialFolder]);

  const filteredItems = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase();
    return items.filter((item) => {
      const matchesFolder =
        activeFolder === "all" ||
        (activeFolder === "unassigned"
          ? !item.assigned_to
          : item.assigned_to === activeFolder);
      const matchesSearch =
        !normalizedSearch ||
        item.file_name.toLocaleLowerCase().includes(normalizedSearch) ||
        item.alt?.toLocaleLowerCase().includes(normalizedSearch);
      return matchesFolder && matchesSearch;
    });
  }, [activeFolder, items, search]);

  const lastUpload = items[0]?.created_at ?? null;
  const folderCount = folders.length + (counts.has("unassigned") ? 1 : 0);

  function toggleSelection(id: string) {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectVisible() {
    setSelectedIds((current) => {
      const allSelected =
        filteredItems.length > 0 &&
        filteredItems.every((item) => current.has(item.id));
      const next = new Set(current);
      for (const item of filteredItems) {
        if (allSelected) next.delete(item.id);
        else next.add(item.id);
      }
      return next;
    });
  }

  function addFolder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = folderName.trim();
    if (!trimmed) return;
    setCustomFolders((current) =>
      current.some((folder) => folder.toLowerCase() === trimmed.toLowerCase())
        ? current
        : [...current, trimmed]
    );
    setActiveFolder(trimmed);
    setFolderName("");
    setAddingFolder(false);
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length) void uploadFiles(files);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    const files = Array.from(event.dataTransfer.files);
    if (files.length) void uploadFiles(files);
  }

  async function uploadFiles(files: File[]) {
    setMessage("");
    setError("");
    const imageFiles = files.filter((file) => file.type.startsWith("image/"));
    if (imageFiles.length !== files.length) {
      setError("Only image files can be uploaded.");
    }
    if (imageFiles.length === 0) return;

    setBusy(true);
    const supabase = createClient();
    const uploadErrors: string[] = [];
    let uploaded = 0;
    for (const [index, file] of imageFiles.entries()) {
      setProgress(`Uploading ${index + 1} of ${imageFiles.length}`);
      const safeName = file.name.replace(/[^\w.\-]+/g, "-").toLowerCase();
      const storagePath = `cms/${Date.now()}-${crypto.randomUUID()}-${safeName}`;
      const { error: uploadError } = await supabase.storage
        .from("images")
        .upload(storagePath, file, {
          cacheControl: "31536000",
          upsert: false,
        });

      if (uploadError) {
        uploadErrors.push(`${file.name}: ${uploadError.message}`);
        continue;
      }

      const { error: insertError } = await supabase.from("media").insert({
        file_name: file.name,
        storage_path: storagePath,
        alt: file.name.replace(/\.[^.]+$/, ""),
        assigned_to: activeFolder === "all" || activeFolder === "unassigned"
          ? null
          : activeFolder,
      });

      if (insertError) {
        const { error: cleanupError } = await supabase.storage
          .from("images")
          .remove([storagePath]);
        uploadErrors.push(
          `${file.name}: ${insertError.message}${
            cleanupError ? ` (storage cleanup failed: ${cleanupError.message})` : ""
          }`
        );
        continue;
      }
      uploaded += 1;
    }

    setBusy(false);
    setProgress("");
    if (uploaded > 0) {
      setMessage(`${uploaded} image${uploaded === 1 ? "" : "s"} uploaded.`);
      router.refresh();
    }
    if (uploadErrors.length > 0) setError(uploadErrors.join(" "));
  }

  async function moveSelected() {
    if (!moveTarget || selectedIds.size === 0 || busy || downloading) return;
    setBusy(true);
    setError("");
    setMessage("");
    const target = moveTarget === "unassigned" ? null : moveTarget;
    const { error: moveError } = await createClient()
      .from("media")
      .update({ assigned_to: target })
      .in("id", [...selectedIds]);
    setBusy(false);
    if (moveError) {
      setError(moveError.message);
      return;
    }
    setMessage(`${selectedIds.size} image${selectedIds.size === 1 ? "" : "s"} moved.`);
    setSelectedIds(new Set());
    router.refresh();
  }

  async function deleteSelected() {
    if (busy || downloading) return;
    const selected = items.filter((item) => selectedIds.has(item.id));
    if (selected.length === 0) return;
    if (!window.confirm(`Permanently delete ${selected.length} selected image(s)?`)) {
      return;
    }

    setBusy(true);
    setError("");
    setMessage("");
    const supabase = createClient();
    const { error: storageDeleteError } = await supabase.storage
      .from("images")
      .remove(selected.map((item) => item.storage_path));
    if (storageDeleteError) {
      setBusy(false);
      setError(storageDeleteError.message);
      return;
    }

    const { error: rowDeleteError } = await supabase
      .from("media")
      .delete()
      .in(
        "id",
        selected.map((item) => item.id)
      );
    setBusy(false);
    if (rowDeleteError) {
      setError(
        `Image files were removed, but their library records could not be deleted: ${rowDeleteError.message}`
      );
      router.refresh();
      return;
    }
    setSelectedIds(new Set());
    setMessage(`${selected.length} image${selected.length === 1 ? "" : "s"} deleted.`);
    router.refresh();
  }

  async function downloadSelected() {
    const selected = items.filter((item) => selectedIds.has(item.id));
    if (selected.length === 0 || busy || downloading) return;

    setDownloading(true);
    setError("");
    setMessage("");
    try {
      const archiveFiles: Record<string, Uint8Array> = {};
      const usedNames = new Set<string>();

      for (const [index, item] of selected.entries()) {
        setDownloadProgress(`Preparing ${index + 1} of ${selected.length}`);
        const response = await fetch(
          mediaUrl(mediaPublicPath(item.storage_path)),
        );
        if (!response.ok) {
          throw new Error(
            `Unable to download ${item.file_name} (HTTP ${response.status}).`,
          );
        }

        archiveFiles[uniqueArchiveName(item.file_name, usedNames)] =
          new Uint8Array(await response.arrayBuffer());
      }

      setDownloadProgress("Creating ZIP…");
      const archiveBytes = await new Promise<Uint8Array<ArrayBuffer>>(
        (resolve, reject) => {
          zip(archiveFiles, { level: 0 }, (zipError, data) => {
            if (zipError) reject(zipError);
            else resolve(data);
          });
        },
      );
      const blob = new Blob([archiveBytes], { type: "application/zip" });
      const archiveName = `prokrate-images-${new Date().toISOString().slice(0, 10)}.zip`;
      const downloadUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = archiveName;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 60_000);
      setMessage(
        `${selected.length} image${selected.length === 1 ? "" : "s"} downloaded as ${archiveName}.`,
      );
    } catch (downloadError) {
      setError(
        downloadError instanceof Error
          ? downloadError.message
          : "Unable to download the selected images.",
      );
    } finally {
      setDownloading(false);
      setDownloadProgress("");
    }
  }

  const uploadInput = (
    <input
      ref={fileInput}
      type="file"
      accept="image/*"
      multiple
      className="sr-only"
      onChange={handleFileChange}
      disabled={busy || downloading}
      aria-label="Choose image files to upload"
    />
  );

  return (
    <main className="mx-auto max-w-[1600px] space-y-5">
      {uploadInput}

      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-xl bg-[#ffe2e7] text-[#c51e3a]">
            <FileImage className="size-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-serif text-2xl font-semibold text-[#35151c] sm:text-3xl">
              {initialFolder ? `${pageFolderTitle(initialFolder)} Images` : "Media Library"}
            </h1>
            <p className="mt-1 text-sm text-[#81666b]">
              {initialFolder
                ? `Manage images assigned to the ${pageFolderTitle(initialFolder)} page.`
                : "Upload, manage, and organize your website images."}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-[#f2d5da] bg-white px-3 py-2 text-xs font-medium text-[#85545d]">
          <span className="size-2 rounded-full bg-[#d0122d]" />
          {items.length.toLocaleString("en-PH")} images in library
        </div>
        {initialFolder ? (
          <div className="flex flex-wrap gap-2">
            {initialFolder === "coffee" ? (
              <Link
                href="/admin/marcafe-pages/coffee"
                className="inline-flex h-10 items-center rounded-md border border-[#d0122d] bg-white px-4 text-sm font-semibold text-[#d0122d] transition hover:bg-[#fff3f4]"
              >
                Edit Marcafé page cards
              </Link>
            ) : null}
            <Link
              href={`/admin/page-editor/${initialFolder}`}
              className="inline-flex h-10 items-center rounded-md bg-[#d0122d] px-4 text-sm font-semibold text-white transition hover:bg-[#a91229]"
            >
              Create Editor
            </Link>
          </div>
        ) : null}
      </header>

      {mediaError || storageError || error ? (
        <div
          role="alert"
          className="space-y-1 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {mediaError ? <p>Media library: {mediaError}</p> : null}
          {storageError ? <p>Storage usage: {storageError}</p> : null}
          {error ? <p>{error}</p> : null}
        </div>
      ) : null}
      {message ? (
        <p
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {message}
        </p>
      ) : null}

      <section
        aria-label="Media library overview"
        className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4"
      >
        <article className="flex min-h-[96px] items-center justify-between rounded-2xl border border-[#f3d9de] bg-gradient-to-br from-white to-[#fff0f2] p-4">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-xl bg-[#ffe0e6] text-[#c51e3a]">
              <FileImage className="size-5" />
            </span>
            <div>
              <p className="text-xs font-medium text-[#88636a]">Total images</p>
              <p className="mt-1 text-2xl font-bold leading-none text-[#35151c]">
                {items.length.toLocaleString("en-PH")}
              </p>
            </div>
          </div>
          <MiniTrend color="#d0122d" />
        </article>
        <article className="flex min-h-[96px] items-center justify-between rounded-2xl border border-[#f3d9de] bg-gradient-to-br from-white to-[#fff5f6] p-4">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-xl bg-[#ffe9ed] text-[#a62b42]">
              <Folder className="size-5" />
            </span>
            <div>
              <p className="text-xs font-medium text-[#88636a]">Folders</p>
              <p className="mt-1 text-2xl font-bold leading-none text-[#35151c]">
                {folderCount.toLocaleString("en-PH")}
              </p>
            </div>
          </div>
          <MiniTrend color="#e5556c" />
        </article>
        <article className="flex min-h-[96px] items-center justify-between rounded-2xl border border-[#f3d9de] bg-gradient-to-br from-white to-[#fff8f1] p-4">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-xl bg-[#ffeddc] text-[#bc6434]">
              <HardDrive className="size-5" />
            </span>
            <div>
              <p className="text-xs font-medium text-[#88636a]">Storage used</p>
              <p className="mt-1 text-2xl font-bold leading-none text-[#35151c]">
                {formatBytes(storageBytes)}
              </p>
            </div>
          </div>
          <MiniTrend color="#eb8a58" />
        </article>
        <article className="flex min-h-[96px] items-center justify-between rounded-2xl border border-[#f3d9de] bg-gradient-to-br from-white to-[#fff0f2] p-4">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-xl bg-[#ffe4e9] text-[#c51e3a]">
              <Clock3 className="size-5" />
            </span>
            <div>
              <p className="text-xs font-medium text-[#88636a]">Last upload</p>
              <p className="mt-1 text-lg font-bold leading-none text-[#35151c]">
                {lastUpload ? formatDate(lastUpload) : "No uploads yet"}
              </p>
            </div>
          </div>
          <Clock3 className="mr-1 size-6 text-[#dd7b8b]" aria-hidden="true" />
        </article>
      </section>

      <section className="grid gap-4 rounded-2xl border border-[#f1d9dd] bg-white p-4 shadow-sm shadow-[#5b1824]/[0.03] lg:grid-cols-[205px_minmax(0,1fr)]">
        <aside className="border-b border-[#f4e3e5] pb-3 lg:border-r lg:border-b-0 lg:pr-4 lg:pb-0">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-[#35151c]">
              <FolderOpen className="size-4 text-[#c51e3a]" />
              Folders
            </h2>
            <Button
              type="button"
              size="icon-sm"
              variant="outline"
              aria-label="Create folder"
              onClick={() => setAddingFolder((value) => !value)}
              className="border-[#f0cdd3] text-[#b51d37] hover:bg-[#fff0f2]"
            >
              {addingFolder ? <X /> : <Plus />}
            </Button>
          </div>

          {addingFolder ? (
            <form onSubmit={addFolder} className="mb-2 flex gap-1">
              <Input
                autoFocus
                value={folderName}
                onChange={(event) => setFolderName(event.target.value)}
                placeholder="Folder name"
                aria-label="New folder name"
                className="h-8 min-w-0 border-[#f0cdd3] text-xs focus-visible:ring-[#d0122d]/25"
              />
              <Button
                type="submit"
                size="icon-sm"
                aria-label="Save folder"
                className="bg-[#d0122d] text-white hover:bg-[#a91229]"
              >
                <Check />
              </Button>
            </form>
          ) : null}

          <div className="flex gap-1 overflow-x-auto lg:block lg:space-y-1">
            <button
              type="button"
              onClick={() => setActiveFolder("all")}
              className={cn(
                "flex w-full shrink-0 items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium capitalize transition",
                activeFolder === "all"
                  ? "bg-[#ffe5e9] text-[#b51d37]"
                  : "text-[#654c51] hover:bg-[#fff3f4]"
              )}
            >
              <FolderOpen className="size-4 shrink-0" />
              <span className="flex-1">All images</span>
              <span>{items.length}</span>
            </button>
            {folders.map((folder) => (
              <button
                key={folder}
                type="button"
                onClick={() => setActiveFolder(folder)}
                className={cn(
                  "flex w-full shrink-0 items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium capitalize transition",
                  activeFolder === folder
                    ? "bg-[#ffe5e9] text-[#b51d37]"
                    : "text-[#654c51] hover:bg-[#fff3f4]"
                )}
              >
                <Folder className="size-4 shrink-0" />
                <span className="flex-1 truncate">{folderLabel(folder)}</span>
                <span>{counts.get(folder) ?? 0}</span>
              </button>
            ))}
            {counts.has("unassigned") ? (
              <button
                type="button"
                onClick={() => setActiveFolder("unassigned")}
                className={cn(
                  "flex w-full shrink-0 items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition",
                  activeFolder === "unassigned"
                    ? "bg-[#ffe5e9] text-[#b51d37]"
                    : "text-[#654c51] hover:bg-[#fff3f4]"
                )}
              >
                <Folder className="size-4 shrink-0" />
                <span className="flex-1">Unassigned</span>
                <span>{counts.get("unassigned")}</span>
              </button>
            ) : null}
          </div>
        </aside>

        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_230px]">
          <div>
            <div className="mb-3 flex items-center gap-2">
              <UploadCloud className="size-5 text-[#c51e3a]" />
              <h2 className="text-sm font-semibold text-[#35151c]">
                Upload multiple images
              </h2>
            </div>
            <div
              onDragOver={(event) => {
                event.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={cn(
                "flex min-h-[166px] flex-col items-center justify-center rounded-xl border border-dashed px-4 py-5 text-center transition",
                isDragging
                  ? "border-[#d0122d] bg-[#fff0f2]"
                  : "border-[#e8b8c2] bg-[#fffafb]"
              )}
            >
              {busy ? (
                <LoaderCircle className="mb-2 size-8 animate-spin text-[#d0122d]" />
              ) : (
                <UploadCloud className="mb-2 size-8 text-[#d0122d]" />
              )}
              <p className="text-sm font-semibold text-[#35151c]">
                {busy ? progress : "Drag and drop images here"}
              </p>
              <p className="my-1 text-xs text-[#8d7277]">or</p>
              <Button
                type="button"
                onClick={() => fileInput.current?.click()}
                disabled={busy}
                className="h-9 bg-[#d0122d] px-4 text-white hover:bg-[#a91229]"
              >
                <ImagePlus className="mr-1.5 size-4" />
                Select files
              </Button>
              <p className="mt-2 text-[11px] text-[#9b8388]">
                Image files only · Uploads to{" "}
                {activeFolder === "all" || activeFolder === "unassigned"
                  ? "Unassigned"
                  : folderLabel(activeFolder)}
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-center border-t border-[#f4e3e5] pt-3 xl:border-t-0 xl:border-l xl:pl-5 xl:pt-0">
            <h3 className="mb-3 text-sm font-semibold text-[#35151c]">
              Quick actions
            </h3>
            {[
              "Select multiple files",
              "Preview in the library after upload",
              "Organize images by folder",
            ].map((tip) => (
              <p key={tip} className="mb-2 flex items-center gap-2 text-xs text-[#654c51]">
                <span className="flex size-4 items-center justify-center rounded-full bg-[#e8f5ed] text-[#319467]">
                  <Check className="size-3" />
                </span>
                {tip}
              </p>
            ))}
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-[#f1d9dd] bg-white shadow-sm shadow-[#5b1824]/[0.03]">
        <div className="flex flex-col gap-3 border-b border-[#f4e3e5] p-3 sm:p-4">
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative min-w-[190px] flex-1 sm:max-w-xs">
              <Search
                className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#a78389]"
                aria-hidden="true"
              />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search images..."
                aria-label="Search images"
                className="h-9 border-[#ecd9dc] pl-9 text-xs focus-visible:ring-[#d0122d]/25"
              />
            </label>
            <label className="sr-only" htmlFor="media-folder-filter">
              Filter by folder
            </label>
            <select
              id="media-folder-filter"
              value={activeFolder}
              onChange={(event) => setActiveFolder(event.target.value)}
              className="h-9 rounded-lg border border-[#ecd9dc] bg-white px-3 text-xs text-[#654c51] outline-none focus:border-[#d0122d]"
            >
              <option value="all">All folders</option>
              {folders.map((folder) => (
                <option key={folder} value={folder}>
                  {folderLabel(folder)}
                </option>
              ))}
              {counts.has("unassigned") ? (
                <option value="unassigned">Unassigned</option>
              ) : null}
            </select>
            <div className="ml-auto flex items-center gap-1 rounded-lg border border-[#ecd9dc] p-0.5">
              <Button
                type="button"
                size="icon-sm"
                variant={view === "grid" ? "secondary" : "ghost"}
                aria-label="Grid view"
                aria-pressed={view === "grid"}
                onClick={() => setView("grid")}
                className={view === "grid" ? "bg-[#ffe5e9] text-[#b51d37]" : ""}
              >
                <Grid2X2 />
              </Button>
              <Button
                type="button"
                size="icon-sm"
                variant={view === "list" ? "secondary" : "ghost"}
                aria-label="List view"
                aria-pressed={view === "list"}
                onClick={() => setView("list")}
                className={view === "list" ? "bg-[#ffe5e9] text-[#b51d37]" : ""}
              >
                <List />
              </Button>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy || downloading || selectedIds.size === 0}
              onClick={() => void downloadSelected()}
              className="border-[#f0cdd3] text-[#8a3949] hover:bg-[#fff0f2]"
            >
              <Download className="size-3.5" />
              {downloading ? downloadProgress || "Preparing ZIP…" : "Download"}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy || downloading || selectedIds.size === 0}
              onClick={() => void deleteSelected()}
              className="border-[#f0cdd3] text-[#b51d37] hover:bg-[#fff0f2]"
            >
              <Trash2 className="size-3.5" />
              Delete
            </Button>
            <div className="flex items-center gap-1">
              <label className="sr-only" htmlFor="move-media-folder">
                Move selected images to folder
              </label>
              <select
                id="move-media-folder"
                value={moveTarget}
                onChange={(event) => setMoveTarget(event.target.value)}
                disabled={downloading}
                className="h-8 max-w-28 rounded-lg border border-[#ecd9dc] bg-white px-2 text-xs text-[#654c51] outline-none focus:border-[#d0122d]"
              >
                <option value="">Move to...</option>
                <option value="unassigned">Unassigned</option>
                {folders.map((folder) => (
                  <option key={folder} value={folder}>
                    {folderLabel(folder)}
                  </option>
                ))}
              </select>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busy || downloading || selectedIds.size === 0 || !moveTarget}
                onClick={() => void moveSelected()}
                className="border-[#f0cdd3] text-[#8a3949] hover:bg-[#fff0f2]"
              >
                <MoveRight className="size-3.5" />
                Move
              </Button>
            </div>
            <Button
              type="button"
              size="sm"
              disabled={busy || downloading}
              onClick={() => fileInput.current?.click()}
              className="bg-[#d0122d] text-white hover:bg-[#a91229]"
            >
              <Plus className="size-4" />
              Upload more
            </Button>
          </div>
          <div className="flex items-center justify-between text-xs text-[#81666b]">
            <p>
              {selectedIds.size > 0
                ? `${selectedIds.size} selected`
                : `${filteredItems.length.toLocaleString("en-PH")} images`}
            </p>
            <button
              type="button"
              onClick={selectVisible}
              disabled={filteredItems.length === 0 || downloading}
              className="font-medium text-[#b51d37] hover:underline disabled:opacity-50"
            >
              {filteredItems.length > 0 &&
              filteredItems.every((item) => selectedIds.has(item.id))
                ? "Clear selection"
                : "Select visible"}
            </button>
          </div>
        </div>

        {filteredItems.length === 0 ? (
          <div className="flex min-h-48 flex-col items-center justify-center px-6 text-center">
            <span className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-[#fff0f2] text-[#c51e3a]">
              <FileImage className="size-6" />
            </span>
            <p className="font-medium text-[#35151c]">
              {items.length === 0 ? "Your library is ready" : "No images found"}
            </p>
            <p className="mt-1 max-w-sm text-sm text-[#81666b]">
              {items.length === 0
                ? "Upload your first images to get started."
                : "Try another search or choose a different folder."}
            </p>
          </div>
        ) : (
          <div
            className={cn(
              "p-3 sm:p-4",
              view === "grid"
                ? "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 2xl:grid-cols-7"
                : "space-y-2"
            )}
          >
            {filteredItems.map((item) => {
              const isSelected = selectedIds.has(item.id);
              return (
                <article
                  key={item.id}
                  className={cn(
                    "group relative overflow-hidden rounded-xl border transition",
                    isSelected
                      ? "border-[#d0122d] ring-2 ring-[#d0122d]/20"
                      : "border-[#f0e2e4] hover:border-[#e6b5bf]",
                    view === "list" && "flex items-center gap-3 p-2"
                  )}
                >
                  <div
                    className={cn(
                      "relative overflow-hidden bg-[#fff7f8]",
                      view === "grid" ? "aspect-[4/3]" : "size-16 shrink-0 rounded-lg"
                    )}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={mediaUrl(mediaPublicPath(item.storage_path))}
                      alt={item.alt || item.file_name}
                      loading="lazy"
                      className="size-full object-cover transition duration-300 group-hover:scale-[1.03]"
                      onError={(event) => {
                        const localFallback = new URL(
                          `/images/${encodeURIComponent(item.file_name)}`,
                          window.location.origin
                        ).href;
                        if (event.currentTarget.src !== localFallback) {
                          event.currentTarget.src = localFallback;
                        }
                      }}
                    />
                    <button
                      type="button"
                      aria-label={`${isSelected ? "Deselect" : "Select"} ${item.file_name}`}
                      aria-pressed={isSelected}
                      onClick={() => toggleSelection(item.id)}
                      disabled={downloading}
                      className={cn(
                        "absolute top-2 right-2 flex size-5 items-center justify-center rounded border shadow-sm transition",
                        isSelected
                          ? "border-[#d0122d] bg-[#d0122d] text-white"
                          : "border-white/90 bg-white/80 text-transparent hover:text-[#b51d37]"
                      )}
                    >
                      <Check className="size-3" />
                    </button>
                  </div>
                  <div className={cn("min-w-0 p-2", view === "list" && "flex-1 p-0")}>
                    <p className="truncate text-xs font-semibold text-[#35151c]">
                      {item.file_name}
                    </p>
                    <div className="mt-1 flex items-center justify-between gap-2 text-[10px] text-[#947b80]">
                      <span className="truncate capitalize">
                        {item.assigned_to ? folderLabel(item.assigned_to) : "Unassigned"}
                      </span>
                      <span className="shrink-0">{formatDate(item.created_at)}</span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
