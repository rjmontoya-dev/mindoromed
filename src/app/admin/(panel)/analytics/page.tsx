import Link from "next/link";
import { getStats, RANGES, type Device, type Range } from "@/lib/analytics";
import { requireArea } from "@/lib/admin/server";
import { Icon, type IconName } from "@/components/admin/icons";
import { PagedTable } from "@/components/admin/Pagination";
import { PageHeader, SampleTag } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

const DEVICE: Record<Device, { label: string; icon: IconName }> = {
  phone: { label: "Phone", icon: "smartphone" },
  computer: { label: "Computer", icon: "monitor" },
  tablet: { label: "Tablet", icon: "tablet" },
};

const pct = (n: number, total: number) => (total ? Math.round((n / total) * 100) : 0);

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  await requireArea("analytics");
  const { range: raw } = await searchParams;
  const range: Range = RANGES.some((r) => r.key === raw) ? (raw as Range) : "7";
  const s = getStats(range);
  const deviceTotal = s.devices.reduce((t, d) => t + d.visitors, 0);
  const topViews = s.pages[0]?.views ?? 0;

  return (
    <>
      <PageHeader eyebrow="Website" title="Analytics" description="How many people visit the website, what they use to open it, and which pages they read most." />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Time period" className="flex flex-wrap gap-1.5">
          {RANGES.map((r) => (
            <Link
              key={r.key}
              href={`/admin/analytics?range=${r.key}`}
              aria-current={r.key === range ? "page" : undefined}
              className={`inline-flex items-center rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${r.key === range ? "border-navy bg-navy text-white" : "border-line bg-white text-navy hover:bg-mist"}`}
            >
              {r.label}
            </Link>
          ))}
        </nav>
        {s.sample && <SampleTag />}
      </div>

      <section aria-label="Totals" className="mb-5 grid gap-3 sm:grid-cols-2">
        <div className="card flex items-center gap-3 p-5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-mist text-blue"><Icon name="users" size={19} /></span>
          <div>
            <p className="text-3xl font-bold tabular-nums leading-tight text-ink">{s.visitors.toLocaleString("en-PH")}</p>
            <p className="text-sm font-semibold text-navy">Visitors</p>
          </div>
        </div>
        <div className="card flex items-center gap-3 p-5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-mist text-blue"><Icon name="eye" size={19} /></span>
          <div>
            <p className="text-3xl font-bold tabular-nums leading-tight text-ink">{s.views.toLocaleString("en-PH")}</p>
            <p className="text-sm font-semibold text-navy">Pages viewed</p>
          </div>
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-3 xl:items-start">
        <section aria-labelledby="devices-title" className="card p-5 md:p-6">
          <h2 id="devices-title" className="mb-4 text-base font-bold text-ink">Devices used</h2>
          {deviceTotal === 0 ? (
            <p className="py-6 text-center text-sm text-muted">No visits in this period yet.</p>
          ) : (
            <ul className="space-y-4">
              {s.devices.map((d) => (
                <li key={d.device}>
                  <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                    <span className="flex items-center gap-2 font-semibold text-navy">
                      <Icon name={DEVICE[d.device].icon} size={17} className="text-blue" /> {DEVICE[d.device].label}
                    </span>
                    <span className="tabular-nums text-muted">
                      <b className="text-ink">{pct(d.visitors, deviceTotal)}%</b> · {d.visitors.toLocaleString("en-PH")}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-mist">
                    <div className="h-full rounded-full bg-blue" style={{ width: `${pct(d.visitors, deviceTotal)}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="pages-title" className="card overflow-hidden xl:col-span-2">
          <h2 id="pages-title" className="border-b border-line px-5 py-4 text-base font-bold text-ink">Most visited pages</h2>
          {s.pages.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted">No visits in this period yet.</p>
          ) : (
            <PagedTable
              tableClassName="w-full min-w-[34rem] text-left text-sm"
              label="Most visited page list pages"
              noun="pages"
              head={
                <thead className="border-b border-line bg-cloud text-xs uppercase tracking-wider text-muted">
                  <tr>
                    <th scope="col" className="px-5 py-3 font-semibold">Page</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">Views</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">Visitors</th>
                    <th scope="col" className="w-40 px-5 py-3 font-semibold"><span className="sr-only">Share of views</span></th>
                  </tr>
                </thead>
              }
              rows={s.pages.map((p) => (
                <tr key={p.path}>
                  <th scope="row" className="px-5 py-3 font-normal">
                    <a href={p.path} target="_blank" rel="noreferrer" className="font-semibold text-ink hover:text-blue hover:underline">{p.label}</a>
                    <span className="block text-xs text-muted">{p.path}</span>
                  </th>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums text-ink">{p.views.toLocaleString("en-PH")}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-muted">{p.visitors.toLocaleString("en-PH")}</td>
                  <td className="px-5 py-3">
                    <div className="h-2 overflow-hidden rounded-full bg-mist" aria-hidden="true">
                      <div className="h-full rounded-full bg-blue" style={{ width: `${pct(p.views, topViews)}%` }} />
                    </div>
                  </td>
                </tr>
              ))}
            />
          )}
        </section>
      </div>

      <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted">
        <Icon name="info" size={14} className="mt-0.5 shrink-0" />
        Counted on our own server, without cookies, and no IP address is kept. A visitor counts once a day, so someone who comes back on another day is counted again. Staff signed in to the admin and search-engine bots are not counted.
      </p>
    </>
  );
}
