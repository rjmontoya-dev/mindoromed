import Link from "next/link";
import { readDb } from "@/lib/db";
import { LIST_ICONS, PAGE_LISTS, SITE_SETTINGS_LIST } from "@/lib/admin/pageLists";
import { SCHEMAS } from "@/lib/admin/schemas";
import { requireArea } from "@/lib/admin/server";
import { PAGE_IMAGES } from "@/lib/pageImages";
import { PAGE_TEXT } from "@/lib/pageText";
import { Icon } from "@/components/admin/icons";
import { PagedTable } from "@/components/admin/Pagination";
import { PageHeader, Pill } from "@/components/admin/ui";

const SHARED_TEXT = PAGE_TEXT.filter((p) => p.shared);
const PAGES = PAGE_TEXT.filter((p) => !p.shared);
const listLabel = (key: string) => (key === "site-settings" ? SITE_SETTINGS_LIST.label : (SCHEMAS.find((s) => s.key === key)?.label ?? key));
const listHref = (key: string) =>
  key === "site-settings" ? "/admin/content/site-settings" : SHARED_TEXT.some((p) => p.key === key) ? `/admin/content/pages/${key}` : `/admin/content/${key}`;

/**
 * Website content: a table of the public pages (each row opens that page with its text, images
 * and lists), then a table of the shared content used across pages.
 */
