// Entry points for the five hospital-side agents: registration helper, discharge packet, charge
// capture checker, PhilHealth/HMO claims prep and cashier close-out. Each one gathers what it needs
// from the hospital tables, runs Claude when ANTHROPIC_API_KEY is set (rules otherwise, or when the
// call fails), and records a row in the agent run history.

import "server-only";
import { recordRun, short } from "../admin/server";
import { logAction, mutate, newId, readDb } from "../db";
import { time12 } from "../format";
import { HospitalError } from "../hospital/actions";
import { age, billableDays, fullName, METHOD_LABEL, peso } from "../hospital/billing";
import { getChart, savePacketDraft } from "../hospital/clinical";
import type { DischargePacket } from "../hospital/clinical-types";
import { getAccount, manilaDate } from "../hospital/queries";
import { getEncounterRow, getPatientRow, insertLoa, listPriceItems } from "../hospital/store";
import { mapRows, sql, tx } from "../sqlite";
import type { Payment, PaymentMethod } from "../hospital/types";
import type { AgentName, AgentRun, Day } from "../types";
import { claudeChargeSummary, claudeClaimsText, claudeCloseOutText, claudeDischarge, claudeReadId } from "./hospital-claude";
import {
  computeChargeCheck, computeClaims, computeCloseOut, findLikelyDuplicates, missingFields, parseIdText, rulesChargeSummary, rulesCloseOutExplanation,
  rulesDischarge, rulesRegistration, type DischargeCtx, type PatientLite,
} from "./hospital-rules";
import type { ChargeCheck, ClaimPrep, CloseOut, RegistrationResult } from "./hospital-types";
import type { Engine, Lang } from "./types";

export * from "./hospital-types";

const live = () => !!process.env.ANTHROPIC_API_KEY;

async function withFallback<T>(label: string, viaClaude: () => Promise<T>, viaRules: () => T): Promise<T> {
  if (!live()) return viaRules();
  try {
    return await viaClaude();
  } catch (err) {
    console.error(`[agents] ${label} fell back to rules:`, err instanceof Error ? err.message : err);
    return viaRules();
  }
}

function logRun(run: Omit<AgentRun, "id" | "at">): AgentRun {
  return mutate((db) => recordRun(db, run));
}

/** Marks an earlier run approved (for example when the doctor signs the packet it drafted). */
export function approveRun(runId: string, status: AgentRun["status"] = "approved") {
  if (!runId) return;
  mutate((db) => {
    const r = db.agentRuns.find((x) => x.id === runId);
    if (r) r.status = status;
  });
}

/* ================================================================== */
/* 2. Registration helper (Admitting)                                   */
/* ================================================================== */

export type IdImage = { data: string; mediaType: "image/jpeg" | "image/png" | "image/webp" };

export async function registrationHelper(input: { idText?: string; image?: IdImage; phone?: string }, actor: string): Promise<RegistrationResult> {
  const idText = (input.idText ?? "").slice(0, 3000);
  const patients = mapRows<PatientLite>(sql().prepare("SELECT id, hospital_no, last_name, first_name, middle_name, birth_date, phone FROM patients").all());
  let result: RegistrationResult;
  if (input.image || idText.trim()) {
    result = await withFallback(
      "registration",
      async () => {
        const read = await claudeReadId({ image: input.image, text: idText });
        return { ...read, missing: missingFields(read.fields), duplicates: [], engine: "claude" as Engine };
      },
      () => rulesRegistration(idText, patients, !!input.image),
    );
  } else {
    result = { fields: {}, idType: "", missing: [], notes: [], duplicates: [], engine: "rules" };
  }
  // The duplicate check always runs in code, on the fields read plus anything the clerk already typed.
  result.duplicates = findLikelyDuplicates({ ...result.fields, phone: input.phone }, patients);
  const filled = Object.values(result.fields).filter(Boolean).length;
  logRun({
    agent: "registration",
    title: "Read an ID for registration",
    input: `${input.image ? "ID photo (not saved)" : "Typed ID text"} · by ${actor}`,
    output: short(`Filled ${filled} field(s)${result.idType ? ` from a ${result.idType}` : ""}. ${result.duplicates.length ? `Possible existing record(s): ${result.duplicates.map((d) => `${d.hospitalNo} (${d.level})`).join(", ")}.` : "No existing record matched."}`, 300),
    status: "info",
    engine: result.engine,
  });
  return result;
}

