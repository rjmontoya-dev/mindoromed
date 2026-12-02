"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { TRIAGE, fullName } from "@/lib/hospital/billing";
import type { EncounterSummary, Patient } from "@/lib/hospital/types";
import { useData, useNow } from "../../hooks";
import { Icon } from "../../icons";
import { TablePager, usePaged } from "../../Pagination";
import { EmptyState, ErrorNote, PageHeader, Pill, SkeletonRows } from "../../ui";
import { Money, PatientName, TriagePill, since, useVisitAction, when } from "../shared";
import { Dialog, PatientSearch, manilaDay, type SearchPatient } from "./common";
import { AdmitForm, DispositionForm, StartVisitForm, TriagePicker } from "./forms";
import { AssistedPatientForm } from "./IdHelper";

type List = { encounters: EncounterSummary[] };
type Panel =
  | { kind: "arrival" }
  | { kind: "admit"; enc: EncounterSummary }
  | { kind: "close"; enc: EncounterSummary }
  | { kind: "triage"; enc: EncounterSummary }
  | null;

const DISPO: Record<string, string> = { home: "Sent home", transferred: "Transferred out", hama: "Home against advice", admitted: "Admitted" };

export function ErBoard({ canAdmit }: { canAdmit: boolean }) {
  const open = useData<List>("/api/admin/hospital/encounters?status=open&type=ER", 10_000);
  const closed = useData<List>("/api/admin/hospital/encounters?status=closed&type=ER", 30_000);
  const admitted = useData<List>("/api/admin/hospital/encounters?status=admitted,discharged&type=INPATIENT", 30_000);
  const now = useNow(30_000);
  const [panel, setPanel] = useState<Panel>(null);
  const [showClosed, setShowClosed] = useState(false);
  const [q, setQ] = useState("");
  const [level, setLevel] = useState("all");
  const close = useCallback(() => setPanel(null), []);

  const reloadAll = useCallback(() => {
    setPanel(null);
    void open.reload();
    void closed.reload();
    void admitted.reload();
  }, [open, closed, admitted]);

  const board = useMemo(
    () => [...(open.data?.encounters ?? [])].sort((a, b) => (a.triageLevel ?? 9) - (b.triageLevel ?? 9) || a.startedAt.localeCompare(b.startedAt)),
    [open.data],
  );
  const today = manilaDay();
  const finishedToday = useMemo(() => {
    const fromEr = (admitted.data?.encounters ?? []).filter((e) => e.erDisposition === "admitted" && e.admittedAt && manilaDay(e.admittedAt) === today);
    const closedToday = (closed.data?.encounters ?? []).filter((e) => e.endedAt && manilaDay(e.endedAt) === today);
    return [...closedToday, ...fromEr].sort((a, b) => (b.endedAt ?? b.admittedAt ?? "").localeCompare(a.endedAt ?? a.admittedAt ?? ""));
  }, [closed.data, admitted.data, today]);

  const counts = [1, 2, 3, 4, 5].map((n) => board.filter((e) => e.triageLevel === n).length);

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return board.filter((e) => {
      if (level !== "all" && String(e.triageLevel ?? 5) !== level) return false;
      if (!term) return true;
      return `${fullName(e.patient)} ${e.patient.hospitalNo} ${e.encNo} ${e.chiefComplaint} ${e.doctorName}`.toLowerCase().includes(term);
    });
  }, [board, q, level]);
  const paged = usePaged(rows, 10, `${q}|${level}`);
  const totalBill = rows.reduce((t, e) => t + e.gross, 0);

  return (
    <>
      <PageHeader
        eyebrow="Patients"
        title="Emergency room"
        description="Everyone in the ER now, most urgent first. Refreshes every 10 seconds."
        actions={<button type="button" className="btn btn-er" onClick={() => setPanel({ kind: "arrival" })}><Icon name="siren" size={17} /> New arrival</button>}
      />

      <p className="mb-4 flex items-center gap-2 rounded-xl bg-mist px-4 py-2.5 text-sm text-navy">
        <Icon name="shield" size={16} className="shrink-0" /> No deposit is asked before emergency treatment. Treat first; billing comes after.
      </p>

      <section className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6" aria-label="ER summary">
        <Stat label="In the ER now" value={String(board.length)} dark />
        {counts.map((n, i) => (
          <Stat key={i} label={`${i + 1} · ${TRIAGE[i + 1].label}`} value={String(n)} dot={TRIAGE[i + 1].color} />
        ))}
      </section>

      <div className="card mb-4 flex flex-col gap-2 p-3 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Icon name="search" size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input className="field pl-9!" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search patient, visit number, complaint or doctor" aria-label="Search ER patients" />
        </div>
        <select className="field md:w-56!" value={level} onChange={(e) => setLevel(e.target.value)} aria-label="Triage level">
          <option value="all">All triage levels</option>
          {[1, 2, 3, 4, 5].map((n) => <option key={n} value={String(n)}>{n} · {TRIAGE[n].label}</option>)}
        </select>
      </div>

      {open.loading ? <SkeletonRows rows={4} /> : null}
      {open.error ? <ErrorNote message={open.error} /> : null}
      {open.data && rows.length === 0 ? <EmptyState icon="siren" title={board.length ? "No ER patient matches" : "The ER is clear"} text={board.length ? undefined : "No patients waiting. New arrivals appear here."} /> : null}

      {rows.length > 0 ? (
        <section className="card overflow-hidden" aria-label="Patients in the ER">
          <div className="overflow-x-auto">
          <table className="w-full min-w-[60rem] text-left text-sm">
            <thead className="border-b border-line bg-cloud text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="px-4 py-3 font-semibold">Triage</th>
                <th className="px-4 py-3 font-semibold">Patient</th>
                <th className="px-4 py-3 font-semibold">Complaint and doctor</th>
                <th className="px-4 py-3 font-semibold">Waiting</th>
                <th className="px-4 py-3 text-right font-semibold">Running bill</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {paged.items.map((e) => {
                const waited = (now - new Date(e.startedAt).getTime()) / 60000;
                return (
                  <tr key={e.id} className="align-top transition hover:bg-cloud">
                    <td className="px-4 py-3">
                      <button type="button" onClick={() => setPanel({ kind: "triage", enc: e })} title="Change triage"><TriagePill level={e.triageLevel} /></button>
                      <span className="mt-1 block font-mono text-xs text-muted">{e.encNo}</span>
                    </td>
                    <td className="max-w-[16rem] px-4 py-3"><PatientName p={e.patient} size="sm" /></td>
                    <td className="max-w-[18rem] px-4 py-3">
                      <span className="block text-ink">{e.chiefComplaint}</span>
                      <span className="block text-xs text-muted">{e.doctorName || "No ER doctor assigned"}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`block font-semibold ${waited > 60 && (e.triageLevel ?? 5) <= 3 ? "text-er" : "text-ink"}`}>{since(e.startedAt, now)}</span>
                      <span className="block text-xs text-muted">since {when(e.startedAt).split(", ").pop()}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="block font-semibold"><Money value={e.gross} /></span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <Link href={`/admin/encounters/${e.id}`} className="btn btn-ghost min-h-8! px-3! py-1! text-xs">Account</Link>
                        {canAdmit ? <button type="button" className="btn btn-primary min-h-8! px-3! py-1! text-xs" onClick={() => setPanel({ kind: "admit", enc: e })}><Icon name="door" size={13} /> Admit</button> : null}
                        <button type="button" className="btn btn-ghost min-h-8! px-3! py-1! text-xs" onClick={() => setPanel({ kind: "close", enc: e })}>Discharge from ER</button>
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
          <TablePager paged={paged} label="ER patient pages" noun="patients" />
        </section>
      ) : null}

      <section className="mt-6">
        <button type="button" className="flex w-full items-center gap-2 rounded-xl px-1 py-2 text-left text-sm font-semibold text-navy" onClick={() => setShowClosed((v) => !v)} aria-expanded={showClosed}>
          <Icon name="chevron" size={16} className={`transition ${showClosed ? "rotate-90" : ""}`} />
          Finished today <span className="rounded-full bg-mist px-2 text-xs text-blue">{finishedToday.length}</span>
        </button>
        {showClosed ? (
          finishedToday.length === 0 ? (
            <p className="px-1 text-sm text-muted">No ER visits finished today yet.</p>
          ) : (
            <ul className="card divide-y divide-line">
              {finishedToday.map((e) => (
                <li key={e.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1 basis-56"><PatientName p={e.patient} size="sm" /></div>
                  <Pill tone={e.erDisposition === "admitted" ? "navy" : e.erDisposition === "transferred" ? "purple" : e.erDisposition === "hama" ? "amber" : "green"}>{DISPO[e.erDisposition] ?? "Closed"}</Pill>
                  <span className="w-32 text-xs text-muted">{when(e.endedAt ?? e.admittedAt ?? e.startedAt)}</span>
                  <span className="w-28 text-right text-xs">Balance <Money value={e.balance} tone="auto" strong /></span>
                  <Link href={`/admin/encounters/${e.id}`} className="text-xs font-semibold text-blue hover:underline">Account</Link>
                </li>
              ))}
            </ul>
          )
        ) : null}
      </section>

      {panel?.kind === "arrival" ? (
        <Dialog title="New ER arrival" subtitle="Find the patient, or register them quickly." onClose={close} wide>
          <NewArrival onDone={reloadAll} />
        </Dialog>
      ) : null}
      {panel?.kind === "admit" ? (
        <Dialog title="Admit from the ER" subtitle={`${fullName(panel.enc.patient)} · ${panel.enc.encNo}`} onClose={close} wide>
          <AdmitForm encounterId={panel.enc.id} defaultDoctor="" defaultDiagnosis={panel.enc.diagnosis} onDone={reloadAll} />
        </Dialog>
      ) : null}
      {panel?.kind === "close" ? (
        <Dialog title="Discharge from the ER" subtitle={`${fullName(panel.enc.patient)} · ${panel.enc.encNo}`} onClose={close}>
          <DispositionForm encounterId={panel.enc.id} onDone={reloadAll} />
        </Dialog>
      ) : null}
      {panel?.kind === "triage" ? (
        <Dialog title="Change triage level" subtitle={fullName(panel.enc.patient)} onClose={close}>
          <TriageChange enc={panel.enc} onDone={reloadAll} />
        </Dialog>
      ) : null}
    </>
  );
}

function Stat({ label, value, dark, dot }: { label: string; value: string; dark?: boolean; dot?: string }) {
  return (
    <div className={`rounded-2xl p-4 ${dark ? "bg-ink text-white" : "card"}`}>
      <p className={`flex items-center gap-1.5 text-xs font-semibold ${dark ? "text-white/60" : "text-muted"}`}>
        {dot ? <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: dot }} aria-hidden="true" /> : null}
        {label}
      </p>
      <p className="text-3xl font-bold">{value}</p>
    </div>
  );
}

function TriageChange({ enc, onDone }: { enc: EncounterSummary; onDone: () => void }) {
  const [level, setLevel] = useState(enc.triageLevel ?? 3);
  const { send, busy, error } = useVisitAction(enc.id, onDone);
  return (
    <div className="space-y-4">
      <TriagePicker value={level} onChange={setLevel} />
      {error ? <ErrorNote message={error} /> : null}
      <button type="button" className="btn btn-primary w-full" disabled={busy !== null || level === enc.triageLevel} onClick={() => void send("update", { triageLevel: level })}>
        {busy ? "Saving…" : "Save triage level"}
      </button>
    </div>
  );
}

function NewArrival({ onDone }: { onDone: () => void }) {
  const [mode, setMode] = useState<"search" | "register">("search");
  const [patient, setPatient] = useState<Pick<Patient, "id" | "hospitalNo" | "lastName" | "firstName" | "middleName" | "sex" | "birthDate" | "allergies" | "seniorId" | "pwdId" | "hmoProvider"> | null>(null);
  const [active, setActive] = useState<SearchPatient["active"]>(null);

  if (patient) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3 rounded-2xl bg-cloud p-3">
          <PatientName p={patient} link={false} />
          <button type="button" className="ml-auto text-xs font-semibold text-blue hover:underline" onClick={() => { setPatient(null); setActive(null); }}>Change</button>
        </div>
        {active ? (
          <div className="space-y-2">
            <ErrorNote message={`This patient already has an open visit (${active.encNo}).`} />
            <Link href={`/admin/encounters/${active.id}`} className="btn btn-ghost w-full">Open that visit</Link>
          </div>
        ) : (
          <StartVisitForm patient={patient} type="ER" onStarted={() => onDone()} />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-1 rounded-xl bg-cloud p-1" role="tablist">
        {(["search", "register"] as const).map((m) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => setMode(m)} className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition ${mode === m ? "bg-white text-navy shadow-soft" : "text-muted"}`}>
            {m === "search" ? "Existing patient" : "Quick register"}
          </button>
        ))}
      </div>
      {mode === "search" ? (
        <PatientSearch autoFocus onPick={(p) => { setPatient(p); setActive(p.active); }} />
      ) : (
        <AssistedPatientForm quick onSaved={(p) => setPatient(p)} />
      )}
      {mode === "register" ? <p className="text-xs text-muted">Only the essentials. Complete the record from the patient page once the patient is stable.</p> : null}
    </div>
  );
}
