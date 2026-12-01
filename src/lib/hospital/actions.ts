// Commands for the hospital module. Each one validates, writes inside one transaction and
// leaves a line in the activity log. Errors are thrown as HospitalError with an HTTP status.

import "server-only";
import { logAction, readDb } from "../db";
import { tx } from "../sqlite";
import type { RoomStatus } from "../types";
import { DISCOUNT_LABEL, METHOD_LABEL, fullName, peso } from "./billing";
import { completeOrders } from "./clinical";
import { getAccount, findDuplicates } from "./queries";
import {
  closeOpenMove, getBedRow, getEncounterRow, getPatientRow, getPriceItem, insertBedMove, insertCharge, insertEncounter, insertLoa, insertPatient,
  insertPayment, insertPromissory, newEncounterNo, newHospitalNo, setBed, updateEncounterRow, updatePatientRow,
} from "./store";
import { sql } from "../sqlite";
import type { DiscountType, Encounter, ErDisposition, Loa, Patient, PatientInput, PaymentMethod } from "./types";

export class HospitalError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

const now = () => new Date().toISOString();
const text = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");

function must<T>(value: T | null | undefined, message: string, status = 404): T {
  if (value === null || value === undefined) throw new HospitalError(message, status);
  return value;
}

function label(p: Patient) {
  return `${fullName(p)} (${p.hospitalNo})`;
}

function activeEncounter(patientId: string): Encounter | null {
  const row = sql().prepare("SELECT id FROM encounters WHERE patient_id = ? AND status IN ('open','admitted') LIMIT 1").get(patientId) as { id: string } | undefined;
  return row ? getEncounterRow(row.id) : null;
}

function doctorExists(id: string) {
  return !id || readDb().doctors.some((d) => d.id === id);
}

/* ---------------- Patients ---------------- */

