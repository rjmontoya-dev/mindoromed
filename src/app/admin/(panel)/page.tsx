import Link from "next/link";
import { opsSummary } from "@/lib/agents";
import { can } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { formatDate, occupancy, STATUS_META, timeAgo } from "@/lib/format";
import { requireArea } from "@/lib/admin/server";
import { ROOM_STATUSES } from "@/lib/types";
import { peso } from "@/lib/hospital/billing";
import { getCensus } from "@/lib/hospital/queries";
import { sql } from "@/lib/sqlite";
import { Icon, type IconName } from "@/components/admin/icons";
import { EngineTag, PageHeader, Pill } from "@/components/admin/ui";

function Ring({ rate }: { rate: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative h-36 w-36 shrink-0">
      <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90" role="img" aria-label={`Occupancy ${rate} percent`}>
        <circle cx="64" cy="64" r={r} fill="none" stroke="#e6eaf7" strokeWidth="12" />
        <circle cx="64" cy="64" r={r} fill="none" stroke="url(#ring)" strokeWidth="12" strokeLinecap="round" strokeDasharray={`${(rate / 100) * c} ${c}`} />
        <defs>
          <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#4ba3d9" />
            <stop offset="1" stopColor="#1b2a6b" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold tracking-tight text-ink">{rate}%</span>
        <span className="text-[0.7rem] font-semibold uppercase tracking-wider text-muted">occupied</span>
      </div>
    </div>
  );
}

