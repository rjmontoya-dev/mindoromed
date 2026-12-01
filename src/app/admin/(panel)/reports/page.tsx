import Link from "next/link";
import { requireArea } from "@/lib/admin/server";
import { readDb } from "@/lib/db";
import { METHOD_LABEL, peso } from "@/lib/hospital/billing";
import { getCashReport, getCensus, manilaDate } from "@/lib/hospital/queries";
import type { PaymentMethod } from "@/lib/hospital/types";
import { sql } from "@/lib/sqlite";
import type { AgentName } from "@/lib/types";
import { Icon, type IconName } from "@/components/admin/icons";
import { PageHeader, Pill } from "@/components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Reports" };

const AGENT_LABEL: Record<AgentName, string> = {
  "front-desk": "Front desk chatbot", feedback: "Feedback triage", content: "Content", operations: "Operations summary", registration: "Registration helper",
  discharge: "Discharge packet", "charge-check": "Charge checker", claims: "Claims prep", "close-out": "Close-out reconciler",
};

function Tile({ icon, label, value, hint }: { icon: IconName; label: string; value: string; hint?: string }) {
  return (
    <div className="card flex items-center gap-3 p-4">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-mist text-blue"><Icon name={icon} size={19} /></span>
      <span className="min-w-0">
        <span className="block text-xl font-bold tabular-nums leading-tight text-ink">{value}</span>
        <span className="block text-sm font-semibold text-navy">{label}</span>
        {hint && <span className="block truncate text-xs text-muted">{hint}</span>}
      </span>
    </div>
  );
}

