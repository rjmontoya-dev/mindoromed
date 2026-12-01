"use client";

// Forms for the front desk: patient details, starting a visit, admission, transfer, discharge, ER disposition.

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { api } from "@/lib/admin/client";
import { TRIAGE } from "@/lib/hospital/billing";
import { ACCEPTED_HMO_NAMES } from "@/lib/hmoNames";
import type { Encounter, Patient, PatientInput } from "@/lib/hospital/types";
import { Icon } from "../../icons";
import { ErrorNote } from "../../ui";
import { PatientName, useVisitAction } from "../shared";
import { BedPicker } from "./BedPicker";
import { ActionError, CONDITIONS, DoctorSelect, Field, useDoctors } from "./common";

const EMPTY: PatientInput = {
  lastName: "", firstName: "", middleName: "", sex: "F", birthDate: "", civilStatus: "", phone: "", address: "",
  emergencyName: "", emergencyPhone: "", emergencyRelation: "", seniorId: "", pwdId: "", hmoProvider: "", hmoMemberNo: "", allergies: "",
};

const HMOS = ACCEPTED_HMO_NAMES;

/* ---------------- Patient details ---------------- */

export function PatientForm({ initial, patientId, onSaved, onCancel, quick }: { initial?: Patient; patientId?: string; onSaved: (p: Patient) => void; onCancel?: () => void; quick?: boolean }) {
  const [f, setF] = useState<PatientInput>(() => (initial ? { ...EMPTY, ...initial } : EMPTY));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [duplicates, setDuplicates] = useState<Patient[] | null>(null);
  const set = (k: keyof PatientInput) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));

  async function submit(force = false) {
    setBusy(true);
    setError("");
    try {
      if (patientId) {
        const { patient } = await api<{ patient: Patient }>(`/api/admin/hospital/patients/${patientId}`, { method: "PUT", body: f });
        onSaved(patient);
      } else {
        const res = await api<{ patient?: Patient; duplicates?: Patient[] }>("/api/admin/hospital/patients", { method: "POST", body: { ...f, force } });
        if (res.duplicates) setDuplicates(res.duplicates);
        else if (res.patient) onSaved(res.patient);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void submit(false);
  }

  if (duplicates) {
    return (
      <div className="space-y-4">
        <p className="flex items-start gap-2 rounded-xl border border-[#f0de8a] bg-[#fff7d1] px-4 py-3 text-sm text-[#7a5b00]">
          <Icon name="alert" size={18} className="mt-0.5 shrink-0" />
          <span>This patient may already be registered. Open the existing record to avoid two hospital numbers for one person.</span>
        </p>
        <ul className="divide-y divide-line rounded-2xl border border-line">
          {duplicates.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <PatientName p={d} link={false} size="sm" />
              <span className="ml-auto text-xs text-muted">{d.phone}</span>
              <Link href={`/admin/patients/${d.id}`} className="btn btn-primary min-h-9! py-1.5! text-xs">Open existing</Link>
            </li>
          ))}
        </ul>
        {error ? <ErrorNote message={error} /> : null}
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className="btn btn-ghost" onClick={() => setDuplicates(null)}>Back to the form</button>
          <button type="button" className="btn btn-gold" disabled={busy} onClick={() => void submit(true)}>{busy ? "Registering…" : "Register anyway"}</button>
        </div>
      </div>
    );
  }

  const section = "rounded-2xl border border-line p-4";
  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <fieldset className={section}>
        <legend className="px-1 text-xs font-bold uppercase tracking-[0.12em] text-blue">Identity</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Last name" htmlFor="pf-last"><input id="pf-last" className="field" value={f.lastName} onChange={set("lastName")} required autoComplete="off" /></Field>
          <Field label="First name" htmlFor="pf-first"><input id="pf-first" className="field" value={f.firstName} onChange={set("firstName")} required autoComplete="off" /></Field>
          <Field label="Middle name" htmlFor="pf-mid"><input id="pf-mid" className="field" value={f.middleName} onChange={set("middleName")} autoComplete="off" /></Field>
          <Field label="Sex" htmlFor="pf-sex">
            <select id="pf-sex" className="field" value={f.sex} onChange={set("sex")}>
              <option value="F">Female</option>
              <option value="M">Male</option>
            </select>
          </Field>
          <Field label="Birth date" htmlFor="pf-birth"><input id="pf-birth" type="date" className="field" value={f.birthDate} onChange={set("birthDate")} required max={new Date().toISOString().slice(0, 10)} /></Field>
          {!quick ? (
            <Field label="Civil status" htmlFor="pf-civil">
              <select id="pf-civil" className="field" value={f.civilStatus} onChange={set("civilStatus")}>
                <option value="">Not given</option>
                {["Single", "Married", "Widowed", "Separated"].map((c) => <option key={c}>{c}</option>)}
              </select>
            </Field>
          ) : null}
        </div>
      </fieldset>

      <fieldset className={section}>
        <legend className="px-1 text-xs font-bold uppercase tracking-[0.12em] text-blue">Contact</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Mobile number" htmlFor="pf-phone"><input id="pf-phone" className="field" inputMode="tel" value={f.phone} onChange={set("phone")} placeholder="09XX XXX XXXX" /></Field>
          <Field label="Address" htmlFor="pf-address" className="sm:col-span-2"><input id="pf-address" className="field" value={f.address} onChange={set("address")} placeholder="Barangay, city or town" /></Field>
        </div>
      </fieldset>

      {!quick ? (
        <>
          <fieldset className={section}>
            <legend className="px-1 text-xs font-bold uppercase tracking-[0.12em] text-blue">Emergency contact</legend>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Name" htmlFor="pf-ename"><input id="pf-ename" className="field" value={f.emergencyName} onChange={set("emergencyName")} /></Field>
              <Field label="Mobile number" htmlFor="pf-ephone"><input id="pf-ephone" className="field" inputMode="tel" value={f.emergencyPhone} onChange={set("emergencyPhone")} /></Field>
              <Field label="Relationship" htmlFor="pf-erel"><input id="pf-erel" className="field" value={f.emergencyRelation} onChange={set("emergencyRelation")} placeholder="e.g. Spouse" /></Field>
            </div>
          </fieldset>

          <fieldset className={section}>
            <legend className="px-1 text-xs font-bold uppercase tracking-[0.12em] text-blue">Discounts and HMO</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Senior citizen ID" htmlFor="pf-senior" hint="Applies the 20% discount and VAT exemption."><input id="pf-senior" className="field" value={f.seniorId} onChange={set("seniorId")} /></Field>
              <Field label="PWD ID" htmlFor="pf-pwd"><input id="pf-pwd" className="field" value={f.pwdId} onChange={set("pwdId")} /></Field>
              <Field label="HMO" htmlFor="pf-hmo">
                <input id="pf-hmo" className="field" list="pf-hmo-list" value={f.hmoProvider} onChange={set("hmoProvider")} placeholder="None" />
                <datalist id="pf-hmo-list">{HMOS.map((h) => <option key={h} value={h} />)}</datalist>
              </Field>
              <Field label="HMO member number" htmlFor="pf-hmono"><input id="pf-hmono" className="field" value={f.hmoMemberNo} onChange={set("hmoMemberNo")} /></Field>
            </div>
          </fieldset>
        </>
      ) : null}

      <Field label="Allergies" htmlFor="pf-allergies" hint="Shown on every screen for this patient. Leave blank if none known.">
        <input id="pf-allergies" className="field" value={f.allergies} onChange={set("allergies")} placeholder="e.g. Penicillin" />
      </Field>

      {error ? <ErrorNote message={error} /> : null}
      <div className="flex flex-wrap justify-end gap-2">
        {onCancel ? <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button> : null}
        <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? "Saving…" : patientId ? "Save changes" : "Register patient"}</button>
      </div>
    </form>
  );
}

