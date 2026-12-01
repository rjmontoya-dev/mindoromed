"use client";

// Billing's agent tab on a visit: the charge capture checker and PhilHealth / HMO claims prep.

import { useState } from "react";
import { api } from "@/lib/admin/client";
import type { ChargeCheck, ClaimPrep } from "@/lib/agents/hospital-types";
import { peso } from "@/lib/hospital/billing";
import { Icon } from "../../icons";
import { EngineTag, ErrorNote, Pill } from "../../ui";
import { useVisitAction, type Account } from "../shared";
import { Field, PesoInput, Section, SuccessNote, pesoInput } from "./common";

export function ChecksPanel({ account, onChanged }: { account: Account; onChanged: () => void }) {
  return (
    <div className="grid gap-5 *:min-w-0 xl:grid-cols-2">
      <ChargeChecker account={account} onChanged={onChanged} />
      <ClaimsPrep account={account} onChanged={onChanged} />
    </div>
  );
}

function ChargeChecker({ account, onChanged }: { account: Account; onChanged: () => void }) {
  const [check, setCheck] = useState<ChargeCheck | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<string[]>([]);
  const action = useVisitAction(account.encounter.id, onChanged);
  const open = account.encounter.status === "open" || account.encounter.status === "admitted";

  async function run() {
    setBusy(true);
    setError("");
    setDone([]);
    try {
      const r = await api<{ check: ChargeCheck }>("/api/admin/hospital/agents/charge-check", { method: "POST", body: { encounterId: account.encounter.id } });
      setCheck(r.check);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not run the check.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Section
      title="Charge capture checker"
      icon="list"
      actions={<button type="button" className="btn btn-primary min-h-9! py-1.5! text-sm" disabled={busy} onClick={() => void run()}><Icon name="sparkles" size={15} /> {busy ? "Checking…" : check ? "Check again" : "Run check"}</button>}
    >
      <p className="mb-3 text-sm text-muted">Compares doctor orders, lab work, medicines given and room days with what is on the bill. You decide what to post or remove.</p>
      {error && <ErrorNote message={error} />}
      {check && (
        <div className="space-y-3" role="status">
          <div className="flex items-start justify-between gap-3 rounded-xl bg-cloud p-3 text-sm text-navy">
            <p>{check.summary}</p>
            <EngineTag engine={check.engine} />
          </div>
          <p className="text-xs text-muted">Checked {check.checked.charges} charges · {check.checked.labs} lab order(s) · {check.checked.meds} medicine(s) given · {check.checked.roomDays} room day(s).</p>
          {check.findings.length === 0 ? (
            <SuccessNote>The bill matches the chart.</SuccessNote>
          ) : (
            <ul className="space-y-2">
              {check.findings.map((f, i) => {
                const key = `${f.kind}-${f.itemId ?? f.chargeId ?? i}-${i}`;
                const handled = done.includes(key);
                return (
                  <li key={key} className={`rounded-xl border p-3 text-sm ${f.severity === "warn" ? "border-[#f0de8a] bg-[#fffbea]" : "border-line"}`}>
                    <p className="flex flex-wrap items-center gap-2">
                      <Pill tone={f.kind === "missed" ? "amber" : f.kind === "duplicate" ? "red" : "blue"}>{f.kind === "missed" ? "Missing" : f.kind === "duplicate" ? "Doubled" : "Check"}</Pill>
                      <span className="text-ink">{f.text}</span>
                    </p>
                    {open && !handled && f.kind === "missed" && f.itemId && (
                      <button type="button" className="btn btn-ghost mt-2 min-h-0 px-3 py-1.5 text-xs" disabled={action.busy !== null}
                        onClick={async () => { if (await action.send("charge", { itemId: f.itemId, qty: f.qty ?? 1 })) setDone((d) => [...d, key]); }}>
                        <Icon name="plus" size={13} /> Post this charge
                      </button>
                    )}
                    {open && !handled && f.kind === "duplicate" && f.chargeId && (
                      <button type="button" className="btn btn-ghost mt-2 min-h-0 px-3 py-1.5 text-xs text-er" disabled={action.busy !== null}
                        onClick={async () => { if (await action.send("voidCharge", { chargeId: f.chargeId, reason: "Charge checker: doubled or cancelled item" })) setDone((d) => [...d, key]); }}>
                        <Icon name="trash" size={13} /> Remove this charge
                      </button>
                    )}
                    {handled && <p className="mt-1 text-xs font-semibold text-ok">Done.</p>}
                  </li>
                );
              })}
            </ul>
          )}
          {action.error && <ErrorNote message={action.error} />}
        </div>
      )}
    </Section>
  );
}

function ClaimsPrep({ account, onChanged }: { account: Account; onChanged: () => void }) {
  const [f, setF] = useState({ pin: "", memberType: "member", memberName: "" });
  const [res, setRes] = useState<{ prep: ClaimPrep; draftId: string } | null>(null);
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [applied, setApplied] = useState(false);
  const [loaSent, setLoaSent] = useState(false);
  const action = useVisitAction(account.encounter.id, onChanged);
  const hasPhic = account.loas.some((l) => l.provider === "PhilHealth" && l.status === "approved");

  async function prepare() {
    setBusy("prepare");
    setError("");
    try {
      const r = await api<{ prep: ClaimPrep; draftId: string }>("/api/admin/hospital/agents/claims", { method: "POST", body: { encounterId: account.encounter.id, ...f } });
      setRes(r);
      setAmount(pesoInput(r.prep.philhealth.deduction));
      setApplied(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not prepare the claim.");
    } finally {
      setBusy("");
    }
  }

  async function apply() {
    if (!res) return;
    setBusy("apply");
    setError("");
    try {
      await api("/api/admin/hospital/agents/claims", { method: "POST", body: { action: "apply", encounterId: account.encounter.id, draftId: res.draftId, amount } });
      setApplied(true);
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not apply the deduction.");
    } finally {
      setBusy("");
    }
  }

  return (
    <Section title="PhilHealth and HMO claims prep" icon="shield">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="PhilHealth ID number (PIN)" htmlFor="ph-pin" hint="12 digits, as on the member's ID">
          <input id="ph-pin" className="field font-mono" inputMode="numeric" value={f.pin} onChange={(e) => setF({ ...f, pin: e.target.value })} placeholder="00-000000000-0" />
        </Field>
        <Field label="The patient is" htmlFor="ph-type">
          <select id="ph-type" className="field" value={f.memberType} onChange={(e) => setF({ ...f, memberType: e.target.value })}>
            <option value="member">The member</option>
            <option value="dependent">A dependent</option>
          </select>
        </Field>
        {f.memberType === "dependent" && (
          <div className="sm:col-span-2">
            <Field label="Member's name" htmlFor="ph-member"><input id="ph-member" className="field" value={f.memberName} onChange={(e) => setF({ ...f, memberName: e.target.value })} /></Field>
          </div>
        )}
      </div>
      <button type="button" className="btn btn-primary mt-3 text-sm" disabled={busy !== ""} onClick={() => void prepare()}>
        <Icon name="sparkles" size={15} /> {busy === "prepare" ? "Preparing…" : res ? "Prepare again" : "Prepare claim"}
      </button>
      {error && <div className="mt-3"><ErrorNote message={error} /></div>}

      {res && (
        <div className="mt-4 space-y-4 text-sm" role="status">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bold text-ink">PhilHealth claim fields</h3>
            <EngineTag engine={res.prep.engine} />
          </div>
          <dl className="divide-y divide-line rounded-xl border border-line">
            {res.prep.philhealth.fields.map((x) => (
              <div key={x.label} className="flex flex-wrap items-start justify-between gap-2 px-3 py-2">
                <dt className="text-muted">{x.label}</dt>
                <dd className={`max-w-[60%] text-right ${x.ok ? "text-ink" : "font-semibold text-[#7a5600]"}`}>{x.ok ? "" : "⚠ "}{x.value}</dd>
              </div>
            ))}
          </dl>

          <div className="rounded-xl border border-line p-3">
            <p className="flex flex-wrap items-center gap-2 font-semibold text-ink">PhilHealth deduction <Pill tone="amber">Sample amount</Pill></p>
            <p className="mt-1 text-xs text-muted">{res.prep.philhealth.caseRateLabel || "No sample rate for this diagnosis."} {res.prep.philhealth.caseRateAmount ? `(${peso(res.prep.philhealth.caseRateAmount)})` : ""}. Not a PhilHealth rate; enter the amount from the current circular.</p>
            {hasPhic || applied ? (
              <div className="mt-2"><SuccessNote>The PhilHealth deduction is on the bill.</SuccessNote></div>
            ) : (
              <div className="mt-2 flex flex-wrap items-end gap-2">
                <div className="w-44"><Field label="Amount to deduct" htmlFor="ph-amt"><PesoInput id="ph-amt" value={amount} onChange={setAmount} /></Field></div>
                <button type="button" className="btn btn-primary text-sm" disabled={busy !== "" || !amount.trim()} onClick={() => void apply()}>{busy === "apply" ? "Applying…" : "Apply to the bill"}</button>
              </div>
            )}
          </div>

          <div>
            <h3 className="mb-1 font-bold text-ink">Documents still needed</h3>
            <ul className="list-disc space-y-1 pl-5 text-ink">{res.prep.missingDocs.map((d) => <li key={d}>{d}</li>)}</ul>
          </div>

          {res.prep.hmo && (
            <div>
              <h3 className="mb-1 font-bold text-ink">{res.prep.hmo.provider} letter of authorization request</h3>
              <pre className="whitespace-pre-wrap rounded-xl bg-cloud p-3 font-sans text-xs leading-relaxed text-ink">{res.prep.hmo.letter}</pre>
              {loaSent ? (
                <div className="mt-2"><SuccessNote>Request recorded. Track it in the HMO tab.</SuccessNote></div>
              ) : res.prep.hmo.requestAmount > 0 ? (
                <button type="button" className="btn btn-ghost mt-2 text-sm" disabled={action.busy !== null}
                  onClick={async () => {
                    const h = res.prep.hmo!;
                    if (await action.send("loaRequest", { provider: h.provider, memberNo: h.memberNo, requestedAmount: pesoInput(h.requestAmount), notes: "Drafted by the claims prep agent" })) setLoaSent(true);
                  }}>
                  Record LOA request for {peso(res.prep.hmo.requestAmount)}
                </button>
              ) : null}
              {action.error && <div className="mt-2"><ErrorNote message={action.error} /></div>}
            </div>
          )}

          {res.prep.notes.length > 0 && <ul className="space-y-1 text-xs text-muted">{res.prep.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
        </div>
      )}
    </Section>
  );
}
