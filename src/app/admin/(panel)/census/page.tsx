import Link from "next/link";
import { requireArea } from "@/lib/admin/server";
import { can } from "@/lib/auth";
import { METHOD_LABEL, peso } from "@/lib/hospital/billing";
import { getCensus } from "@/lib/hospital/queries";
import type { PaymentMethod } from "@/lib/hospital/types";
import { AutoRefresh, CollectionsChart, DaysTable, FlowChart } from "@/components/admin/hospital/census/Charts";
import { Icon, type IconName } from "@/components/admin/icons";
import { PageHeader } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

function Tile({ label, value, sub, icon, href, accent }: { label: string; value: string | number; sub?: string; icon: IconName; href?: string; accent?: boolean }) {
  const body = (
    <div className={`flex h-full flex-col rounded-2xl p-4 ${accent ? "bg-navy text-white" : "card"}`}>
      <span className={`mb-3 flex h-9 w-9 items-center justify-center rounded-xl ${accent ? "bg-white/10 text-gold" : "bg-mist text-blue"}`}>
        <Icon name={icon} size={18} />
      </span>
      <span className={`text-2xl font-bold tabular-nums tracking-tight ${accent ? "text-white" : "text-ink"}`}>{value}</span>
      <span className={`mt-0.5 text-sm font-medium ${accent ? "text-white/75" : "text-muted"}`}>{label}</span>
      {sub && <span className={`mt-1 text-xs ${accent ? "text-white/60" : "text-muted"}`}>{sub}</span>}
    </div>
  );
  return href ? <Link href={href} className="block transition hover:-translate-y-0.5">{body}</Link> : body;
}

export default async function CensusPage() {
  const user = await requireArea("census");
  const c = getCensus();
  const money = can(user, "cashier") || can(user, "billing");
  const dateLabel = new Date(`${c.date}T12:00:00+08:00`).toLocaleDateString("en-PH", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "Asia/Manila" });

  return (
    <>
      <AutoRefresh />
      <PageHeader
        eyebrow="Overview"
        title="Census"
        description={`${dateLabel}. Updates every minute. Counts come from admissions, ER and clinic visits, and payments recorded in this system.`}
        actions={can(user, "admissions") ? <Link href="/admin/admissions" className="btn btn-ghost !min-h-10 !text-sm"><Icon name="door" size={16} /> Admissions</Link> : null}
      />

      <section aria-label="Today" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Tile accent label="Inpatients now" value={c.inpatients} sub={`${c.bedsOccupied} of ${c.bedsTotal} beds`} icon="bed" href={can(user, "admissions") ? "/admin/admissions" : undefined} />
        <Tile label="In the ER now" value={c.erNow} icon="siren" href={can(user, "er") ? "/admin/er" : undefined} />
        <Tile label="Clinic visits today" value={c.opdToday} icon="stethoscope" />
        <Tile label="Admitted today" value={c.admittedToday} icon="door" />
        <Tile label="Discharged today" value={c.dischargedToday} icon="check" />
        <Tile label="Bed occupancy" value={`${c.occupancyRate}%`} sub={`${c.bedsAvailable} beds ready`} icon="chart" href={can(user, "rooms") ? "/admin/rooms" : undefined} />
      </section>

      {money && (
        <section aria-label="Money today" className="mt-3 grid grid-cols-2 gap-3 xl:grid-cols-4">
          <Tile label="Collected today" value={peso(c.collectedToday)} sub={(Object.keys(c.collectedByMethod) as PaymentMethod[]).filter((m) => c.collectedByMethod[m] > 0).map((m) => `${METHOD_LABEL[m]} ${peso(c.collectedByMethod[m])}`).join(" · ") || "No payments yet"} icon="wallet" href={can(user, "cashier") ? "/admin/cashier" : undefined} />
          <Tile label="Charges posted today" value={peso(c.chargesToday)} icon="receipt" />
          <Tile label="Open balances" value={peso(c.openBalances)} sub="Owed on open and finished visits" icon="alert" href={can(user, "billing") ? "/admin/billing" : undefined} />
          <Tile label="HMO approvals pending" value={c.pendingLoas} icon="shield" href={can(user, "billing") ? "/admin/billing" : undefined} />
        </section>
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <section className="card p-5" aria-labelledby="flow-title">
          <h2 id="flow-title" className="font-bold text-ink">Admissions and discharges, last 7 days</h2>
          <p className="mb-4 text-sm text-muted">Hover a day for the numbers.</p>
          <FlowChart days={c.last7} />
          {!money && <DaysTable days={c.last7.map((d) => ({ ...d, collected: 0 }))} />}
        </section>

        <section className="card p-5" aria-labelledby="beds-title">
          <h2 id="beds-title" className="font-bold text-ink">Beds by type</h2>
          <p className="mb-4 text-sm text-muted">Occupied out of all beds of that type.</p>
          <ul className="space-y-3.5">
            {c.byType.map((t) => (
              <li key={t.type}>
                <div className="mb-1 flex items-baseline justify-between text-sm">
                  <span className="font-semibold text-ink">{t.type}</span>
                  <span className="tabular-nums text-muted"><b className="text-ink">{t.occupied}</b> of {t.total} occupied · {t.available} ready</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-mist" role="img" aria-label={`${t.type}: ${t.occupied} of ${t.total} occupied`}>
                  <div className="h-full rounded-full" style={{ width: `${t.total ? (t.occupied / t.total) * 100 : 0}%`, background: "#2f6fc0" }} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {money && (
        <section className="card mt-6 p-5" aria-labelledby="cash-title">
          <h2 id="cash-title" className="font-bold text-ink">Payments collected, last 7 days</h2>
          <p className="mb-4 text-sm text-muted">Receipts issued in this system, cancelled receipts excluded.</p>
          <CollectionsChart days={c.last7} />
          <DaysTable days={c.last7} />
        </section>
      )}

      <p className="mt-6 text-xs text-muted">All patients, amounts and history on this screen are sample data for the presentation.</p>
    </>
  );
}
