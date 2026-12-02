import { notFound } from "next/navigation";
import { readDb } from "@/lib/db";
import { LIST_ICONS, PAGE_LISTS, SITE_SETTINGS_LIST } from "@/lib/admin/pageLists";
import { SCHEMAS } from "@/lib/admin/schemas";
import { requireArea } from "@/lib/admin/server";
import { PAGE_IMAGES } from "@/lib/pageImages";
import { pageTextDef } from "@/lib/pageText";
import { PageEditor, type PageListLink } from "@/components/admin/PageEditor";

export default async function ContentPageEditor({ params }: { params: Promise<{ page: string }> }) {
  await requireArea("content");
  const { page } = await params;
  const def = pageTextDef(page);
  if (!def) notFound();
  const db = readDb();
  const lists: PageListLink[] = (PAGE_LISTS[page] ?? []).map((key) => {
    if (key === "site-settings") return { href: "/admin/content/site-settings", label: SITE_SETTINGS_LIST.label, note: SITE_SETTINGS_LIST.description, icon: "settings" };
    const s = SCHEMAS.find((x) => x.key === key)!;
    return { href: `/admin/content/${key}`, label: s.label, note: s.description, icon: LIST_ICONS[key] ?? "file", count: (db[s.key] as unknown[]).length };
  });
  return <PageEditor page={page} label={def.label} path={def.path} shared={def.shared} imageCount={PAGE_IMAGES[page]?.length ?? 0} lists={lists} />;
}