/** Management reports: totals only, no patient names or charts. */
export default async function ReportsPage() {
  await requireArea("reports");
  const today = manilaDate();
  const dayStart = new Date(`${today}T00:00:00+08:00`).toISOString();
  const census = getCensus();
  const cash = getCashReport(today);
  const n = (q: string, ...args: string[]) => (sql().prepare(q).get(...args) as { n: number | null }).n ?? 0;

  const labsReleased = n("SELECT count(*) AS n FROM orders WHERE kind = 'lab' AND status = 'released' AND released_at >= ?", dayStart);
  const labsWaiting = n("SELECT count(*) AS n FROM orders WHERE kind = 'lab' AND status IN ('ordered','received')");
  const labMinutes = Math.round(n("SELECT avg((julianday(released_at) - julianday(ordered_at)) * 1440) AS n FROM orders WHERE kind = 'lab' AND status = 'released' AND released_at >= ?", dayStart));
  const packetsSigned = n("SELECT count(*) AS n FROM discharge_packets WHERE status = 'signed' AND signed_at >= ?", dayStart);
  const dischargeOrders = n("SELECT count(*) AS n FROM orders WHERE kind = 'discharge' AND status = 'ordered'");
  const admitOrders = n("SELECT count(*) AS n FROM orders WHERE kind = 'admit' AND status = 'ordered'");
  const phicCount = n("SELECT count(*) AS n FROM loas WHERE provider = 'PhilHealth' AND status = 'approved' AND decided_at >= ?", dayStart);
  const phicTotal = n("SELECT sum(approved_amount) AS n FROM loas WHERE provider = 'PhilHealth' AND status = 'approved' AND decided_at >= ?", dayStart);
  const closes = sql().prepare("SELECT cashier, started_at, ended_at, difference, engine, data FROM shift_closes WHERE closed_at >= ? ORDER BY closed_at DESC").all(dayStart) as {
    cashier: string; started_at: string; ended_at: string; difference: number; engine: string; data: string;
  }[];

  const db = readDb();
  const weekAgo = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const runs = new Map<AgentName, number>();
  for (const r of db.agentRuns) if (r.at >= weekAgo) runs.set(r.agent, (runs.get(r.agent) ?? 0) + 1);
  const fb = db.feedback;
  const time = (iso: string) => new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", hour: "numeric", minute: "2-digit" }).format(new Date(iso));

  return (
    <>
      <PageHeader eyebrow="Overview" title="Reports" description={`Today, ${today}. Totals only: no patient names or charts. Figures from sample data are part of the demo.`} />

      <h2 className="mb-2 text-sm font-bold uppercase tracking-wider text-muted">Patients</h2>
      <section className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Patients today">
        <Tile icon="door" label="Inpatients" value={String(census.inpatients)} hint={`${census.admittedToday} admitted · ${census.dischargedToday} discharged today`} />
        <Tile icon="siren" label="In the ER now" value={String(census.erNow)} hint={`${census.opdToday} clinic visits today`} />
        <Tile icon="bed" label="Bed occupancy" value={`${census.occupancyRate}%`} hint={`${census.bedsAvailable} of ${census.bedsTotal} beds ready`} />
        <Tile icon="clipboard" label="Orders waiting on admitting" value={String(admitOrders + dischargeOrders)} hint={`${admitOrders} admit · ${dischargeOrders} discharge`} />
      </section>

      <h2 className="mb-2 text-sm font-bold uppercase tracking-wider text-muted">Clinical turnaround</h2>
      <section className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Clinical turnaround">
        <Tile icon="flask" label="Lab results released today" value={String(labsReleased)} hint={labsReleased ? `Average ${labMinutes} min from order to release` : "None yet today"} />
        <Tile icon="flask" label="Lab tests waiting" value={String(labsWaiting)} />
        <Tile icon="clipboard" label="Discharge packets signed today" value={String(packetsSigned)} />
        <Tile icon="shield" label="HMO approvals pending" value={String(census.pendingLoas)} />
      </section>

      <h2 className="mb-2 text-sm font-bold uppercase tracking-wider text-muted">Money</h2>
      <section className="mb-6 grid gap-5 xl:grid-cols-3">
        <div className="card p-5">
          <h3 className="mb-3 font-bold text-ink">Collected today</h3>
          <p className="text-3xl font-extrabold tabular-nums text-ink">{peso(cash.total)}</p>
          <dl className="mt-3 space-y-1 text-sm">
            {(Object.keys(METHOD_LABEL) as PaymentMethod[]).map((m) => (
              <div key={m} className="flex justify-between"><dt className="text-muted">{METHOD_LABEL[m]}</dt><dd className="tabular-nums">{peso(cash.byMethod[m] ?? 0)}</dd></div>
            ))}
          </dl>
          {cash.voidedCount > 0 && <p className="mt-2 text-xs text-muted">{cash.voidedCount} receipt(s) cancelled today.</p>}
        </div>
        <div className="card p-5">
          <h3 className="mb-3 font-bold text-ink">PhilHealth and open balances</h3>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-muted">PhilHealth deductions applied today</dt><dd className="tabular-nums">{phicCount} · {peso(phicTotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Charges posted today</dt><dd className="tabular-nums">{peso(census.chargesToday)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Open balances</dt><dd className="tabular-nums">{peso(census.openBalances)}</dd></div>
          </dl>
          <p className="mt-3 text-xs text-muted">PhilHealth amounts in this demo are sample amounts, not official case rates.</p>
        </div>
        <div className="card p-5">
          <h3 className="mb-3 font-bold text-ink">Cashier shift closes today</h3>
          {closes.length === 0 ? <p className="text-sm text-muted">No shift closed yet today.</p> : (
            <ul className="space-y-2 text-sm">
              {closes.map((c, i) => {
                const d = JSON.parse(c.data) as { receipts?: { count: number } };
                return (
                  <li key={i} className="flex flex-wrap items-center justify-between gap-2">
                    <span><b className="text-ink">{c.cashier}</b> <span className="text-xs text-muted">{time(c.started_at)}–{time(c.ended_at)} · {d.receipts?.count ?? 0} receipt(s)</span></span>
                    <Pill tone={c.difference === 0 ? "green" : "red"}>{c.difference === 0 ? "Balanced" : `${c.difference > 0 ? "Over" : "Short"} ${peso(Math.abs(c.difference))}`}</Pill>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      <h2 className="mb-2 text-sm font-bold uppercase tracking-wider text-muted">Feedback and agents</h2>
      <section className="grid gap-5 xl:grid-cols-2">
        <div className="card p-5">
          <h3 className="mb-3 font-bold text-ink">Patient feedback</h3>
          <dl className="space-y-1 text-sm">
            <div className="flex justify-between"><dt className="text-muted">New, not yet read</dt><dd>{fb.filter((f) => f.status === "new").length}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">In review</dt><dd>{fb.filter((f) => f.status === "in_review").length}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">High urgency, still open</dt><dd>{fb.filter((f) => f.urgency === "high" && f.status !== "resolved").length}</dd></div>
          </dl>
          <Link href="/admin/feedback" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-blue hover:underline">Open the feedback inbox <Icon name="chevron" size={14} /></Link>
        </div>
        <div className="card p-5">
          <h3 className="mb-3 font-bold text-ink">Agent runs, last 7 days</h3>
          <ul className="grid gap-1 text-sm sm:grid-cols-2">
            {(Object.keys(AGENT_LABEL) as AgentName[]).map((a) => (
              <li key={a} className="flex justify-between gap-2"><span className="text-muted">{AGENT_LABEL[a]}</span><span className="tabular-nums">{runs.get(a) ?? 0}</span></li>
            ))}
          </ul>
          <Link href="/admin/agents" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-blue hover:underline">Run history <Icon name="chevron" size={14} /></Link>
        </div>
      </section>
    </>
  );
}
