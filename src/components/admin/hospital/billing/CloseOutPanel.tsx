"use client";

import Link from "next/link";
import { useState } from "react";
import { peso } from "@/lib/hospital/billing";
import { Icon } from "../../icons";
import { ErrorNote, Pill } from "../../ui";
import { useVisitAction, when, type Account } from "../shared";
import { Field, Section, SuccessNote, type Perms } from "./common";

const CONDITIONS = ["Recovered", "Improved", "Unchanged", "Against medical advice"];
const DISPOSITION_LABEL: Record<string, string> = { admitted: "Admitted", home: "Sent home", transferred: "Transferred to another hospital", hama: "Went home against medical advice" };

export function CloseOutPanel({ account, perms, onChanged }: { account: Account; perms: Perms; onChanged: () => void }) {
  const { encounter: e, soa } = account;
  const finished = e.status === "discharged" || e.status === "closed" || e.status === "cancelled";

  return (
    <div className="space-y-5">
      <Clearance account={account} />
      {finished ? (
        <Section title="Visit closed" icon="door">
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <Item label="Ended">{e.endedAt ? when(e.endedAt) : "—"}</Item>
            {e.type === "INPATIENT" && <Item label="Condition on discharge">{e.dischargeCondition || "—"}</Item>}
            {e.erDisposition && <Item label="ER outcome">{DISPOSITION_LABEL[e.erDisposition] ?? e.erDisposition}</Item>}
            <Item label="Final diagnosis">{e.diagnosis || "—"}</Item>
            {e.dischargeNotes && <div className="sm:col-span-2"><Item label="Notes">{e.dischargeNotes}</Item></div>}
          </dl>
          {soa.balance > 0 && <p className="mt-4 text-sm text-er">Still owed after closing: {peso(soa.balance)}. The cashier can still receive payments on this bill.</p>}
        </Section>
      ) : e.status === "admitted" ? (
        perms.admissions ? <DischargeForm account={account} onChanged={onChanged} /> : <Note>Discharge is done by the admitting desk or nurse station once billing has cleared the account.</Note>
      ) : e.type === "OPD" ? (
        perms.patients || perms.billing ? <CloseClinic account={account} onChanged={onChanged} /> : <Note>The clinic desk closes this visit once it is paid.</Note>
      ) : e.type === "ER" ? (
        perms.er ? <ErOutcome account={account} onChanged={onChanged} /> : <Note>The ER desk records where the patient goes next.</Note>
      ) : null}
    </div>
  );
}

