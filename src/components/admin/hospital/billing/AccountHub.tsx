"use client";

import Link from "next/link";
import { useState } from "react";
import { DISCOUNT_LABEL, peso } from "@/lib/hospital/billing";
import { useData } from "../../hooks";
import { Icon, type IconName } from "../../icons";
import { ErrorNote, Pill, SampleTag, SkeletonRows } from "../../ui";
import { PatientName, StatusPill, TriagePill, TypePill, since, when, type Account } from "../shared";
import { ChargesPanel } from "./ChargesPanel";
import { CloseOutPanel } from "./CloseOutPanel";
import { HmoPanel } from "./HmoPanel";
import { PaymentsPanel } from "./PaymentsPanel";
import { StatementPanel } from "./StatementPanel";
import { ChecksPanel } from "./ChecksPanel";
import { ChartPanel, DischargePanel, OrdersPanel } from "../clinical/ChartPanels";
import type { Chart } from "@/lib/hospital/clinical-types";
import type { Perms } from "./common";

type Tab = "chart" | "orders" | "discharge" | "checks" | "charges" | "statement" | "hmo" | "payments" | "close" | "activity";

export function AccountHub({ encounterId, perms }: { encounterId: string; perms: Perms }) {
  const { data, error, loading, reload } = useData<{ account: Account }>(`/api/admin/hospital/encounters/${encounterId}`);
  const clinical = perms.chart || perms.orders;
  // Billing, cashier and admitting work the money tabs; doctors see the chart and the close-out only.
  const money = perms.charges || perms.billing || perms.cashier || perms.admissions;
  const seesChart = clinical || perms.admissions || perms.billing;
  const chartData = useData<{ chart: Chart }>(seesChart ? `/api/admin/hospital/clinical/${encounterId}` : "");
  const [tab, setTab] = useState<Tab>(clinical ? "chart" : perms.cashier && !perms.charges ? "payments" : "charges");
  const reloadAll = () => {
    void reload();
    if (seesChart) void chartData.reload();
  };

  if (loading && !data) return <SkeletonRows rows={5} />;
  if (error && !data) return <ErrorNote message={error} />;
  if (!data) return null;
  const a = data.account;
  const e = a.encounter;
  const chart = chartData.data?.chart ?? null;
  const pendingLabs = chart?.orders.filter((o) => o.kind === "lab" && (o.status === "ordered" || o.status === "received")).length ?? 0;
  const chartPerms = { chart: perms.chart, orders: perms.orders, meds: perms.chart && perms.charges };

  const tabs: { key: Tab; label: string; icon: IconName; badge?: string }[] = [
    ...(clinical ? [
      { key: "chart" as Tab, label: "Chart", icon: "activity" as IconName },
      { key: "orders" as Tab, label: "Orders and labs", icon: "flask" as IconName, badge: pendingLabs ? String(pendingLabs) : undefined },
    ] : []),
    ...(e.type === "INPATIENT" && seesChart ? [{ key: "discharge" as Tab, label: "Discharge packet", icon: "clipboard" as IconName, badge: chart?.packet?.status === "draft" ? "!" : undefined }] : []),
    ...(perms.billing ? [{ key: "checks" as Tab, label: "Checks", icon: "sparkles" as IconName }] : []),
    ...(money ? [
      { key: "charges" as Tab, label: "Charges", icon: "list" as IconName, badge: String(a.charges.filter((c) => !c.voided).length) },
      { key: "statement" as Tab, label: "Statement", icon: "receipt" as IconName },
      { key: "hmo" as Tab, label: "HMO", icon: "shield" as IconName, badge: a.loas.some((l) => l.status === "requested") ? "!" : undefined },
      { key: "payments" as Tab, label: "Payments", icon: "wallet" as IconName },
    ] : []),
    // Completing an inpatient discharge (bed release) is the desk's job; doctors write the order in the packet tab.
    ...(money || e.type !== "INPATIENT" ? [{ key: "close" as Tab, label: e.status === "admitted" ? "Discharge clearance" : "Close out", icon: "door" as IconName }] : []),
    ...(e.type === "INPATIENT" ? [{ key: "activity" as Tab, label: "Stay", icon: "transfer" as IconName }] : []),
  ];
  const back = perms.billing ? { href: "/admin/billing", label: "Billing" } : perms.orders ? { href: "/admin/worklist", label: "My patients" } : perms.admissions && e.type === "INPATIENT" ? { href: "/admin/admissions", label: "Admissions" } : perms.er ? { href: "/admin/er", label: "Emergency room" } : perms.cashier ? { href: "/admin/cashier", label: "Cashier" } : { href: `/admin/patients/${a.patient.id}`, label: "Patient" };

  return (
    <div className="space-y-5">
      <Link href={back.href} className="inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-navy">
        <Icon name="chevron" size={14} className="rotate-180" /> Back to {back.label}
      </Link>

      <div className={`grid gap-5 ${money ? "xl:grid-cols-[1fr_22rem]" : ""}`}>
        <header className="card p-5 md:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <PatientName p={a.patient} size="lg" />
            <div className="flex flex-wrap items-center gap-2">
              <TypePill type={e.type} />
              <StatusPill status={e.status} />
              <TriagePill level={e.triageLevel} />
              {e.sample && <SampleTag />}
            </div>
          </div>
          <dl className="mt-5 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <Detail label="Visit no."><span className="font-mono">{e.encNo}</span></Detail>
            <Detail label="Doctor">{a.doctorName || "—"}</Detail>
            <Detail label={e.type === "INPATIENT" ? "Bed" : "Started"}>{e.type === "INPATIENT" ? a.bedCode ?? (e.status === "admitted" ? "—" : "Discharged") : when(e.startedAt)}</Detail>
            <Detail label={e.admittedAt ? "Admitted" : "Time in"}>
              {e.admittedAt ? when(e.admittedAt) : since(e.startedAt, e.endedAt ? new Date(e.endedAt).getTime() : undefined)}
              {e.admittedAt && e.status === "admitted" ? <span className="block text-xs text-muted">{since(e.admittedAt)} ago</span> : null}
            </Detail>
            <Detail label="Chief complaint">{e.chiefComplaint || "—"}</Detail>
            <Detail label="Diagnosis">{e.diagnosis || "—"}</Detail>
            <Detail label="Discount">{DISCOUNT_LABEL[e.discountType]}{e.discountIdNo ? ` · ${e.discountIdNo}` : ""}</Detail>
            <Detail label="Ended">{e.endedAt ? when(e.endedAt) : "Still here"}</Detail>
          </dl>
        </header>

        {money && <BalanceCard account={a} />}
      </div>

      <nav className="flex gap-1 overflow-x-auto rounded-2xl border border-line bg-white p-1" role="tablist" aria-label="Account sections">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${tab === t.key ? "bg-navy text-white shadow-soft" : "text-muted hover:bg-mist hover:text-navy"}`}
          >
            <Icon name={t.icon} size={16} />
            {t.label}
            {t.badge && t.badge !== "0" && (
              <span className={`min-w-5 rounded-full px-1.5 text-center text-[0.7rem] font-bold leading-5 ${tab === t.key ? "bg-gold text-ink" : t.badge === "!" ? "bg-gold text-ink" : "bg-mist text-navy"}`}>{t.badge}</span>
            )}
          </button>
        ))}
      </nav>

      <div role="tabpanel">
        {(tab === "chart" || tab === "orders" || tab === "discharge") && !chart && (chartData.error ? <ErrorNote message={chartData.error} /> : <SkeletonRows rows={3} />)}
        {tab === "chart" && chart && <ChartPanel account={a} chart={chart} perms={chartPerms} onChanged={reloadAll} />}
        {tab === "orders" && chart && <OrdersPanel account={a} chart={chart} perms={chartPerms} onChanged={reloadAll} />}
        {tab === "discharge" && chart && <DischargePanel account={a} chart={chart} perms={chartPerms} onChanged={reloadAll} />}
        {tab === "checks" && <ChecksPanel account={a} onChanged={reloadAll} />}
        {tab === "charges" && <ChargesPanel account={a} perms={perms} onChanged={reload} />}
        {tab === "statement" && <StatementPanel account={a} perms={perms} onChanged={reload} />}
        {tab === "hmo" && <HmoPanel account={a} perms={perms} onChanged={reload} />}
        {tab === "payments" && <PaymentsPanel account={a} perms={perms} onChanged={reload} />}
        {tab === "close" && <CloseOutPanel account={a} perms={perms} onChanged={reload} />}
        {tab === "activity" && <StayTimeline account={a} />}
      </div>
    </div>
  );
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[0.7rem] font-semibold uppercase tracking-wider text-muted">{label}</dt>
      <dd className="mt-0.5 break-words text-ink">{children}</dd>
    </div>
  );
}

function BalanceCard({ account }: { account: Account }) {
  const s = account.soa;
  const rows: [string, number][] = [
    ["Total charges", s.gross],
    ...(s.discount ? [["Senior/PWD discount", -s.discount] as [string, number]] : []),
    ...(s.vatRemoved ? [["VAT removed", -s.vatRemoved] as [string, number]] : []),
    ...(s.hmoCovered ? [["Covered by HMO / PhilHealth", -s.hmoCovered] as [string, number]] : []),
    ...(s.paid ? [["Paid", -s.paid] as [string, number]] : []),
  ];
  return (
    <aside className="relative overflow-hidden rounded-[1.25rem] bg-ink p-5 text-white shadow-lift md:p-6" aria-label="Balance">
      <div className="petal-pattern pointer-events-none absolute inset-0 opacity-30" />
      <div className="relative">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-sky">Balance</p>
        <p className={`mt-1 text-4xl font-extrabold tabular-nums ${s.balance > 0 ? "text-gold" : "text-[#7ee2bd]"}`}>{peso(s.balance)}</p>
        <div className="mt-2">
          {s.cleared ? <Pill tone="green" dot>Cleared to go home</Pill> : <Pill tone="amber" dot>Not yet cleared</Pill>}
        </div>
        <dl className="mt-4 space-y-1.5 border-t border-white/10 pt-4 text-sm">
          {rows.map(([label, v]) => (
            <div key={label} className="flex items-center justify-between gap-3">
              <dt className="text-white/65">{label}</dt>
              <dd className="tabular-nums">{peso(v)}</dd>
            </div>
          ))}
          {s.hmoPending > 0 && (
            <div className="flex items-center justify-between gap-3 text-gold">
              <dt>HMO pending</dt>
              <dd className="tabular-nums">{peso(s.hmoPending)}</dd>
            </div>
          )}
          {s.promissory > 0 && (
            <div className="flex items-center justify-between gap-3 text-sky">
              <dt>Promissory note</dt>
              <dd className="tabular-nums">{peso(s.promissory)}</dd>
            </div>
          )}
        </dl>
        <Link href={`/admin/print/soa/${account.encounter.id}`} target="_blank" className="btn btn-glass mt-5 w-full text-sm">
          <Icon name="printer" size={16} /> Print statement
        </Link>
      </div>
    </aside>
  );
}

function StayTimeline({ account }: { account: Account }) {
  const e = account.encounter;
  type Ev = { at: string; title: string; text?: string; icon: IconName };
  const first: Ev = { at: e.startedAt, title: e.triageLevel ? "Arrived at the ER" : "Visit opened", text: e.chiefComplaint, icon: e.triageLevel ? "siren" : "userPlus" };
  const events: Ev[] = [
    first,
    ...(e.admittedAt ? [{ at: e.admittedAt, title: "Admitted", text: e.diagnosis, icon: "door" as IconName }] : []),
    ...account.moves.map((m, i) => ({
      at: m.fromAt,
      title: i === 0 ? `Bed ${m.bedCode}` : `Moved to bed ${m.bedCode}`,
      text: `${m.reason}${m.toAt ? ` · until ${when(m.toAt)}` : " · current bed"}`,
      icon: (i === 0 ? "bed" : "transfer") as IconName,
    })),
    ...(e.endedAt ? [{ at: e.endedAt, title: e.status === "discharged" ? "Discharged" : "Visit ended", text: e.dischargeCondition, icon: "check" as IconName }] : []),
  ].sort((x, y) => x.at.localeCompare(y.at));

  return (
    <section className="card p-5 md:p-6">
      <h2 className="mb-4 flex items-center gap-2 text-base font-bold"><Icon name="transfer" size={18} className="text-blue" /> Stay timeline</h2>
      <ol className="relative space-y-4 border-l-2 border-glass pl-6">
        {events.map((ev, i) => (
          <li key={i} className="relative">
            <span className="absolute -left-[33px] flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-navy text-white">
              <Icon name={ev.icon} size={12} />
            </span>
            <p className="text-xs text-muted">{when(ev.at)}</p>
            <p className="font-semibold text-ink">{ev.title}</p>
            {ev.text && <p className="text-sm text-muted">{ev.text}</p>}
          </li>
        ))}
      </ol>
    </section>
  );
}