function QueueCard({ href, icon, label, count, hint, tone }: { href: string; icon: IconName; label: string; count: number; hint: string; tone: string }) {
  return (
    <Link href={href} className="card group flex items-center gap-4 p-4 transition hover:-translate-y-0.5 hover:shadow-lift">
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${tone}`}>
        <Icon name={icon} size={22} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-2xl font-bold leading-none text-ink">{count}</span>
        <span className="mt-1 block text-sm font-semibold text-navy">{label}</span>
        <span className="block truncate text-xs text-muted">{hint}</span>
      </span>
      <Icon name="chevron" size={16} className="text-muted transition group-hover:translate-x-0.5 group-hover:text-blue" />
    </Link>
  );
}

const ACTOR_ICON: Record<string, IconName> = { staff: "users", agent: "sparkles", system: "settings", public: "message" };

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const user = await requireArea("dashboard");
  const { denied } = await searchParams;
  const db = readDb();
  // Bed counts and the ops summary carry no patient data, so the management view sees them too.
  const showRooms = can(user, "rooms") || can(user, "ops");
  const o = occupancy(db.rooms);
  const summary = showRooms ? await opsSummary() : null;
  const census = can(user, "census") ? getCensus() : null;
  const showMoney = can(user, "cashier") || can(user, "billing") || can(user, "reports");
  const n = (q: string) => (sql().prepare(q).get() as { n: number }).n;
  const labWaiting = can(user, "lab") ? n("SELECT count(*) AS n FROM orders WHERE kind = 'lab' AND status IN ('ordered','received')") : 0;
  const labStat = can(user, "lab") ? n("SELECT count(*) AS n FROM orders WHERE kind = 'lab' AND status IN ('ordered','received') AND priority = 'stat'") : 0;
  const resultsReady = can(user, "orders") ? n("SELECT count(*) AS n FROM orders o JOIN encounters e ON e.id = o.encounter_id WHERE o.kind = 'lab' AND o.status = 'released' AND e.status IN ('open','admitted')") : 0;
  const erWaiting = can(user, "orders") ? n("SELECT count(*) AS n FROM encounters WHERE type = 'ER' AND status = 'open'") : 0;
  const bedOrders = can(user, "admissions") ? n("SELECT count(*) AS n FROM orders WHERE kind IN ('admit','discharge') AND status = 'ordered'") : 0;

  const hour = Number(new Intl.DateTimeFormat("en-PH", { hour: "numeric", hour12: false, timeZone: "Asia/Manila" }).format(new Date()));
  const greeting = hour < 12 ? "Magandang umaga" : hour < 18 ? "Magandang hapon" : "Magandang gabi";
  const today = formatDate(new Date().toISOString(), { weekday: "long", month: "long", day: "numeric", year: "numeric" });

  const newFeedback = db.feedback.filter((f) => f.status === "new").length;
  const newApts = db.appointments.filter((a) => a.status === "new").length;
  const newApps = db.applications.filter((a) => a.status === "new").length;
  const drafts = db.news.filter((n) => n.status === "draft").length;
  const posts = [...db.news].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);

  return (
    <>
      <PageHeader
        eyebrow={today}
        title={`${greeting}, ${user.name.replace(/^Demo /, "")}`}
        description="Here is how the hospital and the website look right now."
        actions={
          can(user, "rooms") ? (
            <Link href="/admin/rooms" className="btn btn-primary">
              <Icon name="bed" size={17} /> Open bed board
            </Link>
          ) : undefined
        }
      />

      {denied && (
        <p className="mb-5 flex items-center gap-2 rounded-xl border border-[#f0de8a] bg-[#fff7d1] px-4 py-2.5 text-sm text-[#7a5b00]">
          <Icon name="shield" size={16} /> Your role cannot open that section, so you were brought back here.
        </p>
      )}

      {census && (
        <section aria-label="Hospital today" className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            { href: "/admin/admissions", area: "admissions", icon: "door" as IconName, value: String(census.inpatients), label: "Inpatients", hint: `${census.admittedToday} admitted · ${census.dischargedToday} discharged today` },
            { href: "/admin/er", area: "er", icon: "siren" as IconName, value: String(census.erNow), label: "In the ER now", hint: `${census.opdToday} clinic visits today` },
            { href: "/admin/billing", area: "billing", icon: "shield" as IconName, value: String(census.pendingLoas), label: "HMO approvals pending", hint: "Letters of authorization" },
            showMoney
              ? { href: "/admin/cashier", area: "cashier", icon: "wallet" as IconName, value: peso(census.collectedToday), label: "Collected today", hint: `Open balances ${peso(census.openBalances)}` }
              : { href: "/admin/census", area: "census", icon: "chart" as IconName, value: `${census.occupancyRate}%`, label: "Bed occupancy", hint: `${census.bedsAvailable} beds ready` },
          ].map((t) => {
            const inner = (
              <>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-mist text-blue"><Icon name={t.icon} size={19} /></span>
                <span className="min-w-0">
                  <span className="block text-xl font-bold tabular-nums leading-tight text-ink">{t.value}</span>
                  <span className="block text-sm font-semibold text-navy">{t.label}</span>
                  <span className="block truncate text-xs text-muted">{t.hint}</span>
                </span>
              </>
            );
            return can(user, t.area) ? (
              <Link key={t.label} href={t.href} className="card flex items-center gap-3 p-4 transition hover:-translate-y-0.5 hover:shadow-lift">{inner}</Link>
            ) : (
              <div key={t.label} className="card flex items-center gap-3 p-4">{inner}</div>
            );
          })}
        </section>
      )}

      <div className="grid gap-5 xl:grid-cols-3">
        {showRooms && (
          <section className="card p-5 md:p-6 xl:col-span-2" aria-labelledby="occ-title">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 id="occ-title" className="text-base font-bold text-ink">Beds right now</h2>
              <Pill tone="green" dot>Live</Pill>
            </div>
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
              <Ring rate={o.rate} />
              <div className="grid flex-1 grid-cols-2 gap-2.5 sm:grid-cols-3">
                {ROOM_STATUSES.map((s) => (
                  <div key={s} className="rounded-xl px-3 py-2.5" style={{ background: STATUS_META[s].soft }}>
                    <p className="text-2xl font-bold leading-none" style={{ color: STATUS_META[s].text }}>{o.byStatus[s]}</p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold" style={{ color: STATUS_META[s].text }}>
                      <span className="h-2 w-2 rounded-full" style={{ background: STATUS_META[s].color }} />
                      {STATUS_META[s].label}
                    </p>
                  </div>
                ))}
                <div className="rounded-xl border border-line px-3 py-2.5">
                  <p className="text-2xl font-bold leading-none text-ink">{o.total}</p>
                  <p className="mt-1 text-xs font-semibold text-muted">Total beds</p>
                </div>
              </div>
            </div>
            <div className="mt-5 border-t border-line pt-4">
              <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-muted">Available by bed type</p>
              <div className="grid grid-cols-2 gap-x-6 gap-y-2.5 sm:grid-cols-3">
                {o.byType.map((t) => (
                  <div key={t.type}>
                    <div className="mb-1 flex items-baseline justify-between text-sm">
                      <span className="font-medium text-navy">{t.type}</span>
                      <span className="text-xs text-muted"><b className="text-ink">{t.available}</b> of {t.total} free</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-mist">
                      <div className="h-full rounded-full bg-ok" style={{ width: `${t.total ? (t.available / t.total) * 100 : 0}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {summary && (
          <section className="relative overflow-hidden rounded-[1.25rem] bg-ink p-5 text-white shadow-lift md:p-6" aria-labelledby="ops-title">
            <div className="petal-pattern absolute inset-0 opacity-40" aria-hidden="true" />
            <div className="relative">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 id="ops-title" className="flex items-center gap-2 text-base font-bold">
                  <Icon name="sparkles" size={18} className="text-gold" /> Operations agent
                </h2>
                <EngineTag engine={summary.engine} />
              </div>
              <p className="text-[0.95rem] font-semibold leading-snug">{summary.headline}</p>
              <ul className="mt-3 space-y-1.5 text-sm text-white/80">
                {summary.bullets.map((b) => (
                  <li key={b} className="flex gap-2"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-sky" />{b}</li>
                ))}
              </ul>
              <div className="mt-4 space-y-2">
                {summary.flags.map((f) => (
                  <p key={f.text} className={`flex items-start gap-2 rounded-xl px-3 py-2 text-sm ${f.level === "warn" ? "bg-gold/15 text-[#ffe98a]" : "bg-white/10 text-white/85"}`}>
                    <Icon name={f.level === "warn" ? "alert" : "check"} size={15} className="mt-0.5 shrink-0" /> {f.text}
                  </p>
                ))}
              </div>
              <Link href="/admin/agents" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-gold hover:underline">
                Ask it a question <Icon name="chevron" size={14} />
              </Link>
            </div>
          </section>
        )}
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {can(user, "lab") && <QueueCard href="/admin/lab" icon="flask" label="Lab tests waiting" count={labWaiting} hint={labStat ? `${labStat} marked STAT` : "Specimens to take and results to release"} tone="bg-[#efe8fb] text-[#5a34a8]" />}
        {can(user, "orders") && <QueueCard href="/admin/worklist" icon="stethoscope" label="Patients in the ER" count={erWaiting} hint="To assess and order for" tone="bg-er-soft text-er" />}
        {can(user, "orders") && <QueueCard href="/admin/worklist" icon="flask" label="Lab results released" count={resultsReady} hint="On patients still in the hospital" tone="bg-mist text-blue" />}
        {can(user, "admissions") && <QueueCard href="/admin/admissions" icon="door" label="Admit and discharge orders" count={bedOrders} hint="Waiting for the admitting desk" tone="bg-[#fff5d6] text-[#7a5600]" />}
        {can(user, "feedback") && <QueueCard href="/admin/feedback" icon="message" label="New feedback" count={newFeedback} hint="Waiting for a first look" tone="bg-er-soft text-er" />}
        {can(user, "appointments") && <QueueCard href="/admin/appointments" icon="calendar" label="Appointment requests" count={newApts} hint="To call back and confirm" tone="bg-mist text-blue" />}
        {can(user, "careers") && <QueueCard href="/admin/careers" icon="briefcase" label="New job applications" count={newApps} hint={`${db.jobs.filter((j) => j.open).length} open positions`} tone="bg-[#efe8fb] text-[#5a34a8]" />}
        {can(user, "content") && <QueueCard href="/admin/content/news" icon="file" label="Draft posts" count={drafts} hint={`${db.news.length - drafts} published`} tone="bg-[#fff5d6] text-[#7a5600]" />}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section className="card p-5 md:p-6" aria-labelledby="posts-title">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="posts-title" className="text-base font-bold text-ink">Latest posts</h2>
            {can(user, "content") && <Link href="/admin/content/news" className="text-sm font-semibold text-blue hover:underline">Manage</Link>}
          </div>
          {posts.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">No posts yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {posts.map((p) => (
                <li key={p.id} className="flex items-start gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">{p.title}</p>
                    <p className="mt-0.5 text-xs text-muted">{p.category} · {formatDate(p.date)}</p>
                  </div>
                  <Pill tone={p.status === "published" ? "green" : "amber"}>{p.status === "published" ? "Published" : "Draft"}</Pill>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-5 md:p-6" aria-labelledby="act-title">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="act-title" className="text-base font-bold text-ink">Recent activity</h2>
            {can(user, "log") && <Link href="/admin/log" className="text-sm font-semibold text-blue hover:underline">Full log</Link>}
          </div>
          <ul className="space-y-3">
            {db.log.slice(0, 7).map((l) => (
              <li key={l.id} className="flex items-start gap-3">
                <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${l.actorType === "agent" ? "bg-[#efe8fb] text-[#5a34a8]" : "bg-mist text-blue"}`}>
                  <Icon name={ACTOR_ICON[l.actorType] ?? "info"} size={14} />
                </span>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="text-ink"><b className="font-semibold">{l.actor}</b> <span className="text-muted">{l.action.charAt(0).toLowerCase() + l.action.slice(1)}</span></p>
                  <p className="truncate text-xs text-muted">{l.target} · {timeAgo(l.at)}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