export function cleanPatientInput(b: Record<string, unknown>): PatientInput {
  const input: PatientInput = {
    lastName: text(b.lastName, 60), firstName: text(b.firstName, 60), middleName: text(b.middleName, 60),
    sex: b.sex === "M" ? "M" : "F", birthDate: text(b.birthDate, 10), civilStatus: text(b.civilStatus, 20),
    phone: text(b.phone, 30), address: text(b.address, 200),
    emergencyName: text(b.emergencyName, 80), emergencyPhone: text(b.emergencyPhone, 30), emergencyRelation: text(b.emergencyRelation, 30),
    seniorId: text(b.seniorId, 40), pwdId: text(b.pwdId, 40), hmoProvider: text(b.hmoProvider, 60), hmoMemberNo: text(b.hmoMemberNo, 40),
    allergies: text(b.allergies, 300),
  };
  if (input.lastName.length < 1 || input.firstName.length < 1) throw new HospitalError("Enter the patient's last and first name.");
  if (b.sex !== "M" && b.sex !== "F") throw new HospitalError("Choose the patient's sex.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.birthDate) || Number.isNaN(Date.parse(input.birthDate))) throw new HospitalError("Enter a valid birth date.");
  if (input.birthDate > new Date().toISOString().slice(0, 10)) throw new HospitalError("The birth date cannot be in the future.");
  if (input.hmoProvider && !input.hmoMemberNo) throw new HospitalError("Enter the HMO member number, or clear the HMO provider.");
  return input;
}

export function registerPatient(input: PatientInput, actor: string, opts: { force?: boolean } = {}): { patient?: Patient; duplicates?: Patient[] } {
  return tx(() => {
    if (!opts.force) {
      const duplicates = findDuplicates(input);
      if (duplicates.length) return { duplicates };
    }
    const patient = insertPatient({ ...input, hospitalNo: newHospitalNo(), createdAt: now(), createdBy: actor, sample: false });
    logAction(actor, "Registered a new patient", label(patient));
    return { patient };
  });
}

export function updatePatient(id: string, input: PatientInput, actor: string) {
  return tx(() => {
    const p = must(getPatientRow(id), "Patient not found.");
    updatePatientRow(id, input);
    logAction(actor, "Updated patient details", label(p));
    return getPatientRow(id)!;
  });
}

/* ---------------- Visits ---------------- */

function autoCharge(encounterId: string, code: string, actor: string, doctorId = "") {
  const item = sql().prepare("SELECT id FROM price_items WHERE code = ? AND active = 1").get(code) as { id: string } | undefined;
  if (!item) return;
  const i = getPriceItem(item.id)!;
  insertCharge({ encounterId, itemId: i.id, description: i.name, category: i.category, qty: 1, unitPrice: i.price, amount: i.price, vatable: i.vatable, doctorId, chargedAt: now(), chargedBy: actor });
}

export function startVisit(
  patientId: string,
  v: { type: "ER" | "OPD"; chiefComplaint: string; triageLevel?: number | null; doctorId?: string },
  actor: string,
): Encounter {
  return tx(() => {
    const p = must(getPatientRow(patientId), "Patient not found.");
    const active = activeEncounter(patientId);
    if (active) throw new HospitalError(`This patient already has an open visit (${active.encNo}). Close or discharge it first.`, 409);
    if (v.type === "ER" && !(v.triageLevel && v.triageLevel >= 1 && v.triageLevel <= 5)) throw new HospitalError("Choose a triage level from 1 to 5.");
    if (!text(v.chiefComplaint)) throw new HospitalError("Enter the chief complaint.");
    if (v.type === "OPD" && !v.doctorId) throw new HospitalError("Choose the doctor for this clinic visit.");
    if (!doctorExists(v.doctorId ?? "")) throw new HospitalError("Unknown doctor.");
    const enc = insertEncounter({
      encNo: newEncounterNo(v.type), patientId, type: v.type, status: "open", startedAt: now(), admittedAt: null, endedAt: null,
      doctorId: v.doctorId ?? "", chiefComplaint: text(v.chiefComplaint, 200), triageLevel: v.type === "ER" ? v.triageLevel ?? null : null,
      erDisposition: "", diagnosis: "", bedId: null, discountType: p.seniorId ? "senior" : p.pwdId ? "pwd" : "none",
      discountIdNo: p.seniorId || p.pwdId, dischargeCondition: "", dischargeNotes: "", createdBy: actor, sample: false,
    });
    if (v.type === "ER") autoCharge(enc.id, "ER-FEE", actor);
    else autoCharge(enc.id, "OPD-CONSULT", actor, v.doctorId);
    logAction(actor, v.type === "ER" ? `Logged an ER arrival (triage ${v.triageLevel})` : "Opened a clinic visit", `${label(p)} · ${enc.encNo}`);
    return enc;
  });
}

export function updateVisit(encounterId: string, v: { triageLevel?: number; doctorId?: string; diagnosis?: string; chiefComplaint?: string }, actor: string) {
  return tx(() => {
    const enc = must(getEncounterRow(encounterId), "Visit not found.");
    if (enc.status !== "open" && enc.status !== "admitted") throw new HospitalError("This visit is already closed.", 409);
    const patch: Partial<Encounter> = {};
    if (v.triageLevel !== undefined) {
      if (enc.type !== "ER" || v.triageLevel < 1 || v.triageLevel > 5) throw new HospitalError("Triage level applies to ER visits, from 1 to 5.");
      patch.triageLevel = v.triageLevel;
    }
    if (v.doctorId !== undefined) {
      if (!doctorExists(v.doctorId)) throw new HospitalError("Unknown doctor.");
      patch.doctorId = v.doctorId;
    }
    if (v.diagnosis !== undefined) patch.diagnosis = text(v.diagnosis, 200);
    if (v.chiefComplaint !== undefined) patch.chiefComplaint = text(v.chiefComplaint, 200);
    updateEncounterRow(encounterId, patch);
    logAction(actor, "Updated visit details", enc.encNo);
    return getEncounterRow(encounterId)!;
  });
}

/* ---------------- Admission, transfer, discharge ---------------- */

function takeBed(bedId: string, encounterId: string, actor: string, reason: string) {
  const bed = must(getBedRow(bedId), "Bed not found.");
  if (bed.encounterId || bed.status === "occupied") throw new HospitalError(`Bed ${bed.code} is already occupied.`, 409);
  if (bed.status === "maintenance") throw new HospitalError(`Bed ${bed.code} is under maintenance.`, 409);
  if (bed.status === "cleaning") throw new HospitalError(`Bed ${bed.code} is still being cleaned. Mark it available first.`, 409);
  const at = now();
  setBed(bedId, { status: "occupied", encounterId, note: "", at, by: actor });
  insertBedMove({ encounterId, bedId, fromAt: at, toAt: null, reason });
  return bed;
}

function releaseBed(bedId: string | null, actor: string, note: string) {
  if (!bedId) return;
  setBed(bedId, { status: "cleaning", encounterId: null, note, at: now(), by: actor });
}

export function admit(
  a: { encounterId?: string; patientId?: string; bedId: string; doctorId: string; diagnosis: string; chiefComplaint?: string },
  actor: string,
): Encounter {
  return tx(() => {
    if (!a.doctorId || !doctorExists(a.doctorId)) throw new HospitalError("Choose the attending doctor.");
    if (!text(a.diagnosis)) throw new HospitalError("Enter the admitting diagnosis.");
    let enc: Encounter;
    if (a.encounterId) {
      enc = must(getEncounterRow(a.encounterId), "Visit not found.");
      if (enc.status !== "open" || enc.type === "INPATIENT") throw new HospitalError("Only an open ER or clinic visit can be admitted.", 409);
    } else {
      const p = must(getPatientRow(a.patientId ?? ""), "Patient not found.");
      const active = activeEncounter(p.id);
      if (active) throw new HospitalError(`This patient already has an open visit (${active.encNo}). Admit from that visit instead.`, 409);
      enc = insertEncounter({
        encNo: newEncounterNo("INPATIENT"), patientId: p.id, type: "INPATIENT", status: "open", startedAt: now(), admittedAt: null, endedAt: null,
        doctorId: a.doctorId, chiefComplaint: text(a.chiefComplaint ?? "", 200) || text(a.diagnosis), triageLevel: null, erDisposition: "",
        diagnosis: "", bedId: null, discountType: p.seniorId ? "senior" : p.pwdId ? "pwd" : "none", discountIdNo: p.seniorId || p.pwdId,
        dischargeCondition: "", dischargeNotes: "", createdBy: actor, sample: false,
      });
    }
    const bed = takeBed(a.bedId, enc.id, actor, "Admission");
    updateEncounterRow(enc.id, {
      type: "INPATIENT", status: "admitted", admittedAt: now(), bedId: bed.id, doctorId: a.doctorId, diagnosis: text(a.diagnosis, 200),
      erDisposition: enc.type === "ER" ? "admitted" : enc.erDisposition,
    });
    completeOrders(enc.id, "admit", actor);
    const p = getPatientRow(enc.patientId)!;
    logAction(actor, `Admitted to ${bed.type} ${bed.code}`, `${label(p)} · ${enc.encNo}`);
    return getEncounterRow(enc.id)!;
  });
}

export function transfer(encounterId: string, bedId: string, reason: string, actor: string) {
  return tx(() => {
    const enc = must(getEncounterRow(encounterId), "Visit not found.");
    if (enc.status !== "admitted") throw new HospitalError("Only admitted patients can be transferred.", 409);
    if (enc.bedId === bedId) throw new HospitalError("The patient is already in that bed.");
    const at = now();
    closeOpenMove(enc.id, at);
    const old = enc.bedId ? getBedRow(enc.bedId) : null;
    releaseBed(enc.bedId, actor, "Cleaning after transfer");
    const bed = takeBed(bedId, enc.id, actor, text(reason, 120) || "Transfer");
    updateEncounterRow(enc.id, { bedId: bed.id });
    const p = getPatientRow(enc.patientId)!;
    logAction(actor, `Transferred from ${old?.code ?? "?"} to ${bed.code}`, `${label(p)} · ${enc.encNo}`);
    return getEncounterRow(enc.id)!;
  });
}

function requireCleared(encounterId: string, what: string) {
  const acc = getAccount(encounterId)!;
  if (!acc.soa.cleared) {
    throw new HospitalError(
      `${what} needs billing clearance: ${peso(acc.soa.balance)} is still owed. Record a payment or a promissory note first. Patients are never held back for unpaid bills; a promissory note lets them go home.`,
      409,
    );
  }
  return acc;
}

export function erDisposition(encounterId: string, disposition: Exclude<ErDisposition, "" | "admitted">, notes: string, actor: string) {
  return tx(() => {
    const enc = must(getEncounterRow(encounterId), "Visit not found.");
    if (enc.type !== "ER" || enc.status !== "open") throw new HospitalError("This ER visit is already closed.", 409);
    // A transfer to another hospital is never held up by billing.
    if (disposition !== "transferred") requireCleared(enc.id, "Sending the patient home");
    updateEncounterRow(enc.id, { status: "closed", erDisposition: disposition, endedAt: now(), dischargeNotes: text(notes, 500) });
    const p = getPatientRow(enc.patientId)!;
    const words = { home: "Sent home from the ER", transferred: "Transferred to another hospital", hama: "Went home against medical advice" };
    logAction(actor, words[disposition], `${label(p)} · ${enc.encNo}`);
    return getEncounterRow(enc.id)!;
  });
}

export function closeClinicVisit(encounterId: string, actor: string) {
  return tx(() => {
    const enc = must(getEncounterRow(encounterId), "Visit not found.");
    if (enc.type !== "OPD" || enc.status !== "open") throw new HospitalError("This clinic visit is already closed.", 409);
    requireCleared(enc.id, "Closing the visit");
    updateEncounterRow(enc.id, { status: "closed", endedAt: now() });
    const p = getPatientRow(enc.patientId)!;
    logAction(actor, "Closed a clinic visit", `${label(p)} · ${enc.encNo}`);
    return getEncounterRow(enc.id)!;
  });
}

export function discharge(encounterId: string, d: { condition: string; notes: string; diagnosis?: string }, actor: string) {
  return tx(() => {
    const enc = must(getEncounterRow(encounterId), "Visit not found.");
    if (enc.status !== "admitted") throw new HospitalError("Only admitted patients can be discharged.", 409);
    if (!text(d.condition)) throw new HospitalError("Choose the condition on discharge.");
    if (d.diagnosis !== undefined && text(d.diagnosis)) updateEncounterRow(enc.id, { diagnosis: text(d.diagnosis, 200) });
    const at = now();
    // Room and board is counted up to now, so check the balance after closing the stay.
    updateEncounterRow(enc.id, { endedAt: at });
    closeOpenMove(enc.id, at);
    requireCleared(enc.id, "Discharge");
    releaseBed(enc.bedId, actor, "Cleaning after discharge");
    updateEncounterRow(enc.id, { status: "discharged", bedId: null, dischargeCondition: text(d.condition, 60), dischargeNotes: text(d.notes, 1000) });
    completeOrders(enc.id, "discharge", actor);
    const p = getPatientRow(enc.patientId)!;
    logAction(actor, "Discharged the patient", `${label(p)} · ${enc.encNo}`);
    return getEncounterRow(enc.id)!;
  });
}

/* ---------------- Charges ---------------- */

function openForCharges(encounterId: string) {
  const enc = must(getEncounterRow(encounterId), "Visit not found.");
  if (enc.status !== "open" && enc.status !== "admitted") throw new HospitalError("This bill is closed. Charges can no longer be added or removed.", 409);
  return enc;
}

export function addCharge(encounterId: string, c: { itemId: string; qty: number; doctorId?: string }, actor: string) {
  return tx(() => {
    const enc = openForCharges(encounterId);
    const item = must(getPriceItem(c.itemId), "Item not found in the price list.");
    if (!item.active) throw new HospitalError("This item is no longer offered.");
    const qty = Math.round(Number(c.qty));
    if (!Number.isFinite(qty) || qty < 1 || qty > 999) throw new HospitalError("Quantity must be between 1 and 999.");
    const doctorId = c.doctorId ?? "";
    if (item.category === "pf" && !doctorId) throw new HospitalError("Choose the doctor for this professional fee.");
    if (!doctorExists(doctorId)) throw new HospitalError("Unknown doctor.");
    const charge = insertCharge({
      encounterId, itemId: item.id, description: item.name, category: item.category, qty, unitPrice: item.price, amount: qty * item.price,
      vatable: item.vatable, doctorId, chargedAt: now(), chargedBy: actor,
    });
    logAction(actor, `Charged ${qty} × ${item.name} (${peso(charge.amount)})`, enc.encNo);
    return charge;
  });
}

export function voidCharge(chargeId: string, reason: string, actor: string) {
  return tx(() => {
    const row = must(sql().prepare("SELECT encounter_id, description, amount, voided FROM charges WHERE id = ?").get(chargeId) as { encounter_id: string; description: string; amount: number; voided: number } | undefined, "Charge not found.");
    if (row.voided) throw new HospitalError("This charge is already removed.", 409);
    const enc = openForCharges(row.encounter_id);
    if (!text(reason)) throw new HospitalError("Give a reason for removing the charge.");
    sql().prepare("UPDATE charges SET voided = 1, void_reason = ?, voided_by = ? WHERE id = ?").run(text(reason, 200), actor, chargeId);
    logAction(actor, `Removed charge: ${row.description} (${peso(row.amount)}). Reason: ${text(reason, 120)}`, enc.encNo);
  });
}

/* ---------------- Discounts and HMO ---------------- */

export function setDiscount(encounterId: string, type: DiscountType, idNo: string, actor: string) {
  return tx(() => {
    const enc = openForCharges(encounterId);
    if (!["none", "senior", "pwd"].includes(type)) throw new HospitalError("Unknown discount.");
    if (type !== "none" && !text(idNo)) throw new HospitalError(`Enter the ${type === "senior" ? "senior citizen" : "PWD"} ID number.`);
    updateEncounterRow(enc.id, { discountType: type, discountIdNo: type === "none" ? "" : text(idNo, 40) });
    logAction(actor, `Set discount: ${DISCOUNT_LABEL[type]}`, enc.encNo);
  });
}

export function requestLoa(encounterId: string, l: { provider: string; memberNo: string; requestedAmount: number; notes: string }, actor: string): Loa {
  return tx(() => {
    const enc = openForCharges(encounterId);
    if (!text(l.provider)) throw new HospitalError("Choose the HMO.");
    if (!Number.isInteger(l.requestedAmount) || l.requestedAmount <= 0) throw new HospitalError("Enter the amount to request.");
    const loa = insertLoa({
      encounterId, provider: text(l.provider, 60), memberNo: text(l.memberNo, 40), loaNo: "", status: "requested",
      requestedAmount: l.requestedAmount, approvedAmount: 0, requestedAt: now(), decidedAt: null, notes: text(l.notes, 300), createdBy: actor,
    });
    logAction(actor, `Requested a letter of authorization from ${loa.provider} for ${peso(loa.requestedAmount)}`, enc.encNo);
    return loa;
  });
}

export function decideLoa(loaId: string, d: { status: "approved" | "denied" | "cancelled"; approvedAmount?: number; loaNo?: string; notes?: string }, actor: string) {
  return tx(() => {
    const row = must(sql().prepare("SELECT * FROM loas WHERE id = ?").get(loaId) as { encounter_id: string; provider: string; status: string; notes: string } | undefined, "Letter of authorization not found.");
    if (row.status !== "requested" && !(row.status === "approved" && d.status === "cancelled")) throw new HospitalError("This request has already been decided.", 409);
    const enc = openForCharges(row.encounter_id);
    let approved = 0;
    if (d.status === "approved") {
      approved = Number(d.approvedAmount);
      if (!Number.isInteger(approved) || approved <= 0) throw new HospitalError("Enter the approved amount.");
      if (!text(d.loaNo)) throw new HospitalError("Enter the LOA number from the HMO.");
    }
    sql()
      .prepare("UPDATE loas SET status = ?, approved_amount = ?, loa_no = COALESCE(NULLIF(?, ''), loa_no), decided_at = ?, notes = ? WHERE id = ?")
      .run(d.status, approved, text(d.loaNo, 40), now(), text(d.notes, 300) || row.notes, loaId);
    const words = { approved: `${row.provider} approved ${peso(approved)}`, denied: `${row.provider} denied the request`, cancelled: `Cancelled the ${row.provider} request` };
    logAction(actor, words[d.status], enc.encNo);
  });
}

/* ---------------- Payments and promissory notes ---------------- */

export function recordPayment(encounterId: string, p: { amount: number; method: PaymentMethod; reference: string; payer: string }, actor: string) {
  return tx(() => {
    const enc = must(getEncounterRow(encounterId), "Visit not found.");
    if (enc.status === "cancelled") throw new HospitalError("This visit was cancelled.", 409);
    if (!Number.isInteger(p.amount) || p.amount <= 0) throw new HospitalError("Enter the amount received.");
    if (!(p.method in METHOD_LABEL)) throw new HospitalError("Choose how the patient paid.");
    if (p.method !== "cash" && !text(p.reference)) throw new HospitalError("Enter the reference or approval number for non-cash payments.");
    const acc = getAccount(encounterId)!;
    if (acc.soa.balance <= 0) throw new HospitalError("Nothing is owed on this bill.", 409);
    if (p.amount > acc.soa.balance) throw new HospitalError(`The amount is more than the balance of ${peso(acc.soa.balance)}. Give change for the difference.`);
    const payment = insertPayment({ encounterId, amount: p.amount, method: p.method, reference: text(p.reference, 60), payer: text(p.payer, 80), receivedAt: now(), receivedBy: actor });
    if (p.amount >= acc.soa.balance) sql().prepare("UPDATE promissory_notes SET status = 'settled' WHERE encounter_id = ? AND status = 'open'").run(encounterId);
    logAction(actor, `Received ${peso(p.amount)} by ${METHOD_LABEL[p.method].toLowerCase()} (receipt ${payment.receiptNo})`, enc.encNo);
    return payment;
  });
}

export function voidPayment(paymentId: string, reason: string, actor: string) {
  return tx(() => {
    const row = must(sql().prepare("SELECT encounter_id, receipt_no, amount, voided FROM payments WHERE id = ?").get(paymentId) as { encounter_id: string; receipt_no: string; amount: number; voided: number } | undefined, "Payment not found.");
    if (row.voided) throw new HospitalError("This receipt is already cancelled.", 409);
    if (!text(reason)) throw new HospitalError("Give a reason for cancelling the receipt.");
    sql().prepare("UPDATE payments SET voided = 1, void_reason = ? WHERE id = ?").run(text(reason, 200), paymentId);
    const enc = getEncounterRow(row.encounter_id)!;
    logAction(actor, `Cancelled receipt ${row.receipt_no} (${peso(row.amount)}). Reason: ${text(reason, 120)}`, enc.encNo);
  });
}

export function addPromissoryNote(encounterId: string, n: { amount: number; dueDate: string; guarantorName: string; guarantorPhone: string; guarantorRelation: string }, actor: string) {
  return tx(() => {
    const enc = must(getEncounterRow(encounterId), "Visit not found.");
    const acc = getAccount(encounterId)!;
    if (acc.soa.balance <= 0) throw new HospitalError("Nothing is owed on this bill.", 409);
    if (!Number.isInteger(n.amount) || n.amount <= 0 || n.amount > acc.soa.balance) throw new HospitalError(`The amount must be more than zero and at most the balance of ${peso(acc.soa.balance)}.`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(n.dueDate) || n.dueDate <= new Date().toISOString().slice(0, 10)) throw new HospitalError("Choose a due date after today.");
    if (!text(n.guarantorName)) throw new HospitalError("Enter the name of the person signing the note.");
    const note = insertPromissory({
      encounterId, amount: n.amount, dueDate: n.dueDate, guarantorName: text(n.guarantorName, 80), guarantorPhone: text(n.guarantorPhone, 30),
      guarantorRelation: text(n.guarantorRelation, 30), createdAt: now(), createdBy: actor, status: "open",
    });
    logAction(actor, `Accepted a promissory note for ${peso(n.amount)}, due ${n.dueDate}`, enc.encNo);
    return note;
  });
}

/* ---------------- Beds ---------------- */

const MANUAL: RoomStatus[] = ["available", "cleaning", "reserved", "maintenance"];

export function setBedStatus(bedId: string, status: RoomStatus | undefined, note: string | undefined, actor: string) {
  return tx(() => {
    const bed = must(getBedRow(bedId), "Bed not found.");
    if (status !== undefined) {
      if (bed.encounterId) throw new HospitalError(`Bed ${bed.code} has a patient. Transfer or discharge the patient to change it.`, 409);
      if (!MANUAL.includes(status)) throw new HospitalError("A bed becomes occupied only by admitting a patient to it.");
    }
    setBed(bedId, { status: status ?? bed.status, note: note !== undefined ? text(note, 140) : undefined, at: now(), by: actor });
    logAction(actor, status && status !== bed.status ? `Changed bed status: ${bed.status} → ${status}` : "Updated bed note", `Bed ${bed.code}`);
    return getBedRow(bedId)!;
  });
}
