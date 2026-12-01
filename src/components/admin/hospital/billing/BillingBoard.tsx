"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { api } from "@/lib/admin/client";
import { fullName, peso } from "@/lib/hospital/billing";
import type { LoaRow } from "@/lib/hospital/queries";
import type { EncounterSummary } from "@/lib/hospital/types";
import { useData } from "../../hooks";
import { Icon, type IconName } from "../../icons";
import { EmptyState, ErrorNote, Pill, SkeletonRows } from "../../ui";
import { Money, PatientName, StatusPill, TypePill, since, when } from "../shared";
import { Field, PesoInput, pesoInput } from "./common";

type Tab = "accounts" | "hmo" | "ready";
type Sort = "balance" | "name" | "recent";

export function BillingBoard() {
  const enc = useData<{ encounters: EncounterSummary[] }>("/api/admin/hospital/encounters?status=open,admitted", 20_000);
  const loas = useData<{ loas: LoaRow[] }>("/api/admin/hospital/loas?status=requested", 20_000);
  const [tab, setTab] = useState<Tab>("accounts");
  const [sort, setSort] = useState<Sort>("balance");
  const [q, setQ] = useState("");

  const all = useMemo(() => enc.data?.encounters ?? [], [enc.data]);
  const withBalance = all.filter((e) => e.balance > 0);
  const ready = all.filter((e) => e.status === "admitted" && e.cleared);
  const pending = loas.data?.loas ?? [];

  const accounts = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = all
      .filter((e) => e.balance > 0)
      .filter((e) => !term || `${fullName(e.patient)} ${e.patient.hospitalNo} ${e.encNo}`.toLowerCase().includes(term));
    return [...list].sort((a, b) =>
      sort === "balance" ? b.balance - a.balance : sort === "name" ? fullName(a.patient).localeCompare(fullName(b.patient)) : b.startedAt.localeCompare(a.startedAt),
    );
  }, [all, q, sort]);

  const stats: { label: string; value: string; icon: IconName; tone: string }[] = [
    { label: "Open accounts with a balance", value: String(withBalance.length), icon: "receipt", tone: "bg-mist text-blue" },
    { label: "Total still owed", value: peso(withBalance.reduce((t, e) => t + e.balance, 0)), icon: "wallet", tone: "bg-er-soft text-er" },
    { label: "HMO approvals waiting", value: `${pending.length} · ${peso(pending.reduce((t, l) => t + l.requestedAmount, 0))}`, icon: "shield", tone: "bg-[#fff5d6] text-[#7a5600]" },
    { label: "Admitted, cleared to go", value: String(ready.length), icon: "door", tone: "bg-[#e3f6ef] text-ok" },
  ];

  const tabs: { key: Tab; label: string; count: number }[] = [
    { key: "accounts", label: "Open accounts", count: withBalance.length },
    { key: "hmo", label: "HMO approvals", count: pending.length },
    { key: "ready", label: "Ready for discharge", count: ready.length },
  ];

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="card flex items-center gap-3 p-4">
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${s.tone}`}><Icon name={s.icon} size={19} /></span>
            <div className="min-w-0">
              <p className="truncate text-lg font-bold tabular-nums text-ink">{enc.loading && !enc.data ? "…" : s.value}</p>
              <p className="text-xs text-muted">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      <nav className="flex gap-1 overflow-x-auto rounded-2xl border border-line bg-white p-1" role="tablist" aria-label="Billing worklists">
        {tabs.map((t) => (
          <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)} className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${tab === t.key ? "bg-navy text-white" : "text-muted hover:bg-mist hover:text-navy"}`}>
            {t.label}
            <span className={`min-w-5 rounded-full px-1.5 text-center text-[0.7rem] font-bold leading-5 ${tab === t.key ? "bg-gold text-ink" : "bg-mist text-navy"}`}>{t.count}</span>
          </button>
        ))}
      </nav>

      {(enc.error || loas.error) && <ErrorNote message={enc.error || loas.error} />}

      {tab === "accounts" && (
        <section className="card overflow-hidden">
          <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
            <label className="relative min-w-56 flex-1">
              <span className="sr-only">Search accounts</span>
              <Icon name="search" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input className="field pl-9" placeholder="Patient, hospital no. or visit no." value={q} onChange={(e) => setQ(e.target.value)} />
            </label>
            <label className="flex items-center gap-2 text-sm text-muted">
              Sort
              <select className="field w-auto" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
                <option value="balance">Highest balance</option>
                <option value="recent">Most recent</option>
                <option value="name">Patient name</option>
              </select>
            </label>
          </div>
          {enc.loading && !enc.data ? (
            <div className="p-4"><SkeletonRows /></div>
          ) : accounts.length === 0 ? (
            <div className="p-4"><EmptyState icon="check" title="No open balances" text={q ? "No account matches that search." : "Every open visit is paid or covered."} /></div>
          ) : (
            <ul className="divide-y divide-line">
              {accounts.map((e) => (
                <li key={e.id}>
                  <Link href={`/admin/encounters/${e.id}`} className="flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3.5 transition hover:bg-cloud">
                    <span className="min-w-0 flex-1 basis-64"><PatientName p={e.patient} link={false} size="sm" /></span>
                    <span className="flex basis-48 flex-wrap items-center gap-1.5 text-xs text-muted">
                      <TypePill type={e.type} /> <StatusPill status={e.status} />
                      <span className="w-full font-mono">{e.encNo}{e.bedCode ? ` · bed ${e.bedCode}` : ""}</span>
                    </span>
                    <span className="hidden basis-40 text-xs text-muted md:block">{e.doctorName || "—"}<span className="block">{since(e.admittedAt ?? e.startedAt)} ago</span></span>
                    {e.pendingLoas > 0 && <Pill tone="amber">HMO pending</Pill>}
                    <span className="ml-auto text-right">
                      <span className="block text-xs text-muted">of {peso(e.gross)}</span>
                      <Money value={e.balance} strong tone="auto" />
                    </span>
                    <Icon name="chevron" size={16} className="text-muted" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {tab === "hmo" && (
        <section className="space-y-3">
          {loas.loading && !loas.data ? <SkeletonRows /> : pending.length === 0 ? (
            <EmptyState icon="shield" title="No HMO requests waiting" text="Requests appear here after billing sends them from a visit account." />
          ) : (
            pending.map((l) => <LoaQuickDecide key={l.id} loa={l} onDone={() => { void loas.reload(); void enc.reload(); }} />)
          )}
        </section>
      )}

      {tab === "ready" && (
        <section className="card overflow-hidden">
          {ready.length === 0 ? (
            <div className="p-4"><EmptyState icon="door" title="No one is ready yet" text="Admitted patients whose bills are paid, covered by HMO, or covered by a promissory note appear here." /></div>
          ) : (
            <ul className="divide-y divide-line">
              {ready.map((e) => (
                <li key={e.id}>
                  <Link href={`/admin/encounters/${e.id}`} className="flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3.5 transition hover:bg-cloud">
                    <span className="min-w-0 flex-1 basis-64"><PatientName p={e.patient} link={false} size="sm" /></span>
                    <span className="text-sm text-muted">Bed <b className="text-ink">{e.bedCode ?? "—"}</b> · {e.doctorName}</span>
                    <Pill tone="green" dot>Nothing owed</Pill>
                    <Icon name="chevron" size={16} className="text-muted" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}

function LoaQuickDecide({ loa, onDone }: { loa: LoaRow; onDone: () => void }) {
  const [mode, setMode] = useState<"none" | "approve" | "deny">("none");
  const [amount, setAmount] = useState(pesoInput(loa.requestedAmount));
  const [loaNo, setLoaNo] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function decide(status: "approved" | "denied") {
    setBusy(true);
    setError("");
    try {
      await api(`/api/admin/hospital/encounters/${loa.encounterId}`, { method: "POST", body: { action: "loaDecide", loaId: loa.id, status, approvedAmount: amount, loaNo, notes } });
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="card p-4">
      <div className="flex flex-wrap items-start gap-4">
        <div className="min-w-0 flex-1">
          <p className="font-bold text-ink">{loa.patientName}</p>
          <p className="text-xs text-muted">
            <span className="font-mono">{loa.hospitalNo}</span> · <Link href={`/admin/encounters/${loa.encounterId}`} className="font-mono text-blue hover:underline">{loa.encNo}</Link> · {loa.encounterStatus}
          </p>
          <p className="mt-1 text-sm"><b>{loa.provider}</b> · member {loa.memberNo || "—"} · sent {when(loa.requestedAt)} ({since(loa.requestedAt)} ago)</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-muted">Requested</p>
          <p className="text-lg font-bold tabular-nums">{peso(loa.requestedAmount)}</p>
        </div>
      </div>
      {mode === "none" && (
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary min-h-0 px-3 py-1.5 text-xs" onClick={() => setMode("approve")}>Record approval</button>
          <button type="button" className="btn btn-ghost min-h-0 px-3 py-1.5 text-xs" onClick={() => setMode("deny")}>Record denial</button>
        </div>
      )}
      {mode === "approve" && (
        <form className="mt-3 grid gap-3 rounded-xl bg-cloud p-3 sm:grid-cols-[1fr_1fr_auto]" onSubmit={(e) => { e.preventDefault(); void decide("approved"); }}>
          <Field label="Approved amount" htmlFor={`qa-${loa.id}`}><PesoInput id={`qa-${loa.id}`} value={amount} onChange={setAmount} /></Field>
          <Field label="LOA number" htmlFor={`qn-${loa.id}`}><input id={`qn-${loa.id}`} className="field" value={loaNo} onChange={(e) => setLoaNo(e.target.value)} /></Field>
          <div className="flex items-end gap-2">
            <button type="submit" className="btn btn-primary" disabled={busy || !loaNo.trim()}>{busy ? "Saving…" : "Approve"}</button>
            <button type="button" className="btn btn-ghost" onClick={() => setMode("none")}>Back</button>
          </div>
        </form>
      )}
      {mode === "deny" && (
        <form className="mt-3 grid gap-3 rounded-xl bg-cloud p-3 sm:grid-cols-[1fr_auto]" onSubmit={(e) => { e.preventDefault(); void decide("denied"); }}>
          <Field label="Reason the HMO gave" htmlFor={`qd-${loa.id}`}><input id={`qd-${loa.id}`} className="field" value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
          <div className="flex items-end gap-2">
            <button type="submit" className="btn btn-er" disabled={busy}>{busy ? "Saving…" : "Deny"}</button>
            <button type="button" className="btn btn-ghost" onClick={() => setMode("none")}>Back</button>
          </div>
        </form>
      )}
      {error && <div className="mt-3"><ErrorNote message={error} /></div>}
    </article>
  );
}