/* ---------------- Triage ---------------- */

export function TriagePicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Triage level">
      {[1, 2, 3, 4, 5].map((n) => {
        const t = TRIAGE[n];
        const active = value === n;
        return (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(n)}
            className="rounded-xl border-2 px-1.5 py-2 text-center transition"
            style={{ borderColor: active ? t.color : "var(--color-line)", background: active ? t.soft : "white" }}
          >
            <span className="block text-lg font-bold" style={{ color: t.color }}>{n}</span>
            <span className="block text-[0.65rem] font-semibold leading-tight text-ink">{t.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ---------------- Start a visit ---------------- */

export function StartVisitForm({ patient, type, onStarted }: { patient: Pick<Patient, "id">; type: "ER" | "OPD"; onStarted: (e: Encounter) => void }) {
  const doctors = useDoctors();
  const [complaint, setComplaint] = useState("");
  const [triage, setTriage] = useState(3);
  const [doctorId, setDoctorId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { encounter } = await api<{ encounter: Encounter }>("/api/admin/hospital/encounters", {
        method: "POST",
        body: { patientId: patient.id, type, chiefComplaint: complaint, triageLevel: type === "ER" ? triage : undefined, doctorId: doctorId || undefined },
      });
      onStarted(encounter);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start the visit.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {type === "ER" ? (
        <div>
          <p className="label">Triage level</p>
          <TriagePicker value={triage} onChange={setTriage} />
        </div>
      ) : null}
      <Field label="Chief complaint" htmlFor="sv-complaint">
        <input id="sv-complaint" className="field" value={complaint} onChange={(e) => setComplaint(e.target.value)} required autoFocus placeholder={type === "ER" ? "e.g. Chest pain for 2 hours" : "e.g. Follow-up for high blood pressure"} />
      </Field>
      <Field label={type === "ER" ? "ER doctor (optional)" : "Clinic doctor"} htmlFor="sv-doctor">
        <DoctorSelect id="sv-doctor" value={doctorId} onChange={setDoctorId} doctors={type === "ER" ? doctors.filter((d) => d.departmentId === "dep-er").concat(doctors.filter((d) => d.departmentId !== "dep-er")) : doctors.filter((d) => d.departmentId !== "dep-er")} required={type === "OPD"} />
      </Field>
      {type === "ER" ? (
        <p className="flex items-center gap-2 rounded-xl bg-mist px-3 py-2 text-xs text-navy"><Icon name="shield" size={14} /> The ER fee is added to the bill. No deposit is asked before emergency treatment.</p>
      ) : (
        <p className="text-xs text-muted">The consultation fee is added to the bill automatically.</p>
      )}
      {error ? <ErrorNote message={error} /> : null}
      <button type="submit" className={`btn w-full ${type === "ER" ? "btn-er" : "btn-primary"}`} disabled={busy}>
        {busy ? "Saving…" : type === "ER" ? "Log ER arrival" : "Open clinic visit"}
      </button>
    </form>
  );
}

/* ---------------- Admit ---------------- */

/** Admit from an open ER or clinic visit (encounterId), or directly (patientId). */
export function AdmitForm({ encounterId, patientId, defaultDoctor = "", defaultDiagnosis = "", onDone }: { encounterId?: string; patientId?: string; defaultDoctor?: string; defaultDiagnosis?: string; onDone: (e: Encounter) => void }) {
  const doctors = useDoctors();
  const [bedId, setBedId] = useState("");
  const [doctorId, setDoctorId] = useState(defaultDoctor);
  const [diagnosis, setDiagnosis] = useState(defaultDiagnosis);
  const [complaint, setComplaint] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!bedId) return setError("Choose a bed.");
    setBusy(true);
    setError("");
    try {
      const { encounter } = encounterId
        ? await api<{ encounter: Encounter }>(`/api/admin/hospital/encounters/${encounterId}`, { method: "POST", body: { action: "admit", bedId, doctorId, diagnosis } })
        : await api<{ encounter: Encounter }>("/api/admin/hospital/admissions", { method: "POST", body: { patientId, bedId, doctorId, diagnosis, chiefComplaint: complaint } });
      onDone(encounter);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not admit.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <p className="label">Bed</p>
        <BedPicker value={bedId} onChange={setBedId} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Attending doctor" htmlFor="ad-doctor"><DoctorSelect id="ad-doctor" value={doctorId} onChange={setDoctorId} doctors={doctors} required /></Field>
        <Field label="Admitting diagnosis" htmlFor="ad-dx"><input id="ad-dx" className="field" value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} required /></Field>
        {!encounterId ? (
          <Field label="Reason for admission" htmlFor="ad-cc" className="sm:col-span-2"><input id="ad-cc" className="field" value={complaint} onChange={(e) => setComplaint(e.target.value)} placeholder="e.g. Scheduled caesarean section" /></Field>
        ) : null}
      </div>
      <ActionError message={error} encounterId={encounterId} />
      <button type="submit" className="btn btn-primary w-full" disabled={busy}>{busy ? "Admitting…" : "Admit patient"}</button>
    </form>
  );
}

/* ---------------- Transfer ---------------- */

export function TransferForm({ encounterId, currentBedId, onDone }: { encounterId: string; currentBedId: string | null; onDone: () => void }) {
  const [bedId, setBedId] = useState("");
  const [reason, setReason] = useState("");
  const { send, busy, error } = useVisitAction(encounterId, onDone);
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (bedId) void send("transfer", { bedId, reason });
      }}
    >
      <div>
        <p className="label">New bed</p>
        <BedPicker value={bedId} onChange={setBedId} excludeId={currentBedId} />
      </div>
      <Field label="Reason" htmlFor="tr-reason"><input id="tr-reason" className="field" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Stepped down from ICU" /></Field>
      <p className="text-xs text-muted">The old bed is marked for cleaning. Room and board is billed for each bed by the time spent in it.</p>
      <ActionError message={error} encounterId={encounterId} />
      <button type="submit" className="btn btn-primary w-full" disabled={!bedId || busy !== null}>{busy ? "Transferring…" : "Transfer patient"}</button>
    </form>
  );
}

