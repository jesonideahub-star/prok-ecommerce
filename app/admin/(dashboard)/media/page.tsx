import { MediaLibraryPage } from "@/components/admin/media-library-page";

export default function AdminMediaPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  return <MediaLibraryPage searchParams={searchParams} />;
}