function Clearance({ account }: { account: Account }) {
  const { soa } = account;
  const missing: string[] = [];
  if (!soa.cleared) {
    const uncovered = soa.balance - soa.promissory;
    missing.push(`${peso(uncovered)} is not yet paid or covered by a promissory note.`);
    if (soa.hmoPending > 0) missing.push(`An HMO approval for ${peso(soa.hmoPending)} is still pending; recording it may lower the balance.`);
  }
  return (
    <div className={`flex items-start gap-3 rounded-2xl border p-4 ${soa.cleared ? "border-[#bfe8d8] bg-[#e3f6ef]" : "border-[#f0de8a] bg-[#fff5d6]"}`}>
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${soa.cleared ? "bg-ok text-white" : "bg-gold text-ink"}`}>
        <Icon name={soa.cleared ? "check" : "alert"} size={18} />
      </span>
      <div className="text-sm">
        <p className="font-bold text-ink">{soa.cleared ? "Billing clearance: cleared" : "Billing clearance: not yet"}</p>
        {soa.cleared ? (
          <p className="text-muted">{soa.balance > 0 ? `${peso(soa.balance)} is covered by a promissory note.` : "Nothing is owed."} The patient can go home.</p>
        ) : (
          <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[#7a5600]">{missing.map((m) => <li key={m}>{m}</li>)}</ul>
        )}
        {!soa.cleared && <p className="mt-2 text-xs text-muted">Record a payment or a promissory note on the Payments tab. A transfer to another hospital never waits for billing.</p>}
      </div>
    </div>
  );
}

function DischargeForm({ account, onChanged }: { account: Account; onChanged: () => void }) {
  const { send, busy, error } = useVisitAction(account.encounter.id, onChanged);
  const [condition, setCondition] = useState("Improved");
  const [diagnosis, setDiagnosis] = useState(account.encounter.diagnosis);
  const [notes, setNotes] = useState("");
  const [confirming, setConfirming] = useState(false);
  return (
    <Section title="Discharge" icon="door">
      <form
        className="grid gap-4 md:grid-cols-2"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!confirming) {
            setConfirming(true);
            return;
          }
          await send("discharge", { condition, diagnosis, notes });
          setConfirming(false);
        }}
      >
        <Field label="Condition on discharge" htmlFor="dc-cond">
          <select id="dc-cond" className="field" value={condition} onChange={(e) => setCondition(e.target.value)}>
            {CONDITIONS.map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Final diagnosis" htmlFor="dc-dx"><input id="dc-dx" className="field" value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} /></Field>
        <div className="md:col-span-2">
          <Field label="Instructions for home" htmlFor="dc-notes"><textarea id="dc-notes" rows={3} className="field" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Medicines, follow-up date, warning signs to watch for" /></Field>
        </div>
        <div className="space-y-3 md:col-span-2">
          {error && <ErrorNote message={error} />}
          {confirming ? (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#f0de8a] bg-[#fff7d1] p-3 text-sm text-[#7a5600]">
              <span className="flex-1">Discharge {account.patient.firstName} {account.patient.lastName}? Bed {account.bedCode ?? ""} will be marked for cleaning.</span>
              <button type="submit" className="btn btn-primary !min-h-10" disabled={busy !== null}>{busy ? "Discharging…" : "Yes, discharge"}</button>
              <button type="button" className="btn btn-ghost !min-h-10" disabled={busy !== null} onClick={() => setConfirming(false)}>Cancel</button>
            </div>
          ) : (
            <button type="submit" className="btn btn-primary" disabled={busy !== null}>Discharge patient</button>
          )}
        </div>
      </form>
    </Section>
  );
}

function CloseClinic({ account, onChanged }: { account: Account; onChanged: () => void }) {
  const { send, busy, error } = useVisitAction(account.encounter.id, onChanged);
  return (
    <Section title="Close clinic visit" icon="door">
      <p className="mb-3 text-sm text-muted">Closes the visit once it is paid or covered. No more charges can be added after this.</p>
      {error && <div className="mb-3"><ErrorNote message={error} /></div>}
      <button type="button" className="btn btn-primary" disabled={busy !== null} onClick={() => void send("close")}>{busy ? "Closing…" : "Close visit"}</button>
    </Section>
  );
}

function ErOutcome({ account, onChanged }: { account: Account; onChanged: () => void }) {
  const { send, busy, error } = useVisitAction(account.encounter.id, onChanged);
  const [notes, setNotes] = useState("");
  const [done, setDone] = useState("");
  const [armHama, setArmHama] = useState(false);
  async function go(disposition: "home" | "hama" | "transferred") {
    const r = await send("disposition", { disposition, notes });
    if (r) setDone(DISPOSITION_LABEL[disposition]);
  }
  return (
    <Section title="ER outcome" icon="siren">
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted">To admit this patient, use the</span>
        <Link href="/admin/er" className="font-semibold text-blue hover:underline">ER board</Link>
        <span className="text-muted">and pick a bed.</span>
      </div>
      <Field label="Notes (optional)" htmlFor="er-notes"><input id="er-notes" className="field" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. receiving hospital, take-home medicines" /></Field>
      {error && <div className="mt-3"><ErrorNote message={error} /></div>}
      {done && <div className="mt-3"><SuccessNote>{done}.</SuccessNote></div>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="btn btn-primary" disabled={busy !== null} onClick={() => void go("home")}>Send home</button>
        <button type="button" className="btn btn-ghost" disabled={busy !== null} onClick={() => { if (armHama) { setArmHama(false); void go("hama"); } else setArmHama(true); }}>{armHama ? "Confirm: home against advice" : "Home against advice"}</button>
        <button type="button" className="btn btn-er" disabled={busy !== null} onClick={() => void go("transferred")}>Transfer to another hospital</button>
      </div>
      <p className="mt-3 text-xs text-muted">Sending home needs billing clearance. <Pill tone="red">Transfers never wait for billing.</Pill></p>
    </Section>
  );
}

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wider text-muted">{label}</dt>
      <dd className="mt-0.5 text-ink">{children}</dd>
    </div>
  );
}

function Note({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl bg-mist px-4 py-3 text-sm text-navy">{children}</p>;
}
