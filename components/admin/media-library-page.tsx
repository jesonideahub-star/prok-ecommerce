import { MediaLibraryDashboard } from "@/components/admin/media-library-dashboard";
import type { AdminMediaItem } from "@/components/admin/media-library-dashboard";
import { createClient } from "@/lib/supabase/server";

const STORAGE_PAGE_SIZE = 1000;
const MEDIA_PAGE_SIZE = 500;

type StorageUsage = {
  bytes: number;
  error: string | null;
};

async function getStorageUsage(
  supabase: Awaited<ReturnType<typeof createClient>>
): Promise<StorageUsage> {
  async function getFolderBytes(prefix: string): Promise<StorageUsage> {
    let offset = 0;
    let totalBytes = 0;

    while (true) {
      const { data, error } = await supabase.storage
        .from("images")
        .list(prefix, { limit: STORAGE_PAGE_SIZE, offset });

      if (error) return { bytes: totalBytes, error: error.message };

      for (const entry of data) {
        if (typeof entry.metadata?.size === "number") {
          totalBytes += entry.metadata.size;
          continue;
        }

        if (entry.id === null) {
          const nestedPrefix = prefix ? `${prefix}/${entry.name}` : entry.name;
          const nested = await getFolderBytes(nestedPrefix);
          if (nested.error) return nested;
          totalBytes += nested.bytes;
        }
      }

      if (data.length < STORAGE_PAGE_SIZE) {
        return { bytes: totalBytes, error: null };
      }

      offset += STORAGE_PAGE_SIZE;
    }
  }

  return getFolderBytes("");
}

async function getAllMedia(
  supabase: Awaited<ReturnType<typeof createClient>>
) {
  const items: AdminMediaItem[] = [];
  let offset = 0;

  while (true) {
    const { data, error } = await supabase
      .from("media")
      .select("*")
      .order("created_at", { ascending: false })
      .range(offset, offset + MEDIA_PAGE_SIZE - 1);

    if (error) return { items, error: error.message };

    items.push(...((data ?? []) as AdminMediaItem[]));
    if (!data || data.length < MEDIA_PAGE_SIZE) {
      return { items, error: null };
    }

    offset += MEDIA_PAGE_SIZE;
  }
}

export async function MediaLibraryPage({
  searchParams,
  initialFolder,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
  initialFolder?: string;
}) {
  const [params, supabase] = await Promise.all([
    searchParams,
    createClient(),
  ]);
  const [media, storage] = await Promise.all([
    getAllMedia(supabase),
    getStorageUsage(supabase),
  ]);

  return (
    <MediaLibraryDashboard
      key={`${typeof params.q === "string" ? params.q : ""}:${initialFolder ?? ""}`}
      items={media.items}
      initialSearch={typeof params.q === "string" ? params.q : ""}
      initialFolder={initialFolder}
      mediaError={media.error}
      storageBytes={storage.error ? null : storage.bytes}
      storageError={storage.error}
    />
  );
}
