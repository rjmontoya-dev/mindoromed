import { requireArea } from "@/lib/admin/server";
import { MediaLibrary } from "@/components/admin/MediaLibrary";

export default async function MediaPage() {
  await requireArea("content");
  return <MediaLibrary />;
}
