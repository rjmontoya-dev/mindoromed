import Link from "next/link";
import { readDb } from "@/lib/db";
import { SCHEMAS } from "@/lib/admin/schemas";
import { requireArea } from "@/lib/admin/server";
import { Icon, type IconName } from "@/components/admin/icons";
import { PageHeader, Pill } from "@/components/admin/ui";

const ICONS: Record<string, IconName> = {
  news: "pen", doctors: "users", departments: "activity", services: "star", guide: "list", jobs: "briefcase", hmo: "shield", packages: "check", stories: "message",
};

export default async function ContentPage() {
  await requireArea("content");
  const db = readDb();

  return (
    <>
      <PageHeader eyebrow="Website" title="Website content" description="Everything visitors read on the public site. Changes appear on the website as soon as you save." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {SCHEMAS.map((s) => {
          const list = db[s.key] as { sample?: boolean; status?: string }[];
          const samples = list.filter((x) => x.sample).length;
          const drafts = s.key === "news" ? list.filter((x) => x.status === "draft").length : 0;
          return (
            <Link key={s.key} href={`/admin/content/${s.key}`} className="card group flex flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-lift">
              <div className="mb-3 flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-mist text-blue transition group-hover:bg-navy group-hover:text-white">
                  <Icon name={ICONS[s.key] ?? "file"} size={20} />
                </span>
                <span className="text-2xl font-bold text-ink">{list.length}</span>
              </div>
              <h2 className="text-base font-bold text-ink">{s.label}</h2>
              <p className="mt-1 flex-1 text-sm leading-relaxed text-muted">{s.description}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {samples > 0 && <Pill tone="amber">{samples} sample</Pill>}
                {drafts > 0 && <Pill tone="blue">{drafts} draft{drafts === 1 ? "" : "s"}</Pill>}
                <span className="ml-auto inline-flex items-center gap-1 text-sm font-semibold text-blue">
                  Manage <Icon name="chevron" size={14} className="transition group-hover:translate-x-0.5" />
                </span>
              </div>
            </Link>
          );
        })}

        <Link href="/admin/content/site-settings" className="group flex flex-col rounded-[1.25rem] bg-ink p-5 text-white shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift">
          <div className="mb-3 flex items-center justify-between">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-gold">
              <Icon name="settings" size={20} />
            </span>
            <Pill tone={db.settings.advisory.active ? "amber" : "neutral"}>{db.settings.advisory.active ? "Advisory on" : "Advisory off"}</Pill>
          </div>
          <h2 className="text-base font-bold">Site settings</h2>
          <p className="mt-1 flex-1 text-sm leading-relaxed text-white/70">Phone numbers, email, visiting hours, tagline and the advisory banner at the top of every page.</p>
          <span className="mt-3 inline-flex items-center gap-1 self-end text-sm font-semibold text-gold">
            Edit <Icon name="chevron" size={14} className="transition group-hover:translate-x-0.5" />
          </span>
        </Link>
      </div>
    </>
  );
}
