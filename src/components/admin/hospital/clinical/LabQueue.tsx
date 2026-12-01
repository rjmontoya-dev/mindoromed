"use client";

// Medical technologist's queue: take the specimen (posts the charge), enter results, release them.

import { useState } from "react";
import { api } from "@/lib/admin/client";
import type { OrderRow } from "@/lib/hospital/clinical";
import { CBC_FIELDS, ORDER_STATUS_LABEL, cbcRange, flagFor, type Order } from "@/lib/hospital/clinical-types";
import { useData, useNow } from "../../hooks";
import { Icon } from "../../icons";
import { EmptyState, ErrorNote, Pill, SkeletonRows, type Tone } from "../../ui";
import { ResultView } from "./ChartPanels";
import { PatientName, since, when } from "../shared";

const TONE: Record<Order["status"], Tone> = { ordered: "amber", received: "blue", released: "green", done: "green", cancelled: "neutral" };

export function LabQueue() {
  const { data, error, loading, reload } = useData<{ orders: OrderRow[] }>("/api/admin/hospital/lab", 15_000);
  const now = useNow(30_000);
  const [openId, setOpenId] = useState<string | null>(null);

  if (loading && !data) return <SkeletonRows rows={4} />;
  if (error && !data) return <ErrorNote message={error} />;
  const orders = data?.orders ?? [];
  const waiting = orders.filter((o) => o.status !== "released");
  const released = orders.filter((o) => o.status === "released");

  return (
    <div className="space-y-6">
      <section aria-label="Waiting">
        <h2 className="mb-2 text-lg font-bold text-ink">Waiting <span className="text-sm font-semibold text-muted">({waiting.length})</span></h2>
        {waiting.length === 0 ? <EmptyState icon="flask" title="Nothing waiting" text="New orders from the doctors appear here within seconds." /> : (
          <ul className="space-y-3">
            {waiting.map((o) => <LabCard key={o.id} o={o} now={now} open={openId === o.id} onToggle={() => setOpenId(openId === o.id ? null : o.id)} onChanged={reload} />)}
          </ul>
        )}
      </section>
      <section aria-label="Released in the last 24 hours">
        <h2 className="mb-2 text-lg font-bold text-ink">Released, last 24 hours <span className="text-sm font-semibold text-muted">({released.length})</span></h2>
        {released.length === 0 ? <p className="text-sm text-muted">None yet.</p> : (
          <ul className="space-y-3">
            {released.map((o) => <LabCard key={o.id} o={o} now={now} open={openId === o.id} onToggle={() => setOpenId(openId === o.id ? null : o.id)} onChanged={reload} />)}
          </ul>
        )}
      </section>
    </div>
  );
}

