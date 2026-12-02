"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { api } from "@/lib/admin/client";
import { METHOD_LABEL, fullName, peso } from "@/lib/hospital/billing";
import type { CashRow } from "@/lib/hospital/queries";
import type { EncounterSummary, Payment, PaymentMethod } from "@/lib/hospital/types";
import { useData } from "../../hooks";
import { Icon } from "../../icons";
import { TablePager, usePaged } from "../../Pagination";
import { EmptyState, ErrorNote, Pill, SkeletonRows } from "../../ui";
import { Money, PatientName, StatusPill, TypePill } from "../shared";
import { ConfirmWithReason, Field, MethodSelect, PesoInput, SuccessNote, pesoInput } from "./common";

type Report = { date: string; payments: CashRow[]; byMethod: Record<PaymentMethod, number>; byCashier: Record<string, number>; total: number; voidedCount: number };

export function CashierDesk({ today }: { today: string }) {
  const [date, setDate] = useState(today);
  const accounts = useData<{ encounters: EncounterSummary[] }>("/api/admin/hospital/encounters?status=open,admitted,discharged,closed&balance=1", 30_000);
  const report = useData<{ report: Report }>(`/api/admin/hospital/cash?date=${date}`, date === today ? 30_000 : 0);
  const refresh = () => {
    void accounts.reload();
    void report.reload();
  };

  return (
    <div className="grid gap-5 *:min-w-0 xl:grid-cols-[1fr_1.15fr]">
      <FindAccount accounts={accounts.data?.encounters ?? []} loading={accounts.loading && !accounts.data} error={accounts.error} onPaid={refresh} />
      <DailyReport date={date} today={today} setDate={setDate} data={report.data?.report ?? null} loading={report.loading && !report.data} error={report.error} onChanged={refresh} />
    </div>
  );
}

