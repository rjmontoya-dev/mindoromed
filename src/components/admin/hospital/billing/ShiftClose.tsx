"use client";

// Cashier: close my shift. Counted amounts go to the close-out reconciler, which matches them with
// the receipts, finds skipped receipt numbers and explains any difference.

import { useState } from "react";
import { api } from "@/lib/admin/client";
import type { CloseOut } from "@/lib/agents/hospital-types";
import { METHOD_LABEL, peso } from "@/lib/hospital/billing";
import type { Payment, PaymentMethod } from "@/lib/hospital/types";
import { useData } from "../../hooks";
import { Icon } from "../../icons";
import { EngineTag, ErrorNote, Pill } from "../../ui";
import { when } from "../shared";
import { Field, PesoInput, Section } from "./common";

type Shift = { startedAt: string; payments: Payment[]; expected: Record<PaymentMethod, number>; closes: { id: string; started_at: string; ended_at: string; difference: number; engine: string; closed_at: string }[] };

const METHODS = Object.keys(METHOD_LABEL) as PaymentMethod[];

export function ShiftClose() {
  const shift = useData<Shift>("/api/admin/hospital/shift", 30_000);
  const [counted, setCounted] = useState<Record<PaymentMethod, string>>({ cash: "", card: "", ewallet: "", check: "" });
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<CloseOut | null>(null);

  const s = shift.data;
  const receipts = s?.payments ?? [];

  async function close() {
    setBusy(true);
    setError("");
    try {
      const r = await api<{ close: CloseOut }>("/api/admin/hospital/shift", { method: "POST", body: { counted, note } });
      setResult(r.close);
      setCounted({ cash: "", card: "", ewallet: "", check: "" });
      setNote("");
      void shift.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not close the shift.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Section title="Close my shift" icon="wallet" className="mt-6" actions={s ? <span className="text-xs text-muted">Shift since {when(s.startedAt)} · {receipts.length} receipt(s)</span> : null}>
      {shift.error && !s && <ErrorNote message={shift.error} />}
      <div className="grid gap-5 *:min-w-0 lg:grid-cols-2">
        <form onSubmit={(e) => { e.preventDefault(); void close(); }} className="space-y-3">
          <p className="text-sm text-muted">Count the drawer and the slips, then enter what you counted. The close-out reconciler compares them with your receipts.</p>
          <div className="grid grid-cols-2 gap-3">
            {METHODS.map((m) => (
              <Field key={m} label={`${METHOD_LABEL[m]} counted`} htmlFor={`cnt-${m}`}>
                <PesoInput id={`cnt-${m}`} value={counted[m]} onChange={(v) => setCounted({ ...counted, [m]: v })} />
              </Field>
            ))}
          </div>
          <Field label="Note for the supervisor (optional)" htmlFor="cnt-note">
            <input id="cnt-note" className="field" value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          <button type="submit" className="btn btn-primary" disabled={busy}><Icon name="sparkles" size={15} /> {busy ? "Reconciling…" : "Reconcile and close shift"}</button>
          {error && <ErrorNote message={error} />}
        </form>
        <div>
          {result ? (
            <div className="space-y-3" role="status">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold text-ink">Shift closed</h3>
                <div className="flex items-center gap-2">
                  <Pill tone={result.difference === 0 ? "green" : "red"}>{result.difference === 0 ? "Balanced" : `${result.difference > 0 ? "Over" : "Short"} ${peso(Math.abs(result.difference))}`}</Pill>
                  <EngineTag engine={result.engine} />
                </div>
              </div>
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-wider text-muted"><tr><th className="py-1 font-semibold">Method</th><th className="py-1 text-right font-semibold">Receipts</th><th className="py-1 text-right font-semibold">Counted</th><th className="py-1 text-right font-semibold">Difference</th></tr></thead>
                <tbody className="divide-y divide-line tabular-nums">
                  {result.lines.map((l) => (
                    <tr key={l.method}>
                      <td className="py-1.5">{l.method}</td>
                      <td className="py-1.5 text-right">{peso(l.expected)}</td>
                      <td className="py-1.5 text-right">{peso(l.counted)}</td>
                      <td className={`py-1.5 text-right ${l.difference ? "font-bold text-er" : "text-muted"}`}>{peso(l.difference)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="rounded-xl bg-cloud p-3 text-sm text-navy">{result.explanation}</p>
              <ul className="space-y-1.5">
                {result.flags.map((f) => (
                  <li key={f.text} className={`flex items-start gap-2 text-sm ${f.level === "warn" ? "text-[#7a5600]" : "text-muted"}`}>
                    <Icon name={f.level === "warn" ? "alert" : "check"} size={15} className="mt-0.5 shrink-0" /> {f.text}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div>
              <h3 className="mb-2 font-bold text-ink">What the receipts say</h3>
              <dl className="space-y-1 text-sm">
                {METHODS.map((m) => (
                  <div key={m} className="flex justify-between"><dt className="text-muted">{METHOD_LABEL[m]}</dt><dd className="tabular-nums">{peso(s?.expected[m] ?? 0)}</dd></div>
                ))}
              </dl>
              {(s?.closes.length ?? 0) > 0 && (
                <>
                  <h3 className="mb-1 mt-4 text-sm font-bold text-ink">Earlier closes</h3>
                  <ul className="space-y-1 text-xs text-muted">
                    {s!.closes.map((c) => <li key={c.id}>{when(c.started_at)} to {when(c.ended_at)} · {c.difference === 0 ? "balanced" : `difference ${peso(c.difference)}`}</li>)}
                  </ul>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </Section>
  );
}
