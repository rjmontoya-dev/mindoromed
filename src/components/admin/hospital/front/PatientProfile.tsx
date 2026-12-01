"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { fullName } from "@/lib/hospital/billing";
import type { EncounterSummary, Patient } from "@/lib/hospital/types";
import { useData } from "../../hooks";
import { Icon } from "../../icons";
import { EmptyState, ErrorNote, PageHeader, SampleTag, SkeletonRows } from "../../ui";
import { Money, PatientName, StatusPill, TriagePill, TypePill, when } from "../shared";
import { Dialog } from "./common";
import { AdmitForm, PatientForm, StartVisitForm } from "./forms";

type Detail = { patient: Patient; encounters: EncounterSummary[] };
type Next = "er" | "opd" | "admit" | "edit" | null;

export function PatientProfile({ id, initialNext, can }: { id: string; initialNext: Next; can: { register: boolean; er: boolean; admit: boolean } }) {
  const router = useRouter();
  const { data, error, loading, reload } = useData<Detail>(`/api/admin/hospital/patients/${id}`);
  const [next, setNext] = useState<Next>(initialNext);

  if (loading) return <SkeletonRows rows={4} />;
  if (error || !data) return <ErrorNote message={error || "Patient not found."} />;

  const { patient: p, encounters } = data;
  const active = encounters.find((e) => e.status === "open" || e.status === "admitted");
  const goAccount = (encId: string) => router.push(`/admin/encounters/${encId}`);
  const row = (label: string, value: string) => (
    <div className="flex gap-3 py-1.5 text-sm">
      <dt className="w-40 shrink-0 text-muted">{label}</dt>
      <dd className="min-w-0 font-medium text-ink">{value || <span className="text-muted">Not given</span>}</dd>
    </div>
  );

  return (
    <>
      <PageHeader
        eyebrow="Patient record"
        title={fullName(p)}
        actions={
          <>
            <Link href="/admin/patients" className="btn btn-ghost"><Icon name="search" size={16} /> All patients</Link>
            {can.register ? <button type="button" className="btn btn-ghost" onClick={() => setNext("edit")}><Icon name="edit" size={16} /> Edit details</button> : null}
          </>
        }
      />

      <section className="card mb-5 flex flex-wrap items-center gap-4 p-5">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-navy text-lg font-bold text-gold">{p.firstName[0]}{p.lastName[0]}</span>
        <PatientName p={p} link={false} size="lg" />
        <span className="ml-auto flex items-center gap-2">{p.sample ? <SampleTag /> : null}<span className="text-xs text-muted">Registered {when(p.createdAt)} by {p.createdBy}</span></span>
      </section>

      {active ? (
        <section className="relative mb-5 overflow-hidden rounded-[1.25rem] bg-ink p-5 text-white shadow-lift">
          <div className="petal-pattern absolute inset-0 opacity-30" aria-hidden="true" />
          <div className="relative flex flex-wrap items-center gap-4">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-gold">Active visit · {active.encNo}</p>
              <p className="mt-1 text-xl font-bold">
                {active.status === "admitted" ? `Admitted${active.bedCode ? ` in bed ${active.bedCode}` : ""}` : active.type === "ER" ? "In the emergency room" : "Clinic visit"}
              </p>
              <p className="mt-1 text-sm text-white/70">{active.diagnosis || active.chiefComplaint}{active.doctorName ? ` · ${active.doctorName}` : ""} · since {when(active.admittedAt ?? active.startedAt)}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-white/60">Running bill</p>
              <p className="text-2xl font-bold">{<Money value={active.gross} />}</p>
              <p className="text-xs text-white/60">Balance <Money value={active.balance} /></p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-gold" onClick={() => goAccount(active.id)}><Icon name="receipt" size={16} /> Open account</button>
              {active.type === "ER" ? <Link href="/admin/er" className="btn btn-glass">ER board</Link> : null}
              {active.status === "admitted" ? <Link href="/admin/admissions" className="btn btn-glass">Admissions</Link> : null}
            </div>
          </div>
        </section>
      ) : (
        <section className="mb-5 grid gap-3 sm:grid-cols-3" aria-label="Start a visit">
          {can.er ? (
            <button type="button" className="card flex items-center gap-3 p-4 text-left transition hover:border-er hover:shadow-soft" onClick={() => setNext("er")}>
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-er-soft text-er"><Icon name="siren" size={20} /></span>
              <span><span className="block font-semibold text-ink">Log ER arrival</span><span className="text-xs text-muted">Triage and start the ER bill</span></span>
            </button>
          ) : null}
          {can.register ? (
            <button type="button" className="card flex items-center gap-3 p-4 text-left transition hover:border-sky hover:shadow-soft" onClick={() => setNext("opd")}>
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#efe8fb] text-[#5a34a8]"><Icon name="stethoscope" size={20} /></span>
              <span><span className="block font-semibold text-ink">Clinic visit</span><span className="text-xs text-muted">Consultation with a specialist</span></span>
            </button>
          ) : null}
          {can.admit ? (
            <button type="button" className="card flex items-center gap-3 p-4 text-left transition hover:border-navy hover:shadow-soft" onClick={() => setNext("admit")}>
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-mist text-navy"><Icon name="door" size={20} /></span>
              <span><span className="block font-semibold text-ink">Admit directly</span><span className="text-xs text-muted">Planned admission to a bed</span></span>
            </button>
          ) : null}
        </section>
      )}

      <div className="grid gap-5 lg:grid-cols-[1fr_1.4fr]">
        <section className="card p-5" aria-label="Details">
          <h2 className="mb-2 font-bold text-ink">Details</h2>
          <dl className="divide-y divide-line">
            {row("Birth date", p.birthDate)}
            {row("Civil status", p.civilStatus)}
            {row("Mobile", p.phone)}
            {row("Address", p.address)}
            {row("Emergency contact", [p.emergencyName, p.emergencyRelation && `(${p.emergencyRelation})`, p.emergencyPhone].filter(Boolean).join(" "))}
            {row("Senior citizen ID", p.seniorId)}
            {row("PWD ID", p.pwdId)}
            {row("HMO", p.hmoProvider ? `${p.hmoProvider} · ${p.hmoMemberNo}` : "")}
            {row("Allergies", p.allergies)}
          </dl>
        </section>

        <section className="card overflow-hidden" aria-label="Visit history">
          <h2 className="border-b border-line px-5 py-4 font-bold text-ink">Visits <span className="text-sm font-medium text-muted">({encounters.length})</span></h2>
          {encounters.length === 0 ? (
            <div className="p-5"><EmptyState icon="calendar" title="No visits yet" text="Start an ER arrival, clinic visit or admission above." /></div>
          ) : (
            <ul className="divide-y divide-line">
              {encounters.map((e) => (
                <li key={e.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                  <div className="min-w-0 flex-1 basis-56">
                    <p className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-mono text-xs font-semibold text-navy">{e.encNo}</span>
                      <TypePill type={e.type} />
                      <StatusPill status={e.status} />
                      {e.triageLevel ? <TriagePill level={e.triageLevel} /> : null}
                    </p>
                    <p className="mt-1 truncate text-sm text-ink">{e.diagnosis || e.chiefComplaint}</p>
                    <p className="text-xs text-muted">{when(e.startedAt)}{e.endedAt ? ` → ${when(e.endedAt)}` : ""}{e.doctorName ? ` · ${e.doctorName}` : ""}{e.bedCode ? ` · bed ${e.bedCode}` : ""}</p>
                  </div>
                  <div className="text-right text-xs">
                    <p className="text-muted">Bill <span className="font-semibold text-ink"><Money value={e.gross} /></span></p>
                    <p className="text-muted">Balance <Money value={e.balance} tone="auto" strong /></p>
                  </div>
                  <Link href={`/admin/encounters/${e.id}`} className="btn btn-ghost min-h-9! py-1.5! text-xs">Open account</Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {next === "edit" ? (
        <Dialog title="Edit patient details" onClose={() => setNext(null)} wide>
          <PatientForm initial={p} patientId={p.id} onSaved={() => { setNext(null); void reload(); }} onCancel={() => setNext(null)} />
        </Dialog>
      ) : null}
      {(next === "er" || next === "opd") && !active ? (
        <Dialog title={next === "er" ? "Log ER arrival" : "Open a clinic visit"} subtitle={fullName(p)} onClose={() => setNext(null)}>
          <StartVisitForm patient={p} type={next === "er" ? "ER" : "OPD"} onStarted={(enc) => (next === "er" ? router.push("/admin/er") : goAccount(enc.id))} />
        </Dialog>
      ) : null}
      {next === "admit" && !active ? (
        <Dialog title="Admit directly" subtitle={fullName(p)} onClose={() => setNext(null)} wide>
          <AdmitForm patientId={p.id} onDone={() => router.push("/admin/admissions")} />
        </Dialog>
      ) : null}
    </>
  );
}