/** Sample ID text for the demo (fictional people). "returning" closely matches a sample patient record. */
export function sampleIdText(kind: "new" | "returning"): string {
  if (kind === "returning") {
    const p = sql().prepare("SELECT last_name, first_name, middle_name, birth_date, address FROM patients WHERE sample = 1 AND birth_date <> '' ORDER BY hospital_no LIMIT 1").get() as
      | { last_name: string; first_name: string; middle_name: string; birth_date: string; address: string }
      | undefined;
    if (p) {
      const [y, m, d] = p.birth_date.split("-");
      // Same person typed the way a different ID prints it: no space in the surname, middle initial only.
      return [
        "SAMPLE ONLY - NOT A REAL ID",
        "SENIOR CITIZEN ID (OSCA)",
        `${p.last_name.replace(/\s+/g, "").toUpperCase()}, ${p.first_name.toUpperCase()} ${p.middle_name.charAt(0)}.`,
        `Date of Birth: ${m}/${d}/${y}`,
        `Address: ${p.address}`,
        "OSCA ID No: SAMPLE-0001",
      ].join("\n");
    }
  }
  return [
    "SAMPLE ONLY - NOT A REAL ID",
    "Apelyido/Last Name",
    "SANTIAGO",
    "Mga Pangalan/Given Names",
    "MARIA LUISA",
    "Gitnang Apelyido/Middle Name",
    "REYES",
    "Petsa ng Kapanganakan/Date of Birth",
    "MARCH 14, 1988",
    "Kasarian/Sex: F",
    "Tirahan/Address",
    "Bayanan II, Calapan City, Oriental Mindoro",
  ].join("\n");
}

/* ================================================================== */
/* 3. Discharge packet (Doctor / Nurse)                                 */
/* ================================================================== */

const DAY_INDEX: Record<Day, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

function nextClinic(doctorId: string, minDays = 7): { date: string; label: string } {
  const doc = readDb().doctors.find((d) => d.id === doctorId);
  const start = new Date(`${manilaDate()}T12:00:00+08:00`);
  for (let i = minDays; i < minDays + 14; i++) {
    const day = new Date(start.getTime() + i * 86_400_000);
    const wd = new Date(day.toLocaleString("en-US", { timeZone: "Asia/Manila" })).getDay();
    const slot = doc?.schedule.find((s) => DAY_INDEX[s.day] === wd);
    if (slot || !doc?.schedule.length) {
      return { date: day.toLocaleDateString("en-CA", { timeZone: "Asia/Manila" }), label: slot ? `${time12(slot.start)}–${time12(slot.end)}` : "" };
    }
  }
  const fallback = new Date(start.getTime() + minDays * 86_400_000);
  return { date: fallback.toLocaleDateString("en-CA", { timeZone: "Asia/Manila" }), label: "" };
}

function dischargeContext(encounterId: string, lang: Lang): DischargeCtx {
  const enc = getEncounterRow(encounterId);
  if (!enc) throw new HospitalError("Visit not found.", 404);
  const p = getPatientRow(enc.patientId)!;
  const chart = getChart(encounterId);
  const order = chart.orders.find((o) => o.kind === "discharge" && o.status !== "cancelled");
  const doctor = readDb().doctors.find((d) => d.id === enc.doctorId);
  const clinic = nextClinic(enc.doctorId);
  const v = chart.vitals[0];
  const medCount = new Map<string, DischargeCtx["meds"][number]>();
  for (const m of [...chart.meds].reverse()) {
    const cur = medCount.get(m.drug);
    if (cur) cur.times++;
    else medCount.set(m.drug, { drug: m.drug, route: m.route, dose: m.dose, times: 1 });
  }
  return {
    lang,
    patientFirstName: p.firstName,
    age: age(p.birthDate),
    sex: p.sex,
    allergies: p.allergies,
    admittedAt: enc.admittedAt ?? enc.startedAt,
    today: manilaDate(),
    chiefComplaint: enc.chiefComplaint,
    diagnosis: enc.diagnosis,
    condition: order?.details.condition ?? "",
    orderNotes: order?.details.notes ?? "",
    attending: { name: doctor?.name ?? "", specialty: doctor?.specialty ?? "", room: doctor?.room ?? "", nextClinic: clinic.date, nextClinicLabel: clinic.label },
    lastVitals: v ? [v.bpSys ? `BP ${v.bpSys}/${v.bpDia}` : "", v.hr ? `HR ${v.hr}` : "", v.rr ? `RR ${v.rr}` : "", v.temp ? `T ${v.temp}°C` : "", v.spo2 ? `SpO2 ${v.spo2}%` : ""].filter(Boolean).join(", ") : "",
    labs: chart.orders
      .filter((o) => o.kind === "lab" && o.status === "released")
      .map((o) => ({ test: o.details.test ?? o.testCode, flags: o.result?.values?.filter((x) => x.flag).map((x) => ({ label: x.label, flag: x.flag as "H" | "L" })) ?? [], text: o.result?.text ?? "" })),
    meds: [...medCount.values()],
    notes: chart.notes.slice(0, 5).map((n) => n.text.slice(0, 200)),
  };
}

