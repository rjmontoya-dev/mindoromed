"use client";

import { useState } from "react";
import { ACCEPTED_HMO_NAMES } from "@/lib/hmoNames";
import { peso } from "@/lib/hospital/billing";
import type { Loa, LoaStatus } from "@/lib/hospital/types";
import { ErrorNote, EmptyState, Pill, type Tone } from "../../ui";
import { Money, useVisitAction, when, type Account } from "../shared";
import { Field, PesoInput, Section, SuccessNote, pesoInput, type Perms } from "./common";

export const LOA_TONE: Record<LoaStatus, Tone> = { requested: "amber", approved: "green", denied: "red", cancelled: "neutral" };
export const LOA_LABEL: Record<LoaStatus, string> = { requested: "Waiting for HMO", approved: "Approved", denied: "Denied", cancelled: "Cancelled" };
const KNOWN_HMOS = ACCEPTED_HMO_NAMES;

export function HmoPanel({ account, perms, onChanged }: { account: Account; perms: Perms; onChanged: () => void }) {
  const open = account.encounter.status === "open" || account.encounter.status === "admitted";
  const editable = open && perms.billing;
  const approved = account.loas.filter((l) => l.status === "approved").reduce((t, l) => t + l.approvedAmount, 0);

  return (
    <div className="space-y-5">
      <Section
        title="Letters of authorization"
        icon="shield"
        actions={<span className="text-sm text-muted">Approved <Money value={approved} strong /> · covering <Money value={account.soa.hmoCovered} strong /></span>}
      >
        {account.loas.length === 0 ? (
          <EmptyState icon="shield" title="No HMO requests on this visit" text={account.patient.hmoProvider ? `${account.patient.hmoProvider} member. Request a letter of authorization below.` : "The patient has no HMO on file."} />
        ) : (
          <ul className="space-y-3">
            {account.loas.map((l) => <LoaRow key={l.id} loa={l} encounterId={account.encounter.id} editable={editable} onChanged={onChanged} />)}
          </ul>
        )}
      </Section>

      {editable ? <RequestForm account={account} onChanged={onChanged} /> : (
        <p className="rounded-xl bg-mist px-4 py-3 text-sm text-navy">{open ? "Only the billing office can request or record HMO approvals." : "This bill is closed."}</p>
      )}
    </div>
  );
}

