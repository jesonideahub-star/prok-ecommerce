import { MediaLibraryPage } from "@/components/admin/media-library-page";

export default function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  return <MediaLibraryPage searchParams={searchParams} />;
}