function FindAccount({ accounts, loading, error, onPaid }: { accounts: EncounterSummary[]; loading: boolean; error: string; onPaid: () => void }) {
  const [q, setQ] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const matches = useMemo(() => {
    const term = q.trim().toLowerCase();
    return accounts
      .filter((e) => !term || `${fullName(e.patient)} ${e.patient.firstName} ${e.patient.lastName} ${e.patient.hospitalNo} ${e.encNo}`.toLowerCase().includes(term))
      .sort((a, b) => b.balance - a.balance)
      .slice(0, 25);
  }, [accounts, q]);
  const selected = accounts.find((e) => e.id === selectedId) ?? null;

  return (
    <section className="card flex flex-col p-5 md:p-6" aria-label="Receive a payment">
      <h2 className="mb-4 flex items-center gap-2 text-base font-bold"><Icon name="wallet" size={18} className="text-blue" /> Receive a payment</h2>
      <label className="relative">
        <span className="sr-only">Find an account</span>
        <Icon name="search" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input className="field pl-9" placeholder="Patient name, hospital no. or visit no." value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
      </label>
      {error && <div className="mt-3"><ErrorNote message={error} /></div>}
      <ul className="mt-3 max-h-[26rem] space-y-1 overflow-y-auto pr-1" aria-label="Accounts with a balance">
        {loading && <li><SkeletonRows rows={3} /></li>}
        {!loading && matches.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted">{q ? "No account with a balance matches." : "No balances to collect."}</li>}
        {matches.map((e) => (
          <li key={e.id}>
            <button
              type="button"
              onClick={() => setSelectedId(e.id === selectedId ? null : e.id)}
              aria-expanded={e.id === selectedId}
              className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition ${e.id === selectedId ? "border-navy bg-mist" : "border-transparent hover:border-line hover:bg-cloud"}`}
            >
              <span className="min-w-0 flex-1"><PatientName p={e.patient} link={false} size="sm" /></span>
              <span className="hidden flex-col items-end gap-1 sm:flex">
                <span className="flex gap-1"><TypePill type={e.type} /><StatusPill status={e.status} /></span>
                <span className="font-mono text-[0.7rem] text-muted">{e.encNo}</span>
              </span>
              <Money value={e.balance} strong tone="auto" />
            </button>
            {e.id === selectedId && selected && <QuickPay account={selected} onPaid={onPaid} />}
          </li>
        ))}
      </ul>
    </section>
  );
}

function QuickPay({ account, onPaid }: { account: EncounterSummary; onPaid: () => void }) {
  const [amount, setAmount] = useState(pesoInput(account.balance));
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [reference, setReference] = useState("");
  const [payer, setPayer] = useState(`${account.patient.firstName} ${account.patient.lastName}`);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [paid, setPaid] = useState<Payment | null>(null);

  async function submit() {
    setBusy(true);
    setError("");
    try {
      const r = await api<{ payment: Payment }>(`/api/admin/hospital/encounters/${account.id}`, { method: "POST", body: { action: "payment", amount, method, reference, payer } });
      setPaid(r.payment);
      onPaid();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  }

  if (paid) {
    return (
      <div className="mx-1 mb-2 mt-1 space-y-2 rounded-xl bg-cloud p-3">
        <SuccessNote>Received {peso(paid.amount)} · receipt <span className="font-mono">{paid.receiptNo}</span>.</SuccessNote>
        <div className="flex flex-wrap gap-2">
          <Link href={`/admin/print/receipt/${paid.id}`} target="_blank" className="btn btn-primary min-h-0 px-3 py-2 text-sm"><Icon name="printer" size={15} /> Print receipt</Link>
          <Link href={`/admin/encounters/${account.id}`} className="btn btn-ghost min-h-0 px-3 py-2 text-sm">Open account</Link>
        </div>
      </div>
    );
  }

  return (
    <form className="mx-1 mb-2 mt-1 grid gap-3 rounded-xl bg-cloud p-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
      <Field label="Amount received" htmlFor={`cp-a-${account.id}`}><PesoInput id={`cp-a-${account.id}`} value={amount} onChange={setAmount} /></Field>
      <Field label="Paid by" htmlFor={`cp-m-${account.id}`}><MethodSelect id={`cp-m-${account.id}`} value={method} onChange={setMethod} /></Field>
      <Field label={method === "cash" ? "Reference (optional)" : "Reference or approval no."} htmlFor={`cp-r-${account.id}`}>
        <input id={`cp-r-${account.id}`} className="field" value={reference} onChange={(e) => setReference(e.target.value)} />
      </Field>
      <Field label="Received from" htmlFor={`cp-p-${account.id}`}><input id={`cp-p-${account.id}`} className="field" value={payer} onChange={(e) => setPayer(e.target.value)} /></Field>
      {account.type === "ER" && account.status === "open" && (
        <p className="text-xs text-er sm:col-span-2">No deposit is required before emergency treatment (RA 10932). Collect only once the patient is ready to go home.</p>
      )}
      {error && <div className="sm:col-span-2"><ErrorNote message={error} /></div>}
      <div className="flex flex-wrap gap-2 sm:col-span-2">
        <button type="submit" className="btn btn-gold" disabled={busy || !amount.trim() || (method !== "cash" && !reference.trim())}>{busy ? "Saving…" : "Record payment"}</button>
        <Link href={`/admin/encounters/${account.id}`} className="btn btn-ghost">Full account</Link>
      </div>
    </form>
  );
}

function DailyReport({ date, today, setDate, data, loading, error, onChanged }: { date: string; today: string; setDate: (d: string) => void; data: Report | null; loading: boolean; error: string; onChanged: () => void }) {
  const methods = Object.keys(METHOD_LABEL) as PaymentMethod[];
  const paged = usePaged(data?.payments ?? [], 10, date);
  return (
    <section className="card p-5 md:p-6" aria-label="Daily cash report">
      <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold"><Icon name="chart" size={18} className="text-blue" /> Daily cash report</h2>
          <p className="text-xs text-muted">{date === today ? "Today, updating every 30 seconds" : "Past day"}</p>
        </div>
        <div className="flex items-end gap-2">
          <label className="text-xs font-semibold text-navy">
            Date
            <input type="date" max={today} className="field mt-1 w-auto" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
          </label>
          {date !== today && <button type="button" className="btn btn-ghost min-h-0 px-3 py-2.5 text-xs" onClick={() => setDate(today)}>Today</button>}
          <button type="button" className="btn btn-ghost min-h-0 px-3 py-2.5 text-xs print:hidden" onClick={() => window.print()}><Icon name="printer" size={14} /> Print</button>
        </div>
      </header>
      {error && <ErrorNote message={error} />}
      {loading || !data ? (
        <SkeletonRows rows={4} />
      ) : (
        <>
          <div className="rounded-2xl bg-ink p-4 text-white">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-sky">Collected</p>
            <p className="text-3xl font-extrabold tabular-nums text-gold">{peso(data.total)}</p>
            <p className="text-xs text-white/60">{data.payments.filter((p) => !p.voided).length} receipts{data.voidedCount ? ` · ${data.voidedCount} cancelled` : ""}</p>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {methods.map((m) => (
              <div key={m} className="rounded-xl border border-line px-3 py-2">
                <p className="text-[0.7rem] font-semibold uppercase tracking-wider text-muted">{METHOD_LABEL[m]}</p>
                <p className="font-bold tabular-nums">{peso(data.byMethod[m])}</p>
              </div>
            ))}
          </div>
          {Object.keys(data.byCashier).length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              <span className="font-semibold text-muted">By cashier:</span>
              {Object.entries(data.byCashier).map(([name, amount]) => <Pill key={name} tone="navy">{name} · {peso(amount)}</Pill>)}
            </div>
          )}

          {data.payments.length === 0 ? (
            <div className="mt-4"><EmptyState icon="receipt" title="No receipts on this day" /></div>
          ) : (
            <div className="relative mt-4 overflow-x-auto">
              <table className="w-full min-w-[36rem] text-sm">
                <thead className="border-b border-line text-left text-xs uppercase tracking-wider text-muted">
                  <tr>
                    <th className="py-2 pr-3 font-semibold">Receipt</th>
                    <th className="py-2 pr-3 font-semibold">Patient</th>
                    <th className="py-2 pr-3 font-semibold">Method</th>
                    <th className="py-2 pr-3 text-right font-semibold">Amount</th>
                    <th className="py-2 font-semibold"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {paged.items.map((p) => <CashLine key={p.id} p={p} onChanged={onChanged} />)}
                </tbody>
              </table>
              <div className="-mx-4">
                <TablePager paged={paged} label="Receipt pages" noun="receipts" />
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function CashLine({ p, onChanged }: { p: CashRow; onChanged: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const time = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", hour: "numeric", minute: "2-digit" }).format(new Date(p.receivedAt));
  async function cancel(reason: string) {
    setBusy(true);
    setError("");
    try {
      await api(`/api/admin/hospital/encounters/${p.encounterId}`, { method: "POST", body: { action: "voidPayment", paymentId: p.id, reason } });
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not cancel.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <tr className={p.voided ? "opacity-60" : ""}>
      <td className="py-2.5 pr-3 align-top">
        <span className={`font-mono text-xs font-semibold ${p.voided ? "line-through" : ""}`}>{p.receiptNo}</span>
        <span className="block text-xs text-muted">{time} · {p.receivedBy}</span>
        {p.voided && <span className="block text-xs text-er">Cancelled: {p.voidReason}</span>}
      </td>
      <td className="py-2.5 pr-3 align-top">
        <Link href={`/admin/encounters/${p.encounterId}`} className="font-semibold hover:text-blue">{p.patientName}</Link>
        <span className="block font-mono text-xs text-muted">{p.encNo}</span>
      </td>
      <td className="py-2.5 pr-3 align-top text-xs">{METHOD_LABEL[p.method]}{p.reference ? <span className="block text-muted">{p.reference}</span> : null}</td>
      <td className={`py-2.5 pr-3 text-right align-top font-semibold tabular-nums ${p.voided ? "line-through" : ""}`}>{peso(p.amount)}</td>
      <td className="py-2.5 align-top">
        <div className="flex flex-col items-end gap-1">
          <Link href={`/admin/print/receipt/${p.id}`} target="_blank" className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-navy hover:bg-mist"><Icon name="printer" size={13} /> Print</Link>
          {!p.voided && <ConfirmWithReason label="Cancel" confirmLabel="Cancel receipt" prompt="Reason for cancelling" busy={busy} onConfirm={cancel} />}
          {error && <span className="text-xs text-er">{error}</span>}
        </div>
      </td>
    </tr>
  );
}
