import { requireArea } from "@/lib/admin/server";
import { SiteSettingsEditor } from "@/components/admin/SiteSettingsEditor";

export default async function SiteSettingsPage() {
  await requireArea("content");
  return <SiteSettingsEditor />;
}