export default async function ContentPage() {
  await requireArea("content");
  const db = readDb();
  const textEdits = Object.keys(db.pageText ?? {});
  const imageEdits = Object.keys(db.pageImages ?? {});
  const countIn = (ids: string[], page: string) => ids.filter((id) => id.startsWith(`${page}.`)).length;

  const shared = [
    // Text shown on every page (the footer), edited like a page.
    ...SHARED_TEXT.map((p) => ({
      key: p.key,
      label: p.label,
      description: "The words at the bottom of every page: tagline, column headings and links. Contact details come from Site settings.",
      count: undefined,
      samples: 0,
      drafts: 0,
      edited: countIn(textEdits, p.key),
    })),
    ...SCHEMAS.map((s) => {
      const list = db[s.key] as { sample?: boolean; status?: string }[];
      return {
        key: s.key,
        label: s.label,
        description: s.description,
        count: list.length,
        samples: list.filter((x) => x.sample).length,
        drafts: s.key === "news" ? list.filter((x) => x.status === "draft").length : 0,
        edited: 0,
      };
    }),
    { key: "site-settings", label: SITE_SETTINGS_LIST.label, description: SITE_SETTINGS_LIST.description, count: undefined, samples: 0, drafts: 0, edited: 0 },
  ];
  const usedOn = (key: string) => PAGE_TEXT.filter((p) => PAGE_LISTS[p.key]?.includes(key));
  const isSharedText = (key: string) => SHARED_TEXT.some((p) => p.key === key);

  return (
    <>
      <PageHeader
        eyebrow="Website"
        title="Website content"
        description="Every page of the public site. Open a page to edit its words, change its pictures, or jump to the lists shown on it. Changes appear as soon as you save."
        actions={
          <Link href="/admin/content/media" className="btn btn-ghost">
            <Icon name="file" size={15} /> Media library ({db.media?.length ?? 0})
          </Link>
        }
      />

      <section aria-labelledby="pages-title" className="card mb-8 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-4">
          <h2 id="pages-title" className="text-base font-bold text-ink">
            Pages
          </h2>
          <span className="text-sm text-muted">{PAGES.length} pages</span>
        </div>
        <PagedTable
          wrapClassName="relative overflow-x-auto"
          tableClassName="w-full min-w-[46rem] text-left text-sm"
          label="Page list pages"
          noun="pages"
          head={
            <thead className="bg-cloud text-xs font-bold uppercase tracking-wider text-muted">
              <tr>
                <th scope="col" className="px-5 py-3">
                  Page
                </th>
                <th scope="col" className="px-4 py-3">
                  Text
                </th>
                <th scope="col" className="px-4 py-3">
                  Images
                </th>
                <th scope="col" className="px-4 py-3">
                  Lists on the page
                </th>
                <th scope="col" className="px-5 py-3 text-right">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
          }
          rows={PAGES.map((p) => {
                const sections = new Set(p.fields.map((f) => f.group)).size;
                const tEdited = countIn(textEdits, p.key);
                const imgs = PAGE_IMAGES[p.key]?.length ?? 0;
                const iEdited = countIn(imageEdits, p.key);
                const lists = PAGE_LISTS[p.key] ?? [];
                return (
                  <tr key={p.key} className="align-middle transition hover:bg-cloud/60">
                    <th scope="row" className="px-5 py-3.5 font-normal">
                      <Link href={`/admin/content/pages/${p.key}`} className="font-bold text-ink hover:text-blue hover:underline">
                        {p.label}
                      </Link>
                      <span className="block text-xs text-muted">{p.path}</span>
                    </th>
                    <td className="px-4 py-3.5">
                      <span className="text-ink">
                        {sections} part{sections === 1 ? "" : "s"}
                      </span>
                      {tEdited > 0 && (
                        <span className="ml-2">
                          <Pill tone="amber">{tEdited} edited</Pill>
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      {imgs ? (
                        <>
                          <span className="text-ink">
                            {imgs} photo{imgs === 1 ? "" : "s"}
                          </span>
                          {iEdited > 0 && (
                            <span className="ml-2">
                              <Pill tone="amber">{iEdited} changed</Pill>
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-muted">None</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      {lists.length ? (
                        <span className="flex flex-wrap gap-1.5">
                          {lists.map((k) => (
                            <Link key={k} href={listHref(k)} className="inline-flex items-center gap-1 rounded-full bg-mist px-2.5 py-1 text-xs font-semibold text-blue hover:bg-navy hover:text-white">
                              <Icon name={LIST_ICONS[k] ?? "file"} size={12} /> {listLabel(k)}
                            </Link>
                          ))}
                        </span>
                      ) : (
                        <span className="text-muted">None</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <span className="inline-flex items-center gap-1">
                        <a href={p.path} target="_blank" rel="noreferrer" className="rounded-lg p-2 text-muted hover:bg-mist hover:text-navy" aria-label={`View the ${p.label} page`} title="View page">
                          <Icon name="external" size={16} />
                        </a>
                        <Link href={`/admin/content/pages/${p.key}`} className="btn btn-primary min-h-9! py-1.5! text-sm">
                          Edit <span className="sr-only">{p.label} page</span>
                        </Link>
                      </span>
                    </td>
                  </tr>
                );
              })}
        />
      </section>

      <section aria-labelledby="shared-title" className="card overflow-hidden">
        <div className="border-b border-line px-5 py-4">
          <h2 id="shared-title" className="text-base font-bold text-ink">
            Shared content
          </h2>
          <p className="text-sm text-muted">Lists and settings that appear on more than one page. Edit them once; every page that shows them updates.</p>
        </div>
        <PagedTable
          wrapClassName="relative overflow-x-auto"
          tableClassName="w-full min-w-[46rem] text-left text-sm"
          label="Shared content pages"
          noun="items"
          head={
            <thead className="bg-cloud text-xs font-bold uppercase tracking-wider text-muted">
              <tr>
                <th scope="col" className="px-5 py-3">
                  Content
                </th>
                <th scope="col" className="px-4 py-3">
                  Items
                </th>
                <th scope="col" className="px-4 py-3">
                  Shown on
                </th>
                <th scope="col" className="px-5 py-3 text-right">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
          }
          rows={shared.map((s) => {
                const pages = usedOn(s.key);
                return (
                  <tr key={s.key} className="align-middle transition hover:bg-cloud/60">
                    <th scope="row" className="px-5 py-3.5 font-normal">
                      <span className="flex items-start gap-3">
                        <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-mist text-blue">
                          <Icon name={LIST_ICONS[s.key] ?? "file"} size={17} />
                        </span>
                        <span className="min-w-0">
                          <Link href={listHref(s.key)} className="font-bold text-ink hover:text-blue hover:underline">
                            {s.label}
                          </Link>
                          <span className="block max-w-md text-xs leading-relaxed text-muted">{s.description}</span>
                        </span>
                      </span>
                    </th>
                    <td className="px-4 py-3.5">
                      {s.count === undefined ? (
                        s.edited > 0 ? (
                          <Pill tone="amber">{s.edited} edited</Pill>
                        ) : s.key === "site-settings" && db.settings.advisory.active ? (
                          <Pill tone="amber">Advisory on</Pill>
                        ) : (
                          <span className="text-muted">Every page</span>
                        )
                      ) : (
                        <span className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold text-ink">{s.count}</span>
                          {s.samples > 0 && <Pill tone="amber">{s.samples} sample</Pill>}
                          {s.drafts > 0 && <Pill tone="blue">{s.drafts} draft{s.drafts === 1 ? "" : "s"}</Pill>}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-muted">{isSharedText(s.key) ? "Every page" : pages.length ? pages.map((p) => p.label).join(", ") : "Its own pages"}</td>
                    <td className="px-5 py-3.5 text-right">
                      <Link href={listHref(s.key)} className="btn btn-ghost min-h-9! py-1.5! text-sm">
                        Manage <span className="sr-only">{s.label}</span>
                      </Link>
                    </td>
                  </tr>
                );
              })}
        />
      </section>
    </>
  );
}
