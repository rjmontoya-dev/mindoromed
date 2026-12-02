"use client";

// Clinical tabs on the visit page: Chart (vital signs, notes, medicines given), Orders and labs,
// and Discharge (discharge order and the discharge packet agent).

import { useState, type FormEvent, type ReactNode } from "react";
import { api } from "@/lib/admin/client";
import {
  NOTE_KIND_LABEL, ORDER_STATUS_LABEL,
  type Chart, type DischargePacket, type HomeMed, type LabResult, type Order,
} from "@/lib/hospital/clinical-types";
import type { Encounter } from "@/lib/hospital/types";
import { useData } from "../../hooks";
import { Icon } from "../../icons";
import { TablePager, usePaged } from "../../Pagination";
import { EmptyState, EngineTag, ErrorNote, Pill, type Tone } from "../../ui";
import { Field, Section, SuccessNote } from "../billing/common";
import { when, type Account, type PriceList } from "../shared";

export type ChartPerms = { chart: boolean; orders: boolean; meds: boolean };

/** POST one chart action; errors shown by the caller. */
function useChartAction(encounterId: string, onDone: () => void) {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  async function send<T>(action: string, body: Record<string, unknown> = {}): Promise<T | null> {
    setBusy(action);
    setError("");
    try {
      const r = await api<T>(`/api/admin/hospital/clinical/${encounterId}`, { method: "POST", body: { action, ...body } });
      onDone();
      return r;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save.");
      return null;
    } finally {
      setBusy("");
    }
  }
  return { send, busy, error };
}

const isOpen = (e: Encounter) => e.status === "open" || e.status === "admitted";

/* ================================================================== */
/* Chart: vital signs, notes, medicines given                           */
/* ================================================================== */

export function ChartPanel({ account, chart, perms, onChanged }: { account: Account; chart: Chart; perms: ChartPerms; onChanged: () => void }) {
  const open = isOpen(account.encounter) && perms.chart;
  return (
    <div className="grid gap-5 *:min-w-0 xl:grid-cols-2">
      <VitalsSection account={account} chart={chart} canWrite={open} onChanged={onChanged} />
      <NotesSection account={account} chart={chart} canWrite={open} doctor={perms.orders} onChanged={onChanged} />
      <MedsSection account={account} chart={chart} canWrite={open && perms.meds} onChanged={onChanged} />
    </div>
  );
}