/** Drafts the packet and saves it as an unsigned draft. Only the doctor's signature makes it final. */
export async function draftDischargePacket(encounterId: string, lang: Lang, actor: string): Promise<DischargePacket> {
  const ctx = dischargeContext(encounterId, lang);
  const draft = await withFallback("discharge packet", () => claudeDischarge(ctx), () => rulesDischarge(ctx));
  const enc = getEncounterRow(encounterId)!;
  const run = logRun({
    agent: "discharge",
    title: `Drafted a discharge packet (${lang === "fil" ? "Filipino" : "English"})`,
    input: `${enc.encNo} · requested by ${actor}`,
    output: short(`Draft with ${draft.homeMeds.length} take-home medicine(s), ${draft.warningSigns.length} warning signs, follow-up ${draft.followUpDate}. Waiting for the doctor's signature.`, 300),
    status: "pending",
    engine: draft.engine,
  });
  const packet = savePacketDraft(encounterId, draft, draft.engine, actor, run.id);
  mutate((db) => {
    const r = db.agentRuns.find((x) => x.id === run.id);
    if (r) r.refId = packet.id;
  });
  return packet;
}

/* ================================================================== */
/* 4. Charge capture checker (Billing)                                  */
/* ================================================================== */

export async function chargeCheck(encounterId: string, actor: string): Promise<ChargeCheck> {
  const acc = getAccount(encounterId);
  if (!acc) throw new HospitalError("Visit not found.", 404);
  const chart = getChart(encounterId);
  const e = acc.encounter;
  const priceByCode = new Map(listPriceItems().map((i) => [i.code, { id: i.id, name: i.name, price: i.price }]));
  const roomDays = acc.soa.lines.filter((l) => l.category === "room").reduce((t, l) => t + l.qty, 0);
  const expected = e.admittedAt ? billableDays(e.admittedAt, e.endedAt ?? new Date().toISOString()) : 0;
  const core = computeChargeCheck({
    type: e.type, cameThroughEr: e.triageLevel !== null, attendingId: e.doctorId, charges: acc.charges, orders: chart.orders, meds: chart.meds,
    roomDays, expectedRoomDays: expected, hasBed: acc.moves.length > 0, priceByCode,
  });
  const summary = await withFallback("charge check", () => claudeChargeSummary(core), () => rulesChargeSummary(core));
  const result: ChargeCheck = { ...core, summary, engine: live() && summary !== rulesChargeSummary(core) ? "claude" : "rules" };
  logRun({
    agent: "charge-check",
    title: "Checked charges against the chart",
    input: `${e.encNo} · by ${actor}`,
    output: short(`${result.findings.length} finding(s). ${rulesChargeSummary(core)}`, 300),
    status: "info",
    engine: result.engine,
  });
  return result;
}

/* ================================================================== */
/* 5. PhilHealth and HMO claims prep (Billing)                          */
/* ================================================================== */

export type ClaimInput = { pin: string; memberType: "member" | "dependent" | ""; memberName: string };