/* ---------------- Discharge ---------------- */

export function DischargeForm({ encounterId, patientName, diagnosis, onDone }: { encounterId: string; patientName: string; diagnosis: string; onDone: () => void }) {
  const [condition, setCondition] = useState("Improved");
  const [notes, setNotes] = useState("");
  const [dx, setDx] = useState(diagnosis);
  const [confirm, setConfirm] = useState(false);
  const { send, busy, error } = useVisitAction(encounterId, onDone);
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!confirm) return setConfirm(true);
        void send("discharge", { condition, notes, diagnosis: dx });
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Condition on discharge" htmlFor="dc-cond">
          <select id="dc-cond" className="field" value={condition} onChange={(e) => { setCondition(e.target.value); setConfirm(false); }}>
            {CONDITIONS.map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Final diagnosis" htmlFor="dc-dx"><input id="dc-dx" className="field" value={dx} onChange={(e) => { setDx(e.target.value); setConfirm(false); }} /></Field>
      </div>
      <Field label="Discharge instructions" htmlFor="dc-notes">
        <textarea id="dc-notes" rows={3} className="field" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Medicines, follow-up date, warning signs" />
      </Field>
      <p className="flex items-start gap-2 rounded-xl bg-mist px-3 py-2 text-xs text-navy">
        <Icon name="info" size={14} className="mt-0.5 shrink-0" /> Billing must be cleared first: paid in full, covered by the HMO, or with a promissory note. No patient is held back for an unpaid bill.
      </p>
      <ActionError message={error} encounterId={encounterId} />
      <button type="submit" className={`btn w-full ${confirm ? "btn-er" : "btn-primary"}`} disabled={busy !== null}>
        {busy ? "Discharging…" : confirm ? `Confirm discharge of ${patientName}` : "Discharge patient"}
      </button>
    </form>
  );
}