function VitalsSection({ account, chart, canWrite, onChanged }: { account: Account; chart: Chart; canWrite: boolean; onChanged: () => void }) {
  const paged = usePaged(chart.vitals, 8);
  const empty = { bpSys: "", bpDia: "", hr: "", rr: "", temp: "", spo2: "", pain: "", note: "" };
  const [f, setF] = useState(empty);
  const { send, busy, error } = useChartAction(account.encounter.id, onChanged);
  const set = (k: keyof typeof empty) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (await send("vitals", f)) setF(empty);
  }
  const box = (k: keyof typeof empty, label: string, unit: string, step = "1") => (
    <div>
      <label className="label" htmlFor={`v-${k}`}>{label} <span className="font-normal text-muted">{unit}</span></label>
      <input id={`v-${k}`} type="number" inputMode="decimal" step={step} className="field tabular-nums" value={f[k]} onChange={set(k)} />
    </div>
  );
  return (
    <Section title="Vital signs" icon="activity" className="xl:col-span-2">
      {canWrite && (
        <form onSubmit={submit} className="mb-5 space-y-3">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {box("bpSys", "BP systolic", "mmHg")}
            {box("bpDia", "BP diastolic", "mmHg")}
            {box("hr", "Heart rate", "/min")}
            {box("rr", "Breathing", "/min")}
            {box("temp", "Temp", "°C", "0.1")}
            {box("spo2", "SpO₂", "%")}
            {box("pain", "Pain", "0–10")}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="sr-only" htmlFor="v-note">Note</label>
            <input id="v-note" className="field flex-1" placeholder="Note (optional), e.g. on 2 L oxygen" value={f.note} onChange={set("note")} />
            <button type="submit" className="btn btn-primary" disabled={busy !== ""}>{busy ? "Saving…" : "Record vital signs"}</button>
          </div>
          {error && <ErrorNote message={error} />}
        </form>
      )}
      {chart.vitals.length === 0 ? (
        <EmptyState icon="activity" title="No vital signs yet" text={canWrite ? "Record the first set above." : undefined} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead className="border-b border-line text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="py-2 pr-3 font-semibold">Time</th><th className="py-2 pr-3 font-semibold">BP</th><th className="py-2 pr-3 font-semibold">HR</th>
                <th className="py-2 pr-3 font-semibold">RR</th><th className="py-2 pr-3 font-semibold">Temp</th><th className="py-2 pr-3 font-semibold">SpO₂</th>
                <th className="py-2 pr-3 font-semibold">Pain</th><th className="py-2 font-semibold">By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line tabular-nums">
              {paged.items.map((v) => (
                <tr key={v.id}>
                  <td className="whitespace-nowrap py-2 pr-3 text-muted">{when(v.takenAt)}</td>
                  <td className={`py-2 pr-3 ${v.bpSys && (v.bpSys >= 140 || v.bpSys < 90) ? "font-bold text-er" : ""}`}>{v.bpSys ? `${v.bpSys}/${v.bpDia}` : "—"}</td>
                  <td className={`py-2 pr-3 ${v.hr && (v.hr > 100 || v.hr < 60) ? "font-bold text-er" : ""}`}>{v.hr ?? "—"}</td>
                  <td className={`py-2 pr-3 ${v.rr && (v.rr > 20 || v.rr < 12) ? "font-bold text-er" : ""}`}>{v.rr ?? "—"}</td>
                  <td className={`py-2 pr-3 ${v.temp && v.temp >= 37.8 ? "font-bold text-er" : ""}`}>{v.temp ? `${v.temp}°` : "—"}</td>
                  <td className={`py-2 pr-3 ${v.spo2 && v.spo2 < 95 ? "font-bold text-er" : ""}`}>{v.spo2 ? `${v.spo2}%` : "—"}</td>
                  <td className="py-2 pr-3">{v.pain ?? "—"}</td>
                  <td className="py-2 text-xs text-muted">{v.takenBy}{v.note ? <span className="block text-ink">{v.note}</span> : null}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="-mx-4">
            <TablePager paged={paged} label="Vital signs pages" noun="readings" />
          </div>
          <p className="mt-2 text-xs text-muted">Values outside common adult ranges are shown in bold red as a prompt to look, not as a diagnosis.</p>
        </div>
      )}
    </Section>
  );
}

function NotesSection({ account, chart, canWrite, doctor, onChanged }: { account: Account; chart: Chart; canWrite: boolean; doctor: boolean; onChanged: () => void }) {
  const [text, setText] = useState("");
  const [kind, setKind] = useState<"assessment" | "progress">("assessment");
  const { send, busy, error } = useChartAction(account.encounter.id, onChanged);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (await send("note", { text, kind })) setText("");
  }
  return (
    <Section title={doctor ? "Assessment and notes" : "Nursing notes"} icon="pen">
      {canWrite && (
        <form onSubmit={submit} className="mb-4 space-y-2">
          {doctor && (
            <div className="flex gap-2" role="radiogroup" aria-label="Note type">
              {(["assessment", "progress"] as const).map((k) => (
                <button key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => setKind(k)} className={`rounded-full px-3 py-1 text-xs font-semibold ${kind === k ? "bg-navy text-white" : "bg-mist text-navy"}`}>
                  {NOTE_KIND_LABEL[k]}
                </button>
              ))}
            </div>
          )}
          <label className="sr-only" htmlFor="note-text">Note</label>
          <textarea id="note-text" rows={3} className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder={doctor ? "History, exam findings, impression and plan" : "What you saw and did, e.g. patient resting, IV line patent, tolerated soft diet"} />
          <button type="submit" className="btn btn-primary text-sm" disabled={busy !== "" || text.trim().length < 3}>{busy ? "Saving…" : "Add note"}</button>
          {error && <ErrorNote message={error} />}
        </form>
      )}
      {chart.notes.length === 0 ? (
        <p className="text-sm text-muted">No notes yet.</p>
      ) : (
        <ol className="space-y-3">
          {chart.notes.map((n) => (
            <li key={n.id} className="rounded-xl border border-line p-3">
              <p className="flex flex-wrap items-center gap-2 text-xs text-muted">
                <Pill tone={n.kind === "nursing" ? "green" : "blue"}>{NOTE_KIND_LABEL[n.kind]}</Pill> {when(n.writtenAt)} · {n.writtenBy}
              </p>
              <p className="mt-1.5 whitespace-pre-line text-sm text-ink">{n.text}</p>
            </li>
          ))}
        </ol>
      )}
    </Section>
  );
}