export async function claimsPrep(encounterId: string, input: ClaimInput, actor: string): Promise<{ prep: ClaimPrep; draftId: string }> {
  const acc = getAccount(encounterId);
  if (!acc) throw new HospitalError("Visit not found.", 404);
  const chart = getChart(encounterId);
  const e = acc.encounter;
  const dischargeOrder = chart.orders.find((o) => o.kind === "discharge" && o.status !== "cancelled");
  const phic = acc.loas.filter((l) => l.provider === "PhilHealth" && l.status === "approved").reduce((t, l) => t + l.approvedAmount, 0);
  const otherHmo = acc.loas.filter((l) => l.provider !== "PhilHealth" && (l.status === "approved" || l.status === "requested")).reduce((t, l) => t + (l.status === "approved" ? l.approvedAmount : l.requestedAmount), 0);
  const core = computeClaims({
    patientName: fullName(acc.patient), sex: acc.patient.sex, birthDate: acc.patient.birthDate, hospitalNo: acc.patient.hospitalNo, encNo: e.encNo,
    admittedAt: e.admittedAt, dischargeDate: e.endedAt ?? dischargeOrder?.orderedAt ?? "", discharged: !!e.endedAt, diagnosis: e.diagnosis, doctorName: acc.doctorName,
    pin: input.pin.slice(0, 20), memberType: input.memberType, memberName: input.memberName.slice(0, 80),
    packetSigned: chart.packet?.status === "signed", labsPending: chart.orders.filter((o) => o.kind === "lab" && (o.status === "ordered" || o.status === "received")).length,
    discountType: e.discountType, soa: acc.soa, philhealthApplied: phic, hmoProvider: acc.patient.hmoProvider, hmoMemberNo: acc.patient.hmoMemberNo, hmoPendingOrApproved: otherHmo,
  });
  let engine: Engine = "rules";
  const prep: ClaimPrep = { ...core, engine };
  if (live()) {
    try {
      const t = await claudeClaimsText(core, { patientName: fullName(acc.patient), diagnosis: e.diagnosis });
      if (prep.hmo && t.letter.trim()) prep.hmo = { ...prep.hmo, letter: t.letter.trim() };
      prep.notes = [...t.notes, ...core.notes.filter((n) => /SAMPLE|sample/.test(n))];
      engine = "claude";
    } catch (err) {
      console.error("[agents] claims prep fell back to rules:", err instanceof Error ? err.message : err);
    }
  }
  prep.engine = engine;
  const draftId = newId("clm");
  const run = logRun({
    agent: "claims",
    title: "Prepared the PhilHealth claim and HMO request",
    input: `${e.encNo} · by ${actor}`,
    output: short(`PhilHealth deduction ready: ${peso(prep.philhealth.deduction)} (sample case rate). ${prep.missingDocs.length} document(s) to collect.${prep.hmo ? ` LOA request to ${prep.hmo.provider} for ${peso(prep.hmo.requestAmount)} drafted.` : ""}`, 300),
    status: "pending",
    engine,
    refId: draftId,
  });
  sql()
    .prepare("INSERT INTO claim_drafts (id, encounter_id, data, engine, created_at, created_by, run_id) VALUES (?,?,?,?,?,?,?)")
    .run(draftId, encounterId, JSON.stringify({ input, prep }), engine, new Date().toISOString(), actor, run.id);
  return { prep, draftId };
}

/** Puts the PhilHealth deduction on the bill (as an approved coverage line), after billing checks the amount. */
export function applyPhilhealth(encounterId: string, draftId: string, amount: number, actor: string) {
  return tx(() => {
    const enc = getEncounterRow(encounterId);
    if (!enc) throw new HospitalError("Visit not found.", 404);
    if (enc.status !== "open" && enc.status !== "admitted") throw new HospitalError("This bill is closed.", 409);
    const row = sql().prepare("SELECT data, applied_at, run_id FROM claim_drafts WHERE id = ? AND encounter_id = ?").get(draftId, encounterId) as { data: string; applied_at: string | null; run_id: string } | undefined;
    if (!row) throw new HospitalError("Prepare the claim first.", 404);
    if (row.applied_at) throw new HospitalError("This deduction is already applied.", 409);
    const already = sql().prepare("SELECT 1 AS ok FROM loas WHERE encounter_id = ? AND provider = 'PhilHealth' AND status = 'approved'").get(encounterId);
    if (already) throw new HospitalError("A PhilHealth deduction is already on this bill.", 409);
    if (!Number.isInteger(amount) || amount <= 0) throw new HospitalError("Enter the PhilHealth amount.");
    const acc = getAccount(encounterId)!;
    if (amount > acc.soa.netOfDiscount - acc.soa.hmoCovered) throw new HospitalError("The deduction is more than what is still owed.");
    const data = JSON.parse(row.data) as { input: ClaimInput };
    const now = new Date().toISOString();
    insertLoa({
      encounterId, provider: "PhilHealth", memberNo: data.input.pin, loaNo: "", status: "approved", requestedAmount: amount, approvedAmount: amount,
      requestedAt: now, decidedAt: now, notes: "PhilHealth case-rate deduction. Demo: sample amount, not an official rate.", createdBy: actor,
    });
    sql().prepare("UPDATE claim_drafts SET applied_at = ?, applied_by = ? WHERE id = ?").run(now, actor, draftId);
    logAction(actor, `Applied a PhilHealth deduction of ${peso(amount)}`, enc.encNo);
    approveRun(row.run_id);
  });
}

