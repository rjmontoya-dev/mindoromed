"use client";

// Admitting desk: admit orders waiting for a bed, and discharge orders waiting to be completed.

import Link from "next/link";
import { useState } from "react";
import type { OrderRow } from "@/lib/hospital/clinical";
import { fullName, peso } from "@/lib/hospital/billing";
import { useData, useNow } from "../../hooks";
import { Icon } from "../../icons";
import { ErrorNote, Pill } from "../../ui";
import { PatientName, since } from "../shared";
import { Dialog } from "./common";
import { AdmitForm, DischargeForm } from "./forms";

type Discharge = OrderRow & { balance: number; cleared: boolean };
type Panel = { kind: "admit"; o: OrderRow } | { kind: "discharge"; o: Discharge } | null;

export function OrdersQueue({ onChanged }: { onChanged: () => void }) {
  const { data, error, reload } = useData<{ admit: OrderRow[]; discharge: Discharge[] }>("/api/admin/hospital/orders", 15_000);
  const now = useNow(60_000);
  const [panel, setPanel] = useState<Panel>(null);
  const admit = data?.admit ?? [];
  const discharge = data?.discharge ?? [];
  if (error && !data) return <div className="mb-5"><ErrorNote message={error} /></div>;
  if (!admit.length && !discharge.length) return null;

  const done = () => {
    setPanel(null);
    void reload();
    onChanged();
  };

  return (
    <section className="mb-5 grid gap-4 xl:grid-cols-2" aria-label="Doctor orders for the admitting desk">
      {admit.length > 0 && (
        <div className="card border-l-4 border-l-[#1a6fb5] p-4">
          <h2 className="mb-3 flex items-center gap-2 font-bold text-ink"><Icon name="door" size={18} className="text-blue" /> Admit orders waiting for a bed <Pill tone="blue">{admit.length}</Pill></h2>
          <ul className="space-y-3">
            {admit.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-cloud p-3">
                <div className="min-w-0">
                  <PatientName p={o.patient} />
                  <p className="mt-1 text-sm text-ink">{o.details.diagnosis}</p>
                  <p className="text-xs text-muted">Under {o.details.attending}{o.details.roomType ? ` · wants ${o.details.roomType}` : ""} · ordered {since(o.orderedAt, now)} ago by {o.orderedBy}{o.details.notes ? ` · ${o.details.notes}` : ""}</p>
                </div>
                <button type="button" className="btn btn-primary text-sm" onClick={() => setPanel({ kind: "admit", o })}><Icon name="bed" size={15} /> Assign bed</button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {discharge.length > 0 && (
        <div className="card border-l-4 border-l-[#12916b] p-4">
          <h2 className="mb-3 flex items-center gap-2 font-bold text-ink"><Icon name="check" size={18} className="text-ok" /> Discharge orders <Pill tone="green">{discharge.length}</Pill></h2>
          <ul className="space-y-3">
            {discharge.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-cloud p-3">
                <div className="min-w-0">
                  <PatientName p={o.patient} />
                  <p className="mt-1 text-sm text-ink">{o.details.condition} · Bed {o.bedCode ?? "—"}</p>
                  <p className="text-xs text-muted">
                    {o.cleared ? "Bill cleared" : `Balance ${peso(o.balance)}: billing and cashier first`} · ordered {since(o.orderedAt, now)} ago
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/admin/encounters/${o.encounterId}`} className="btn btn-ghost text-sm">Account</Link>
                  <button type="button" className="btn btn-primary text-sm" disabled={!o.cleared} onClick={() => setPanel({ kind: "discharge", o })} title={o.cleared ? undefined : "Settle the bill or take a promissory note first"}>
                    Complete discharge
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {panel?.kind === "admit" && (
        <Dialog title="Assign a bed" subtitle={`${fullName(panel.o.patient)} · ${panel.o.encNo} · admit order ${panel.o.orderNo}`} onClose={() => setPanel(null)} wide>
          <AdmitForm encounterId={panel.o.encounterId} defaultDoctor={panel.o.doctorId} defaultDiagnosis={panel.o.details.diagnosis ?? ""} onDone={done} />
        </Dialog>
      )}
      {panel?.kind === "discharge" && (
        <Dialog title="Complete the discharge" subtitle={`${fullName(panel.o.patient)} · ${panel.o.encNo}`} onClose={() => setPanel(null)}>
          <DischargeForm encounterId={panel.o.encounterId} patientName={fullName(panel.o.patient)} diagnosis={panel.o.details.diagnosis ?? ""} onDone={done} />
        </Dialog>
      )}
    </section>
  );
}