function MedsSection({ account, chart, canWrite, onChanged }: { account: Account; chart: Chart; canWrite: boolean; onChanged: () => void }) {
  const prices = useData<PriceList>("/api/admin/hospital/price-list");
  const meds = (prices.data?.items ?? []).filter((i) => i.category === "pharmacy" && i.active);
  const [f, setF] = useState({ itemId: "", qty: "1", dose: "", route: "" });
  const [done, setDone] = useState("");
  const { send, busy, error } = useChartAction(account.encounter.id, onChanged);
  async function submit(e: FormEvent) {
    e.preventDefault();
    const r = await send<{ med: { drug: string } }>("med", f);
    if (r) {
      setDone(`${r.med.drug} recorded and charged.`);
      setF({ itemId: "", qty: "1", dose: "", route: "" });
    }
  }
  return (
    <Section title="Medicines given" icon="pill">
      {canWrite && (
        <form onSubmit={submit} className="mb-4 space-y-3">
          <Field label="Medicine (from the price list)" htmlFor="m-item">
            <select id="m-item" className="field" value={f.itemId} onChange={(e) => setF({ ...f, itemId: e.target.value })} required>
              <option value="">Choose…</option>
              {meds.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </Field>
          <div className="grid grid-cols-3 gap-2">
            <Field label="Qty" htmlFor="m-qty"><input id="m-qty" type="number" min={1} max={99} className="field" value={f.qty} onChange={(e) => setF({ ...f, qty: e.target.value })} /></Field>
            <Field label="Dose" htmlFor="m-dose"><input id="m-dose" className="field" placeholder="1 g" value={f.dose} onChange={(e) => setF({ ...f, dose: e.target.value })} /></Field>
            <Field label="Route" htmlFor="m-route">
              <select id="m-route" className="field" value={f.route} onChange={(e) => setF({ ...f, route: e.target.value })}>
                <option value="">—</option><option>IV</option><option>PO</option><option>IM</option><option>SC</option><option>Neb</option>
              </select>
            </Field>
          </div>
          <button type="submit" className="btn btn-primary text-sm" disabled={busy !== "" || !f.itemId}>{busy ? "Saving…" : "Record and charge"}</button>
          {error && <ErrorNote message={error} />}
          {done && <SuccessNote>{done}</SuccessNote>}
        </form>
      )}
      {chart.meds.length === 0 ? (
        <p className="text-sm text-muted">No medicines recorded on the chart yet.</p>
      ) : (
        <ul className="divide-y divide-line text-sm">
          {chart.meds.map((m) => (
            <li key={m.id} className="flex flex-wrap items-baseline justify-between gap-2 py-2">
              <span className="font-medium text-ink">{m.qty} × {m.drug}{m.dose ? ` · ${m.dose}` : ""}{m.route ? ` ${m.route}` : ""}</span>
              <span className="text-xs text-muted">{when(m.givenAt)} · {m.givenBy}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs text-muted">Each medicine recorded here is charged once from the price list, so the bill matches the chart.</p>
    </Section>
  );
}

/* ================================================================== */
/* Orders and lab results                                               */
/* ================================================================== */

const STATUS_TONE: Record<Order["status"], Tone> = { ordered: "amber", received: "blue", released: "green", done: "green", cancelled: "neutral" };

export function OrdersPanel({ account, chart, perms, onChanged }: { account: Account; chart: Chart; perms: ChartPerms; onChanged: () => void }) {
  const e = account.encounter;
  const canOrder = perms.orders && isOpen(e);
  const labs = chart.orders.filter((o) => o.kind === "lab");
  const others = chart.orders.filter((o) => o.kind !== "lab");
  return (
    <div className="grid gap-5 *:min-w-0 xl:grid-cols-[1fr_24rem]">
      <Section title="Laboratory" icon="flask">
        {labs.length === 0 ? <p className="text-sm text-muted">No tests ordered on this visit.</p> : (
          <ul className="space-y-3">{labs.map((o) => <LabOrderCard key={o.id} order={o} canCancel={canOrder} encounterId={e.id} onChanged={onChanged} />)}</ul>
        )}
      </Section>
      <div className="space-y-5">
        {canOrder && <OrderLabForm encounterId={e.id} onChanged={onChanged} />}
        {canOrder && e.status === "open" && e.type !== "INPATIENT" && !others.some((o) => o.kind === "admit" && o.status === "ordered") && (
          <AdmitOrderForm account={account} onChanged={onChanged} />
        )}
        <Section title="Admit and discharge orders" icon="door">
          {others.length === 0 ? <p className="text-sm text-muted">None.</p> : (
            <ul className="space-y-2 text-sm">
              {others.map((o) => (
                <li key={o.id} className="rounded-xl border border-line p-3">
                  <p className="flex flex-wrap items-center gap-2">
                    <b className="text-ink">{o.kind === "admit" ? "Admit" : "Discharge"}</b>
                    <Pill tone={STATUS_TONE[o.status]}>{o.status === "ordered" ? "Waiting for admitting" : ORDER_STATUS_LABEL[o.status]}</Pill>
                    <span className="font-mono text-xs text-muted">{o.orderNo}</span>
                  </p>
                  <p className="mt-1 text-muted">
                    {o.kind === "admit" ? `${o.details.diagnosis} · under ${o.details.attending}${o.details.roomType ? ` · ${o.details.roomType}` : ""}` : `${o.details.condition}${o.details.notes ? ` · ${o.details.notes}` : ""}`}
                  </p>
                  <p className="text-xs text-muted">{when(o.orderedAt)} · {o.orderedBy}</p>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
    </div>
  );
}

function LabOrderCard({ order: o, canCancel, encounterId, onChanged }: { order: Order; canCancel: boolean; encounterId: string; onChanged: () => void }) {
  const { send, busy, error } = useChartAction(encounterId, onChanged);
  const [reason, setReason] = useState("");
  const [cancelling, setCancelling] = useState(false);
  return (
    <li className="rounded-xl border border-line p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex flex-wrap items-center gap-2">
          <b className="text-ink">{o.details.test ?? o.testCode}</b>
          {o.priority === "stat" && <Pill tone="red">STAT</Pill>}
          <Pill tone={STATUS_TONE[o.status]} dot>{ORDER_STATUS_LABEL[o.status]}</Pill>
        </p>
        <span className="font-mono text-xs text-muted">{o.orderNo}</span>
      </div>
      <p className="mt-1 text-xs text-muted">Ordered {when(o.orderedAt)} by {o.orderedBy}{o.releasedAt ? ` · released ${when(o.releasedAt)} by ${o.releasedBy}` : o.receivedAt ? ` · specimen received ${when(o.receivedAt)}` : ""}</p>
      {o.status === "released" && o.result && <ResultView result={o.result} remarks={o.remarks} />}
      {o.status === "cancelled" && <p className="mt-1 text-xs text-muted">Cancelled: {o.cancelReason}</p>}
      {canCancel && (o.status === "ordered" || o.status === "received") && (
        cancelling ? (
          <form className="mt-2 flex flex-wrap gap-2" onSubmit={async (e) => { e.preventDefault(); if (await send("cancelOrder", { orderId: o.id, reason })) setCancelling(false); }}>
            <label className="sr-only" htmlFor={`cr-${o.id}`}>Reason</label>
            <input id={`cr-${o.id}`} className="field min-h-0 flex-1 py-1.5 text-sm" placeholder="Reason for cancelling" value={reason} onChange={(e) => setReason(e.target.value)} />
            <button className="btn btn-er min-h-0 px-3 py-1.5 text-xs" disabled={!reason.trim() || busy !== ""}>Cancel order</button>
            <button type="button" className="btn btn-ghost min-h-0 px-3 py-1.5 text-xs" onClick={() => setCancelling(false)}>Keep</button>
          </form>
        ) : (
          <button type="button" className="mt-2 text-xs font-semibold text-er hover:underline" onClick={() => setCancelling(true)}>Cancel this order</button>
        )
      )}
      {error && <div className="mt-2"><ErrorNote message={error} /></div>}
    </li>
  );
}

export function ResultView({ result, remarks }: { result: LabResult; remarks: string }) {
  return (
    <div className="mt-3">
      {result.values ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[26rem] text-left text-sm">
            <thead className="text-xs uppercase tracking-wider text-muted">
              <tr><th className="py-1 pr-3 font-semibold">Test</th><th className="py-1 pr-3 font-semibold">Result</th><th className="py-1 pr-3 font-semibold">Unit</th><th className="py-1 font-semibold">Reference</th></tr>
            </thead>
            <tbody className="divide-y divide-line tabular-nums">
              {result.values.filter((v) => v.value !== null).map((v) => (
                <tr key={v.key}>
                  <td className="py-1.5 pr-3">{v.label}</td>
                  <td className={`py-1.5 pr-3 ${v.flag ? "font-bold text-er" : "text-ink"}`}>{v.value}{v.flag ? ` ${v.flag}` : ""}</td>
                  <td className="py-1.5 pr-3 text-muted">{v.unit}</td>
                  <td className="py-1.5 text-muted">{v.low}–{v.high}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-1 text-[0.7rem] text-muted">Reference ranges are typical adult values used for this demo; each laboratory sets its own.</p>
        </div>
      ) : (
        <p className="whitespace-pre-line rounded-lg bg-cloud p-3 text-sm text-ink">{result.text}</p>
      )}
      {remarks && <p className="mt-2 text-sm text-ink"><b>Remarks:</b> {remarks}</p>}
    </div>
  );
}

function OrderLabForm({ encounterId, onChanged }: { encounterId: string; onChanged: () => void }) {
  const prices = useData<PriceList>("/api/admin/hospital/price-list");
  const tests = (prices.data?.items ?? []).filter((i) => i.category === "lab" && i.active);
  const cbc = tests.find((t) => t.code === "LAB-CBC");
  const [itemId, setItemId] = useState("");
  const [priority, setPriority] = useState("routine");
  const [notes, setNotes] = useState("");
  const [done, setDone] = useState("");
  const { send, busy, error } = useChartAction(encounterId, onChanged);
  const chosen = itemId || cbc?.id || "";
  async function submit(e: FormEvent) {
    e.preventDefault();
    const r = await send<{ order: Order }>("orderLab", { itemId: chosen, priority, notes });
    if (r) {
      setDone(`${r.order.details.test} ordered (${r.order.orderNo}). The laboratory sees it now.`);
      setNotes("");
    }
  }
  return (
    <Section title="Order a lab test" icon="flask">
      <form onSubmit={submit} className="space-y-3">
        <Field label="Test" htmlFor="lab-test">
          <select id="lab-test" className="field" value={chosen} onChange={(e) => setItemId(e.target.value)}>
            {tests.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </Field>
        <div className="flex gap-2" role="radiogroup" aria-label="Priority">
          {(["routine", "stat"] as const).map((p) => (
            <button key={p} type="button" role="radio" aria-checked={priority === p} onClick={() => setPriority(p)} className={`rounded-full px-3 py-1 text-xs font-semibold ${priority === p ? (p === "stat" ? "bg-er text-white" : "bg-navy text-white") : "bg-mist text-navy"}`}>
              {p === "stat" ? "STAT" : "Routine"}
            </button>
          ))}
        </div>
        <Field label="Note to the laboratory (optional)" htmlFor="lab-notes"><input id="lab-notes" className="field" value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
        <button type="submit" className="btn btn-primary text-sm" disabled={busy !== "" || !chosen}>{busy ? "Ordering…" : "Order test"}</button>
        {error && <ErrorNote message={error} />}
        {done && <SuccessNote>{done}</SuccessNote>}
      </form>
    </Section>
  );
}

function AdmitOrderForm({ account, onChanged }: { account: Account; onChanged: () => void }) {
  const prices = useData<PriceList>("/api/admin/hospital/price-list");
  const me = useData<{ items: unknown[]; doctorId: string }>("/api/admin/hospital/worklist");
  const doctors = prices.data?.doctors ?? [];
  const [f, setF] = useState({ diagnosis: account.encounter.diagnosis, doctorId: "", roomType: "", notes: "" });
  const doctorId = f.doctorId || me.data?.doctorId || account.encounter.doctorId;
  const { send, busy, error } = useChartAction(account.encounter.id, onChanged);
  return (
    <Section title="Admit order" icon="door">
      <form onSubmit={(e) => { e.preventDefault(); void send("orderAdmit", { ...f, doctorId }); }} className="space-y-3">
        <Field label="Admitting diagnosis" htmlFor="ad-dx"><input id="ad-dx" className="field" required value={f.diagnosis} onChange={(e) => setF({ ...f, diagnosis: e.target.value })} /></Field>
        <Field label="Attending doctor" htmlFor="ad-doc">
          <select id="ad-doc" className="field" value={doctorId} onChange={(e) => setF({ ...f, doctorId: e.target.value })}>
            <option value="">Choose…</option>
            {doctors.map((d) => <option key={d.id} value={d.id}>{d.name} · {d.specialty}</option>)}
          </select>
        </Field>
        <Field label="Room type wanted" htmlFor="ad-room">
          <select id="ad-room" className="field" value={f.roomType} onChange={(e) => setF({ ...f, roomType: e.target.value })}>
            <option value="">Any available</option><option>Ward</option><option>Semi-private</option><option>Private</option><option>Suite</option><option>ICU</option>
          </select>
        </Field>
        <Field label="Note to admitting (optional)" htmlFor="ad-notes"><input id="ad-notes" className="field" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></Field>
        <button type="submit" className="btn btn-primary text-sm" disabled={busy !== "" || !doctorId}>{busy ? "Saving…" : "Write admit order"}</button>
        <p className="text-xs text-muted">The admitting desk sees the order and assigns the bed.</p>
        {error && <ErrorNote message={error} />}
      </form>
    </Section>
  );
}

/* ================================================================== */
/* Discharge: discharge order + discharge packet agent                  */
/* ================================================================== */

const CONDITIONS = ["Improved", "Recovered", "Unchanged", "Against medical advice"];

export function DischargePanel({ account, chart, perms, onChanged }: { account: Account; chart: Chart; perms: ChartPerms; onChanged: () => void }) {
  const e = account.encounter;
  const order = chart.orders.find((o) => o.kind === "discharge" && o.status !== "cancelled");
  const { send, busy, error } = useChartAction(e.id, onChanged);
  const [f, setF] = useState({ condition: "Improved", diagnosis: e.diagnosis, notes: "" });
  const canWrite = perms.orders && e.status === "admitted";

  if (e.type !== "INPATIENT") return <EmptyState icon="door" title="For admitted patients" text="The discharge packet is written for inpatients. ER patients are sent home from the ER board." />;

  return (
    <div className="grid gap-5 *:min-w-0 xl:grid-cols-[22rem_1fr]">
      <Section title="Discharge order" icon="door">
        {order ? (
          <div className="space-y-2 text-sm">
            <p className="flex flex-wrap items-center gap-2"><Pill tone={order.status === "done" ? "green" : "amber"} dot>{order.status === "done" ? "Discharged" : "Waiting for billing and admitting"}</Pill><span className="font-mono text-xs text-muted">{order.orderNo}</span></p>
            <p><b>Condition:</b> {order.details.condition}</p>
            <p><b>Final diagnosis:</b> {order.details.diagnosis}</p>
            {order.details.notes && <p><b>Note:</b> {order.details.notes}</p>}
            <p className="text-xs text-muted">{when(order.orderedAt)} · {order.orderedBy}</p>
            <p className="rounded-xl bg-cloud p-3 text-xs text-navy">Next: billing finalises the statement, the cashier takes payment, and admitting completes the discharge and frees the bed.</p>
          </div>
        ) : canWrite ? (
          <form onSubmit={(ev) => { ev.preventDefault(); void send("orderDischarge", f); }} className="space-y-3">
            <Field label="Condition on discharge" htmlFor="dc-cond">
              <select id="dc-cond" className="field" value={f.condition} onChange={(ev) => setF({ ...f, condition: ev.target.value })}>
                {CONDITIONS.map((c) => <option key={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Final diagnosis" htmlFor="dc-dx"><input id="dc-dx" className="field" value={f.diagnosis} onChange={(ev) => setF({ ...f, diagnosis: ev.target.value })} /></Field>
            <Field label="Note (optional)" htmlFor="dc-notes"><textarea id="dc-notes" rows={2} className="field" value={f.notes} onChange={(ev) => setF({ ...f, notes: ev.target.value })} /></Field>
            <button type="submit" className="btn btn-primary text-sm" disabled={busy !== ""}>{busy ? "Saving…" : "Write discharge order"}</button>
            {error && <ErrorNote message={error} />}
          </form>
        ) : (
          <p className="text-sm text-muted">No discharge order yet. The attending doctor writes it.</p>
        )}
      </Section>
      <PacketSection account={account} packet={chart.packet} canWrite={canWrite} onChanged={onChanged} />
    </div>
  );
}

function PacketSection({ account, packet, canWrite, onChanged }: { account: Account; packet: DischargePacket | null; canWrite: boolean; onChanged: () => void }) {
  const e = account.encounter;
  const { send, busy, error } = useChartAction(e.id, onChanged);
  const [lang, setLang] = useState<"en" | "fil">(packet?.lang ?? "en");
  const [edit, setEdit] = useState<DischargePacket | null>(null);
  const draft = edit ?? packet;
  const signed = packet?.status === "signed";
  const editable = canWrite && !signed && !!draft;
  const upd = (patch: Partial<DischargePacket>) => draft && setEdit({ ...draft, ...patch });

  async function generate() {
    const r = await send<{ packet: DischargePacket }>("draftPacket", { lang });
    if (r) setEdit(null);
  }

  const actions: ReactNode = (
    <div className="flex flex-wrap items-center gap-2">
      {draft && <EngineTag engine={draft.engine} />}
      {signed ? <Pill tone="green" dot>Signed</Pill> : draft ? <Pill tone="amber" dot>Draft, not signed</Pill> : null}
      {draft && <button type="button" className="btn btn-ghost min-h-9! py-1.5! text-xs" onClick={() => window.print()}><Icon name="printer" size={14} /> Print</button>}
    </div>
  );

  return (
    <Section title="Discharge packet" icon="clipboard" actions={actions} className="discharge-packet">
      {canWrite && !signed && (
        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-[#c9b6ef] bg-[#f7f2ff] p-3">
          <Icon name="sparkles" size={16} className="text-[#5a34a8]" />
          <span className="text-sm font-semibold text-ink">Discharge packet agent</span>
          <div className="flex gap-1" role="radiogroup" aria-label="Language">
            {(["en", "fil"] as const).map((l) => (
              <button key={l} type="button" role="radio" aria-checked={lang === l} onClick={() => setLang(l)} className={`rounded-full px-3 py-1 text-xs font-semibold ${lang === l ? "bg-navy text-white" : "bg-white text-navy"}`}>
                {l === "en" ? "English" : "Filipino"}
              </button>
            ))}
          </div>
          <button type="button" className="btn btn-primary ml-auto min-h-9! py-1.5! text-sm" disabled={busy !== ""} onClick={() => void generate()}>
            {busy === "draftPacket" ? "Drafting…" : draft ? "Draft again" : "Draft from the chart"}
          </button>
        </div>
      )}
      {error && <div className="mb-3"><ErrorNote message={error} /></div>}
      {!draft ? (
        <p className="text-sm text-muted">{canWrite ? "No packet yet. The agent drafts it from the chart; you edit and sign." : "The doctor has not drafted the discharge packet yet."}</p>
      ) : (
        <div className="space-y-4 text-sm">
          <div>
            <p className="label">Summary</p>
            {editable ? <textarea aria-label="Summary" rows={5} className="field" value={draft.summary} onChange={(ev) => upd({ summary: ev.target.value })} /> : <p className="whitespace-pre-line text-ink">{draft.summary}</p>}
          </div>
          <div>
            <p className="label">{draft.lang === "fil" ? "Mga gamot na iinumin sa bahay" : "Take-home medicines"}</p>
            <MedsEditor meds={draft.homeMeds} editable={editable} onChange={(homeMeds) => upd({ homeMeds })} />
          </div>
          <ListEditor label={draft.lang === "fil" ? "Mga bilin" : "Instructions"} items={draft.instructions} editable={editable} onChange={(instructions) => upd({ instructions })} />
          <ListEditor label={draft.lang === "fil" ? "Bumalik agad sa ER kung may:" : "Come back to the ER at once if you have:"} items={draft.warningSigns} editable={editable} onChange={(warningSigns) => upd({ warningSigns })} tone="red" />
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="fu-date">{draft.lang === "fil" ? "Petsa ng follow-up" : "Follow-up date"}</label>
              {editable ? <input id="fu-date" type="date" className="field" value={draft.followUpDate} onChange={(ev) => upd({ followUpDate: ev.target.value })} /> : <p id="fu-date" className="font-semibold text-ink">{draft.followUpDate}</p>}
            </div>
            <div>
              <label className="label" htmlFor="fu-with">{draft.lang === "fil" ? "Kanino" : "With"}</label>
              {editable ? <input id="fu-with" className="field" value={draft.followUpWith} onChange={(ev) => upd({ followUpWith: ev.target.value })} /> : <p id="fu-with" className="text-ink">{draft.followUpWith}</p>}
            </div>
          </div>
          {signed ? (
            <p className="text-xs text-muted">Signed {packet?.signedAt ? when(packet.signedAt) : ""} by {packet?.signedBy}. Drafted by the agent ({packet?.engine === "claude" ? "Claude" : "built-in rules"}) and edited by the doctor.</p>
          ) : editable ? (
            <div className="flex flex-wrap gap-2 border-t border-line pt-4">
              {edit && <button type="button" className="btn btn-ghost text-sm" disabled={busy !== ""} onClick={async () => { if (await send("savePacket", { packet: edit })) setEdit(null); }}>Save draft</button>}
              <button type="button" className="btn btn-primary text-sm" disabled={busy !== ""} onClick={async () => { if (await send("signPacket", { packet: draft })) setEdit(null); }}>
                <Icon name="check" size={15} /> {busy === "signPacket" ? "Signing…" : "Sign discharge packet"}
              </button>
              <p className="w-full text-xs text-muted">Signing makes it final. Check every medicine, dose and date first.</p>
            </div>
          ) : null}
        </div>
      )}
    </Section>
  );
}

function MedsEditor({ meds, editable, onChange }: { meds: HomeMed[]; editable: boolean; onChange: (m: HomeMed[]) => void }) {
  if (!editable) {
    return meds.length ? (
      <ul className="space-y-1">{meds.map((m, i) => <li key={i}><b>{m.drug}</b>{m.dose ? ` · ${m.dose}` : ""}{m.how ? ` · ${m.how}` : ""}{m.days ? ` · ${m.days}` : ""}</li>)}</ul>
    ) : <p className="text-muted">None listed.</p>;
  }
  const set = (i: number, patch: Partial<HomeMed>) => onChange(meds.map((m, j) => (j === i ? { ...m, ...patch } : m)));
  return (
    <div className="space-y-2">
      {meds.map((m, i) => (
        <div key={i} className="grid grid-cols-2 gap-2 sm:grid-cols-[1.4fr_0.8fr_1.4fr_0.7fr_auto]">
          <input aria-label={`Medicine ${i + 1}`} className="field" value={m.drug} placeholder="Medicine" onChange={(e) => set(i, { drug: e.target.value })} />
          <input aria-label={`Dose ${i + 1}`} className="field" value={m.dose} placeholder="Dose" onChange={(e) => set(i, { dose: e.target.value })} />
          <input aria-label={`How to take ${i + 1}`} className="field" value={m.how} placeholder="How often" onChange={(e) => set(i, { how: e.target.value })} />
          <input aria-label={`Days ${i + 1}`} className="field" value={m.days} placeholder="Days" onChange={(e) => set(i, { days: e.target.value })} />
          <button type="button" aria-label={`Remove medicine ${i + 1}`} className="rounded-lg px-2 text-er hover:bg-er-soft" onClick={() => onChange(meds.filter((_, j) => j !== i))}><Icon name="trash" size={15} /></button>
        </div>
      ))}
      <button type="button" className="text-xs font-semibold text-blue hover:underline" onClick={() => onChange([...meds, { drug: "", dose: "", how: "", days: "" }])}>+ Add a medicine</button>
    </div>
  );
}

function ListEditor({ label, items, editable, onChange, tone }: { label: string; items: string[]; editable: boolean; onChange: (v: string[]) => void; tone?: "red" }) {
  return (
    <div>
      <p className={`label ${tone === "red" ? "text-er!" : ""}`}>{label}</p>
      {editable ? (
        <textarea aria-label={label} rows={Math.max(3, items.length + 1)} className="field" value={items.join("\n")} onChange={(e) => onChange(e.target.value.split("\n"))} />
      ) : (
        <ul className="list-disc space-y-1 pl-5">{items.filter(Boolean).map((t, i) => <li key={i}>{t}</li>)}</ul>
      )}
      {editable && <p className="mt-1 text-xs text-muted">One per line.</p>}
    </div>
  );
}