/* ---------------- ER disposition ---------------- */

const DISPOSITIONS = [
  { value: "home", label: "Send home", hint: "Needs billing clearance." },
  { value: "transferred", label: "Transferred to another hospital", hint: "Never held up by billing." },
  { value: "hama", label: "Home against medical advice", hint: "Needs billing clearance. Note the waiver." },
] as const;

export function DispositionForm({ encounterId, onDone }: { encounterId: string; onDone: () => void }) {
  const [disposition, setDisposition] = useState<(typeof DISPOSITIONS)[number]["value"]>("home");
  const [notes, setNotes] = useState("");
  const { send, busy, error } = useVisitAction(encounterId, onDone);
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        void send("disposition", { disposition, notes });
      }}
    >
      <div className="space-y-2" role="radiogroup" aria-label="Disposition">
        {DISPOSITIONS.map((d) => (
          <button
            key={d.value}
            type="button"
            role="radio"
            aria-checked={disposition === d.value}
            onClick={() => setDisposition(d.value)}
            className={`flex w-full items-start gap-3 rounded-xl border-2 px-3.5 py-2.5 text-left transition ${disposition === d.value ? "border-navy bg-mist" : "border-line hover:border-sky"}`}
          >
            <span className={`mt-1 h-3 w-3 shrink-0 rounded-full border-2 ${disposition === d.value ? "border-navy bg-navy" : "border-line"}`} />
            <span>
              <span className="block text-sm font-semibold text-ink">{d.label}</span>
              <span className="block text-xs text-muted">{d.hint}</span>
            </span>
          </button>
        ))}
      </div>
      <Field label={disposition === "transferred" ? "Receiving hospital and reason" : "Notes"} htmlFor="dp-notes">
        <textarea id="dp-notes" rows={2} className="field" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </Field>
      <ActionError message={error} encounterId={encounterId} />
      <button type="submit" className="btn btn-primary w-full" disabled={busy !== null}>{busy ? "Saving…" : "Close ER visit"}</button>
    </form>
  );
}