/* ================================================================== */
/* 6. Cashier close-out reconciler (Cashier)                            */
/* ================================================================== */

function startOfManilaDay() {
  return new Date(`${manilaDate()}T00:00:00+08:00`).toISOString();
}

/** Shift start: the cashier's last close today, or the start of the day. */
export function shiftStart(cashier: string): string {
  const last = sql().prepare("SELECT max(ended_at) AS t FROM shift_closes WHERE cashier = ?").get(cashier) as { t: string | null };
  const day = startOfManilaDay();
  return last.t && last.t > day ? last.t : day;
}

function paymentsBetween(from: string, to: string, cashier?: string): Payment[] {
  const rows = cashier
    ? sql().prepare("SELECT * FROM payments WHERE received_at > ? AND received_at <= ? AND received_by = ? ORDER BY received_at").all(from, to, cashier)
    : sql().prepare("SELECT * FROM payments WHERE received_at > ? AND received_at <= ? ORDER BY received_at").all(from, to);
  return mapRows<Payment>(rows, ["voided"]);
}

/** What the receipts say the drawer should hold right now (no agent call, no log). */
export function shiftExpected(cashier: string) {
  const startedAt = shiftStart(cashier);
  const endedAt = new Date().toISOString();
  const payments = paymentsBetween(startedAt, endedAt, cashier);
  const methods = Object.keys(METHOD_LABEL) as PaymentMethod[];
  const expected = Object.fromEntries(methods.map((m) => [m, payments.filter((p) => !p.voided && p.method === m).reduce((t, p) => t + p.amount, 0)])) as Record<PaymentMethod, number>;
  const closes = sql().prepare("SELECT id, started_at, ended_at, difference, engine, closed_at FROM shift_closes WHERE cashier = ? ORDER BY closed_at DESC LIMIT 5").all(cashier);
  return { startedAt, payments, expected, closes };
}

export async function closeShift(cashier: string, counted: Record<PaymentMethod, number>, note: string): Promise<CloseOut> {
  const startedAt = shiftStart(cashier);
  const endedAt = new Date().toISOString();
  const core = computeCloseOut({ cashier, startedAt, endedAt, payments: paymentsBetween(startedAt, endedAt, cashier), allReceipts: paymentsBetween(startedAt, endedAt), counted, issued: new Set((sql().prepare("SELECT receipt_no FROM payments").all() as { receipt_no: string }[]).map((r) => r.receipt_no)) });
  const fallback = rulesCloseOutExplanation(core);
  const explanation = await withFallback("close-out", () => claudeCloseOutText(core), () => fallback);
  const result: CloseOut = { ...core, explanation, engine: live() && explanation !== fallback ? "claude" : "rules" };
  sql()
    .prepare("INSERT INTO shift_closes (id, cashier, started_at, ended_at, data, difference, engine, closed_at) VALUES (?,?,?,?,?,?,?,?)")
    .run(newId("shift"), cashier, startedAt, endedAt, JSON.stringify({ ...result, note: note.slice(0, 500) }), result.difference, result.engine, endedAt);
  logAction(cashier, `Closed the cashier shift: ${core.receipts.count} receipt(s), difference ${peso(core.difference)}`, "Cashier");
  logRun({
    agent: "close-out",
    title: "Reconciled a cashier shift",
    input: `${cashier} · ${core.receipts.count} receipt(s)`,
    output: short(`${core.difference === 0 ? "Count matches." : `Difference ${peso(core.difference)}.`} ${core.flags.filter((f) => f.level === "warn").map((f) => f.text).join(" ")}`, 300),
    status: "info",
    engine: result.engine,
  });
  return result;
}

export const HOSPITAL_AGENT_NAMES: AgentName[] = ["registration", "discharge", "charge-check", "claims", "close-out"];
export { parseIdText };