function LabCard({ o, now, open, onToggle, onChanged }: { o: OrderRow; now: number; open: boolean; onToggle: () => void; onChanged: () => void }) {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const isCbc = o.testCode === "LAB-CBC";
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries((o.result?.values ?? []).map((v) => [v.key, v.value === null ? "" : String(v.value)])));
  const [text, setText] = useState(o.result?.text ?? "");
  const [remarks, setRemarks] = useState(o.remarks);

  async function act(action: "receive" | "save" | "release") {
    setBusy(action);
    setError("");
    try {
      if (action === "release") await api("/api/admin/hospital/lab", { method: "POST", body: { action: "save", orderId: o.id, values, text, remarks } });
      await api("/api/admin/hospital/lab", { method: "POST", body: { action, orderId: o.id, values, text, remarks } });
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setBusy("");
    }
  }

  return (
    <li className="card p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PatientName p={o.patient} link={false} />
        <div className="flex flex-wrap items-center gap-1.5">
          {o.priority === "stat" && <Pill tone="red">STAT</Pill>}
          <Pill tone={TONE[o.status]} dot>{ORDER_STATUS_LABEL[o.status]}</Pill>
        </div>
      </div>
      <p className="mt-2 text-sm"><b className="text-ink">{o.details.test ?? o.testCode}</b> <span className="font-mono text-xs text-muted">{o.orderNo}</span></p>
      <p className="text-xs text-muted">
        {o.encNo}{o.bedCode ? ` · Bed ${o.bedCode}` : o.encType === "ER" ? " · ER" : ""} · {o.doctorName || o.orderedBy} · ordered {since(o.orderedAt, now)} ago
        {o.receivedAt ? ` · specimen ${when(o.receivedAt)}` : ""}{o.releasedAt ? ` · released ${when(o.releasedAt)} by ${o.releasedBy}` : ""}
      </p>
      {o.details.notes && <p className="mt-1 text-sm text-ink">Note: {o.details.notes}</p>}

      <div className="mt-3 flex flex-wrap gap-2">
        {o.status === "ordered" && (
          <button type="button" className="btn btn-primary text-sm" disabled={busy !== ""} onClick={() => void act("receive")}><Icon name="check" size={15} /> {busy ? "Saving…" : "Specimen received"}</button>
        )}
        {o.status !== "ordered" && (
          <button type="button" className="btn btn-ghost text-sm" aria-expanded={open} onClick={onToggle}>{o.status === "released" ? (open ? "Hide result" : "View result") : open ? "Hide result form" : "Enter results"}</button>
        )}
      </div>
      {o.status === "ordered" && <p className="mt-1 text-xs text-muted">Receiving the specimen posts the test to the patient&apos;s bill.</p>}

      {open && o.status === "released" && o.result && <ResultView result={o.result} remarks={o.remarks} />}

      {open && o.status === "received" && (
        <form className="mt-4 space-y-3" onSubmit={(e) => { e.preventDefault(); void act("save"); }}>
          {isCbc ? (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {CBC_FIELDS.map((f) => {
                  const r = cbcRange(f, o.patient.sex);
                  const v = values[f.key] ?? "";
                  const flag = v === "" ? "" : flagFor(Number(v), r);
                  return (
                    <div key={f.key}>
                      <label className="label" htmlFor={`${o.id}-${f.key}`}>{f.label}</label>
                      <input id={`${o.id}-${f.key}`} type="number" step={f.step} inputMode="decimal" className={`field tabular-nums ${flag ? "border-er! text-er" : ""}`} value={v} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} aria-describedby={`${o.id}-${f.key}-r`} />
                      <p id={`${o.id}-${f.key}-r`} className="mt-0.5 text-[0.7rem] text-muted">{r.low}–{r.high} {f.unit}{flag ? <b className="ml-1 text-er">{flag === "H" ? "High" : "Low"}</b> : null}</p>
                    </div>
                  );
                })}
              </div>
              <p className="text-xs text-muted">Reference ranges are typical adult values for this demo ({o.patient.sex === "F" ? "female" : "male"} where they differ). Each laboratory sets its own.</p>
            </>
          ) : (
            <div>
              <label className="label" htmlFor={`${o.id}-text`}>Result</label>
              <textarea id={`${o.id}-text`} rows={4} className="field" value={text} onChange={(e) => setText(e.target.value)} />
            </div>
          )}
          <div>
            <label className="label" htmlFor={`${o.id}-rem`}>Remarks (optional)</label>
            <input id={`${o.id}-rem`} className="field" value={remarks} onChange={(e) => setRemarks(e.target.value)} />
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn btn-ghost text-sm" disabled={busy !== ""}>{busy === "save" ? "Saving…" : "Save, not released"}</button>
            <button type="button" className="btn btn-primary text-sm" disabled={busy !== ""} onClick={() => void act("release")}><Icon name="check" size={15} /> {busy === "release" ? "Releasing…" : "Release to the doctor"}</button>
          </div>
        </form>
      )}
      {error && <div className="mt-3"><ErrorNote message={error} /></div>}
    </li>
  );
}