function LoaRow({ loa, encounterId, editable, onChanged }: { loa: Loa; encounterId: string; editable: boolean; onChanged: () => void }) {
  const { send, busy, error } = useVisitAction(encounterId, onChanged);
  const [mode, setMode] = useState<"none" | "approve" | "deny">("none");
  const [armCancel, setArmCancel] = useState(false);
  const [amount, setAmount] = useState(pesoInput(loa.requestedAmount));
  const [loaNo, setLoaNo] = useState("");
  const [notes, setNotes] = useState("");

  async function decide(status: "approved" | "denied" | "cancelled") {
    const r = await send("loaDecide", { loaId: loa.id, status, approvedAmount: amount, loaNo, notes });
    if (r) setMode("none");
  }

  return (
    <li className="rounded-2xl border border-line p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="flex flex-wrap items-center gap-2 font-bold text-ink">
            {loa.provider} <Pill tone={LOA_TONE[loa.status]} dot>{LOA_LABEL[loa.status]}</Pill>
          </p>
          <p className="mt-1 text-xs text-muted">
            Member {loa.memberNo || "—"} {loa.loaNo ? <>· LOA <span className="font-mono">{loa.loaNo}</span></> : null} · requested {when(loa.requestedAt)} by {loa.createdBy}
            {loa.decidedAt ? ` · decided ${when(loa.decidedAt)}` : ""}
          </p>
          {loa.notes && <p className="mt-1 text-sm text-ink">{loa.notes}</p>}
        </div>
        <div className="text-right text-sm">
          <p className="text-muted">Requested <span className="font-semibold tabular-nums text-ink">{peso(loa.requestedAmount)}</span></p>
          {loa.status === "approved" && <p className="text-muted">Approved <span className="font-bold tabular-nums text-ok">{peso(loa.approvedAmount)}</span></p>}
        </div>
      </div>

      {editable && (loa.status === "requested" || loa.status === "approved") && mode === "none" && (
        <div className="mt-3 flex flex-wrap gap-2">
          {loa.status === "requested" && (
            <>
              <button type="button" className="btn btn-primary min-h-0 px-3 py-1.5 text-xs" onClick={() => setMode("approve")}>Record approval</button>
              <button type="button" className="btn btn-ghost min-h-0 px-3 py-1.5 text-xs" onClick={() => setMode("deny")}>Record denial</button>
            </>
          )}
          <button type="button" className="rounded-lg px-3 py-1.5 text-xs font-semibold text-er hover:bg-er-soft" disabled={busy !== null} onClick={() => { if (armCancel) { setArmCancel(false); void decide("cancelled"); } else setArmCancel(true); }}>
            {armCancel ? `Confirm: cancel the ${loa.provider} request` : "Cancel request"}
          </button>
        </div>
      )}

      {mode === "approve" && (
        <form className="mt-3 grid gap-3 rounded-xl bg-cloud p-3 sm:grid-cols-[1fr_1fr_auto]" onSubmit={(e) => { e.preventDefault(); void decide("approved"); }}>
          <Field label="Approved amount" htmlFor={`amt-${loa.id}`}><PesoInput id={`amt-${loa.id}`} value={amount} onChange={setAmount} /></Field>
          <Field label="LOA number from the HMO" htmlFor={`no-${loa.id}`}><input id={`no-${loa.id}`} className="field" value={loaNo} onChange={(e) => setLoaNo(e.target.value)} /></Field>
          <div className="flex items-end gap-2">
            <button type="submit" className="btn btn-primary" disabled={busy !== null || !loaNo.trim()}>{busy ? "Saving…" : "Save"}</button>
            <button type="button" className="btn btn-ghost" onClick={() => setMode("none")}>Back</button>
          </div>
        </form>
      )}
      {mode === "deny" && (
        <form className="mt-3 grid gap-3 rounded-xl bg-cloud p-3 sm:grid-cols-[1fr_auto]" onSubmit={(e) => { e.preventDefault(); void decide("denied"); }}>
          <Field label="Reason the HMO gave" htmlFor={`why-${loa.id}`}><input id={`why-${loa.id}`} className="field" value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
          <div className="flex items-end gap-2">
            <button type="submit" className="btn btn-er" disabled={busy !== null}>{busy ? "Saving…" : "Record denial"}</button>
            <button type="button" className="btn btn-ghost" onClick={() => setMode("none")}>Back</button>
          </div>
        </form>
      )}
      {error && <div className="mt-3"><ErrorNote message={error} /></div>}
    </li>
  );
}

function RequestForm({ account, onChanged }: { account: Account; onChanged: () => void }) {
  const { patient, soa } = account;
  const { send, busy, error } = useVisitAction(account.encounter.id, onChanged);
  const [provider, setProvider] = useState(patient.hmoProvider);
  const [memberNo, setMemberNo] = useState(patient.hmoMemberNo);
  const [amount, setAmount] = useState(pesoInput(soa.netOfDiscount - soa.hmoCovered - soa.hmoPending));
  const [notes, setNotes] = useState("");
  const [done, setDone] = useState("");

  return (
    <Section title="Request a letter of authorization" icon="plus">
      <form
        className="grid gap-4 md:grid-cols-2"
        onSubmit={async (e) => {
          e.preventDefault();
          const r = await send("loaRequest", { provider, memberNo, requestedAmount: amount, notes });
          if (r) {
            setDone(`Request sent to ${provider}. Record the approval here when the HMO replies.`);
            setNotes("");
          }
        }}
      >
        <Field label="HMO" htmlFor="loa-provider">
          <input id="loa-provider" list="hmo-names" className="field" value={provider} onChange={(e) => setProvider(e.target.value)} />
          <datalist id="hmo-names">{KNOWN_HMOS.map((h) => <option key={h} value={h} />)}</datalist>
        </Field>
        <Field label="Member number" htmlFor="loa-member"><input id="loa-member" className="field" value={memberNo} onChange={(e) => setMemberNo(e.target.value)} /></Field>
        <Field label="Amount to request" htmlFor="loa-amount" hint="Prefilled with what is not yet covered."><PesoInput id="loa-amount" value={amount} onChange={setAmount} /></Field>
        <Field label="Notes for the HMO (optional)" htmlFor="loa-notes"><input id="loa-notes" className="field" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. diagnosis, procedure done" /></Field>
        <div className="md:col-span-2 space-y-3">
          {error && <ErrorNote message={error} />}
          {done && <SuccessNote>{done}</SuccessNote>}
          <button type="submit" className="btn btn-primary" disabled={busy !== null || !provider.trim()}>{busy ? "Sending…" : "Request LOA"}</button>
        </div>
      </form>
    </Section>
  );
}
