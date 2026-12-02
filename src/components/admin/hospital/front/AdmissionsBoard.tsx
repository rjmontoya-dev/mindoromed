"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { fullName } from "@/lib/hospital/billing";
import type { BedView, EncounterSummary } from "@/lib/hospital/types";
import { useData, useNow } from "../../hooks";
import { Icon } from "../../icons";
import { TablePager, usePaged } from "../../Pagination";
import { EmptyState, ErrorNote, PageHeader, Pill, SkeletonRows } from "../../ui";
import { Money, PatientName, since, when } from "../shared";
import { Dialog, PatientSearch, manilaDay, type SearchPatient } from "./common";
import { AdmitForm, DischargeForm, TransferForm } from "./forms";
import { OrdersQueue } from "./OrdersQueue";

type List = { encounters: EncounterSummary[] };
type Panel = { kind: "admit" } | { kind: "transfer"; enc: EncounterSummary } | { kind: "discharge"; enc: EncounterSummary } | null;

export function AdmissionsBoard() {
  const admitted = useData<List>("/api/admin/hospital/encounters?status=admitted", 15_000);
  const discharged = useData<List>("/api/admin/hospital/encounters?status=discharged", 30_000);
  const beds = useData<{ beds: BedView[] }>("/api/admin/hospital/beds", 15_000);
  const now = useNow(60_000);
  const [panel, setPanel] = useState<Panel>(null);
  const [q, setQ] = useState("");
  const [ward, setWard] = useState("all");
  const [type, setType] = useState("all");
  const close = useCallback(() => setPanel(null), []);

  const reloadAll = useCallback(() => {
    setPanel(null);
    void admitted.reload();
    void discharged.reload();
    void beds.reload();
  }, [admitted, discharged, beds]);

  const bedOf = useMemo(() => new Map((beds.data?.beds ?? []).map((b) => [b.id, b])), [beds.data]);
  const wards = useMemo(() => [...new Set((beds.data?.beds ?? []).map((b) => b.ward))], [beds.data]);
  const types = useMemo(() => [...new Set((beds.data?.beds ?? []).map((b) => b.type))], [beds.data]);

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (admitted.data?.encounters ?? [])
      .filter((e) => {
        const bed = e.bedId ? bedOf.get(e.bedId) : undefined;
        if (ward !== "all" && bed?.ward !== ward) return false;
        if (type !== "all" && bed?.type !== type) return false;
        if (!term) return true;
        return `${fullName(e.patient)} ${e.patient.hospitalNo} ${e.bedCode ?? ""} ${e.diagnosis} ${e.doctorName}`.toLowerCase().includes(term);
      })
      .sort((a, b) => (a.bedCode ?? "").localeCompare(b.bedCode ?? "", undefined, { numeric: true }));
  }, [admitted.data, bedOf, q, ward, type]);
  const paged = usePaged(rows, 10, `${q}|${ward}|${type}`);

  const today = manilaDay();
  const dischargedToday = (discharged.data?.encounters ?? []).filter((e) => e.endedAt && manilaDay(e.endedAt) === today);
  const freeBeds = (beds.data?.beds ?? []).filter((b) => b.status === "available").length;
  const totalBill = rows.reduce((t, e) => t + e.gross, 0);

  return (
    <>
      <PageHeader
        eyebrow="Patients"
        title="Admissions"
        description="Doctor orders waiting for the desk, then everyone admitted now, bed by bed. Assign beds, transfer and complete discharges from here."
        actions={<button type="button" className="btn btn-primary" onClick={() => setPanel({ kind: "admit" })}><Icon name="door" size={17} /> Admit a patient</button>}
      />

      <section className="mb-5 grid grid-cols-2 gap-2 lg:grid-cols-4" aria-label="Admissions summary">
        <Stat label="Admitted now" value={String(admitted.data?.encounters.length ?? "–")} dark />
        <Stat label="Free beds" value={String(beds.data ? freeBeds : "–")} />
        <Stat label="Discharged today" value={String(dischargedToday.length)} />
        <Stat label="HMO approvals pending" value={String((admitted.data?.encounters ?? []).filter((e) => e.pendingLoas > 0).length)} />
      </section>

      <OrdersQueue onChanged={reloadAll} />

      <div className="card mb-4 flex flex-col gap-2 p-3 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Icon name="search" size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input className="field pl-9!" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search patient, bed, diagnosis or doctor" aria-label="Search admitted patients" />
        </div>
        <select className="field md:w-56!" value={ward} onChange={(e) => setWard(e.target.value)} aria-label="Ward">
          <option value="all">All wards</option>
          {wards.map((w) => <option key={w}>{w}</option>)}
        </select>
        <select className="field md:w-44!" value={type} onChange={(e) => setType(e.target.value)} aria-label="Room type">
          <option value="all">All room types</option>
          {types.map((t) => <option key={t}>{t}</option>)}
        </select>
      </div>

      {admitted.loading ? <SkeletonRows rows={5} /> : null}
      {admitted.error ? <ErrorNote message={admitted.error} /> : null}
      {admitted.data && rows.length === 0 ? <EmptyState icon="bed" title={admitted.data.encounters.length ? "No admitted patient matches" : "No patients admitted"} /> : null}

      {rows.length > 0 ? (
        <section className="card overflow-hidden" aria-label="Admitted patients">
          <div className="overflow-x-auto">
          <table className="w-full min-w-[60rem] text-left text-sm">
            <thead className="border-b border-line bg-cloud text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="px-4 py-3 font-semibold">Bed</th>
                <th className="px-4 py-3 font-semibold">Patient</th>
                <th className="px-4 py-3 font-semibold">Doctor and diagnosis</th>
                <th className="px-4 py-3 font-semibold">Admitted</th>
                <th className="px-4 py-3 text-right font-semibold">Running bill</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {paged.items.map((e) => {
                const bed = e.bedId ? bedOf.get(e.bedId) : undefined;
                return (
                  <tr key={e.id} className="align-top transition hover:bg-cloud">
                    <td className="px-4 py-3">
                      <span className="block text-lg font-bold text-ink">{e.bedCode ?? "–"}</span>
                      <span className="block text-xs text-muted">{bed ? `${bed.type} · ${bed.ward}` : ""}</span>
                    </td>
                    <td className="max-w-[16rem] px-4 py-3"><PatientName p={e.patient} size="sm" /></td>
                    <td className="max-w-[18rem] px-4 py-3">
                      <span className="block text-ink">{e.diagnosis}</span>
                      <span className="block text-xs text-muted">{e.doctorName}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="block font-semibold text-ink">{since(e.admittedAt ?? e.startedAt, now)}</span>
                      <span className="block text-xs text-muted">{when(e.admittedAt ?? e.startedAt)}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="block font-semibold"><Money value={e.gross} /></span>
                      <span className="block text-xs text-muted">Balance <Money value={e.balance} tone="auto" /></span>
                      {e.pendingLoas > 0 ? <span className="mt-1 inline-block"><Pill tone="amber">HMO pending</Pill></span> : null}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <Link href={`/admin/encounters/${e.id}`} className="btn btn-ghost min-h-8! px-3! py-1! text-xs">Account</Link>
                        <button type="button" className="btn btn-ghost min-h-8! px-3! py-1! text-xs" onClick={() => setPanel({ kind: "transfer", enc: e })}><Icon name="transfer" size={13} /> Transfer</button>
                        <button type="button" className="btn btn-primary min-h-8! px-3! py-1! text-xs" onClick={() => setPanel({ kind: "discharge", enc: e })}>Discharge</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="border-t border-line bg-cloud text-xs text-muted">
              <tr>
                <td className="px-4 py-2.5" colSpan={4} />
                <td className="px-4 py-2.5 text-right">Total <span className="font-bold text-ink"><Money value={totalBill} /></span></td>
                <td />
              </tr>
            </tfoot>
          </table>
          </div>
          <TablePager paged={paged} label="Admitted patient pages" noun="patients" />
        </section>
      ) : null}

      <section className="mt-6" aria-label="Discharged today">
        <h2 className="mb-2 text-sm font-bold text-navy">Discharged today <span className="rounded-full bg-mist px-2 text-xs text-blue">{dischargedToday.length}</span></h2>
        {dischargedToday.length === 0 ? (
          <p className="text-sm text-muted">No discharges yet today.</p>
        ) : (
          <ul className="card divide-y divide-line">
            {dischargedToday.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1 basis-56"><PatientName p={e.patient} size="sm" /></div>
                <span className="text-sm text-ink">{e.dischargeCondition}</span>
                <span className="w-32 text-xs text-muted">{when(e.endedAt!)}</span>
                <span className="w-32 text-right text-xs">Balance <Money value={e.balance} tone="auto" strong /></span>
                <Link href={`/admin/encounters/${e.id}`} className="text-xs font-semibold text-blue hover:underline">Account</Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {panel?.kind === "admit" ? (
        <Dialog title="Admit a patient" subtitle="Planned admissions, or patients from the ER or a clinic visit." onClose={close} wide>
          <AdmitPatient onDone={reloadAll} />
        </Dialog>
      ) : null}
      {panel?.kind === "transfer" ? (
        <Dialog title={`Transfer from bed ${panel.enc.bedCode ?? ""}`} subtitle={fullName(panel.enc.patient)} onClose={close} wide>
          <TransferForm encounterId={panel.enc.id} currentBedId={panel.enc.bedId} onDone={reloadAll} />
        </Dialog>
      ) : null}
      {panel?.kind === "discharge" ? (
        <Dialog title="Discharge" subtitle={`${fullName(panel.enc.patient)} · bed ${panel.enc.bedCode ?? ""} · balance ${panel.enc.balance > 0 ? "owed" : "clear"}`} onClose={close}>
          <div className="mb-4 flex items-center justify-between rounded-2xl bg-cloud px-4 py-3 text-sm">
            <span className="text-muted">Balance as of the last refresh</span>
            <Money value={panel.enc.balance} tone="auto" strong />
          </div>
          <DischargeForm encounterId={panel.enc.id} patientName={fullName(panel.enc.patient)} diagnosis={panel.enc.diagnosis} onDone={reloadAll} />
        </Dialog>
      ) : null}
    </>
  );
}

function Stat({ label, value, dark }: { label: string; value: string; dark?: boolean }) {
  return (
    <div className={`rounded-2xl p-4 ${dark ? "bg-ink text-white" : "card"}`}>
      <p className={`text-xs font-semibold ${dark ? "text-white/60" : "text-muted"}`}>{label}</p>
      <p className="text-3xl font-bold">{value}</p>
    </div>
  );
}

function AdmitPatient({ onDone }: { onDone: () => void }) {
  const [p, setP] = useState<SearchPatient | null>(null);
  if (!p) {
    return (
      <div className="space-y-3">
        <PatientSearch autoFocus onPick={setP} />
        <p className="text-xs text-muted">New patient? <Link href="/admin/patients" className="font-semibold text-blue hover:underline">Register them first</Link>.</p>
      </div>
    );
  }
  const fromVisit = p.active && p.active.status === "open" ? p.active : null;
  const blocked = p.active && p.active.status === "admitted";
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 rounded-2xl bg-cloud p-3">
        <PatientName p={p} link={false} />
        <button type="button" className="ml-auto text-xs font-semibold text-blue hover:underline" onClick={() => setP(null)}>Change</button>
      </div>
      {blocked ? (
        <ErrorNote message={`Already admitted (${p.active!.encNo}). Use Transfer instead.`} />
      ) : (
        <>
          {fromVisit ? <p className="rounded-xl bg-mist px-3 py-2 text-sm text-navy">Admitting from the open {fromVisit.type === "ER" ? "ER" : "clinic"} visit {fromVisit.encNo}. Its charges stay on the same bill.</p> : null}
          <AdmitForm encounterId={fromVisit?.id} patientId={fromVisit ? undefined : p.id} onDone={onDone} />
        </>
      )}
    </div>
  );
}
