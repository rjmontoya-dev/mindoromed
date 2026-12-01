// Clinical chart commands and reads: vital signs, notes, medicines given, doctor orders (lab, admit,
// discharge), lab results and the discharge packet. Every write runs in one transaction and leaves a
// line in the activity log, like actions.ts.

import "server-only";
import { logAction, newId, readDb } from "../db";
import { mapRow, mapRows, nextNumber, sql, tx } from "../sqlite";
import { HospitalError } from "./actions";
import { fullName } from "./billing";
import { getEncounterRow, getPatientRow, getPriceItem, insertCharge } from "./store";
import {
  CBC_FIELDS, cbcRange, flagFor,
  type Chart, type ClinicalNote, type DischargePacket, type HomeMed, type LabResult, type MedGiven, type NoteKind, type Order, type OrderKind, type Vitals,
} from "./clinical-types";
import type { Encounter, Patient } from "./types";

const now = () => new Date().toISOString();
const text = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");

function must<T>(value: T | null | undefined, message: string, status = 404): T {
  if (value === null || value === undefined) throw new HospitalError(message, status);
  return value;
}

function openEncounter(id: string): Encounter {
  const enc = must(getEncounterRow(id), "Visit not found.");
  if (enc.status !== "open" && enc.status !== "admitted") throw new HospitalError("This visit is already closed. The chart is read-only.", 409);
  return enc;
}

function label(enc: Encounter) {
  const p = getPatientRow(enc.patientId);
  return p ? `${fullName(p)} (${p.hospitalNo}) · ${enc.encNo}` : enc.encNo;
}

/* ---------------- Row mapping ---------------- */

function toOrder(r: unknown): Order {
  const o = mapRow<Omit<Order, "details" | "result"> & { details: string; result: string }>(r);
  return { ...o, details: safeJson(o.details, {}), result: o.result ? safeJson<LabResult | null>(o.result, null) : null };
}

function toPacket(r: unknown): DischargePacket {
  const p = mapRow<Omit<DischargePacket, "homeMeds" | "instructions" | "warningSigns"> & { homeMeds: string; instructions: string; warningSigns: string }>(r);
  return { ...p, homeMeds: safeJson(p.homeMeds, []), instructions: safeJson(p.instructions, []), warningSigns: safeJson(p.warningSigns, []) };
}

function safeJson<T>(s: string, fallback: T): T {
  try {
    return JSON.parse(s) as T;
  } catch {
    return fallback;
  }
}

/* ---------------- Reads ---------------- */

export function getChart(encounterId: string): Chart {
  const q = (table: string, order: string) => sql().prepare(`SELECT * FROM ${table} WHERE encounter_id = ? ORDER BY ${order}`).all(encounterId);
  const packetRow = sql().prepare("SELECT * FROM discharge_packets WHERE encounter_id = ? ORDER BY drafted_at DESC LIMIT 1").get(encounterId);
  return {
    vitals: mapRows<Vitals>(q("vitals", "taken_at DESC")),
    notes: mapRows<ClinicalNote>(q("clinical_notes", "written_at DESC")),
    meds: mapRows<MedGiven>(q("med_given", "given_at DESC")),
    orders: q("orders", "ordered_at DESC").map(toOrder),
    packet: packetRow ? toPacket(packetRow) : null,
  };
}

export function getOrder(id: string): Order | null {
  const r = sql().prepare("SELECT * FROM orders WHERE id = ?").get(id);
  return r ? toOrder(r) : null;
}

export type OrderRow = Order & {
  patient: Pick<Patient, "id" | "hospitalNo" | "lastName" | "firstName" | "middleName" | "sex" | "birthDate" | "allergies">;
  encNo: string;
  encType: Encounter["type"];
  encStatus: Encounter["status"];
  bedCode: string | null;
  doctorName: string;
  balance?: number;
};

function decorate(orders: Order[]): OrderRow[] {
  const doctors = new Map(readDb().doctors.map((d) => [d.id, d.name]));
  return orders.flatMap((o) => {
    const enc = getEncounterRow(o.encounterId);
    const p = enc ? getPatientRow(enc.patientId) : null;
    if (!enc || !p) return [];
    const bed = enc.bedId ? (sql().prepare("SELECT code FROM beds WHERE id = ?").get(enc.bedId) as { code: string } | undefined) : undefined;
    return [{
      ...o,
      patient: { id: p.id, hospitalNo: p.hospitalNo, lastName: p.lastName, firstName: p.firstName, middleName: p.middleName, sex: p.sex, birthDate: p.birthDate, allergies: p.allergies },
      encNo: enc.encNo, encType: enc.type, encStatus: enc.status, bedCode: bed?.code ?? null,
      doctorName: doctors.get(o.doctorId || enc.doctorId) ?? "",
    }];
  });
}

/** Lab queue: everything waiting, plus what was released in the last 24 hours. */
export function labQueue(): OrderRow[] {
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const rows = sql()
    .prepare("SELECT * FROM orders WHERE kind = 'lab' AND (status IN ('ordered','received') OR (status = 'released' AND released_at >= ?)) ORDER BY CASE priority WHEN 'stat' THEN 0 ELSE 1 END, ordered_at")
    .all(since)
    .map(toOrder);
  return decorate(rows);
}

/** Admit or discharge orders still waiting for the admitting desk. */
export function pendingOrders(kind: "admit" | "discharge"): OrderRow[] {
  return decorate(sql().prepare("SELECT * FROM orders WHERE kind = ? AND status = 'ordered' ORDER BY ordered_at").all(kind).map(toOrder));
}

export type WorkItem = {
  encounterId: string;
  encNo: string;
  type: Encounter["type"];
  status: Encounter["status"];
  startedAt: string;
  triageLevel: number | null;
  chiefComplaint: string;
  diagnosis: string;
  doctorId: string;
  doctorName: string;
  bedCode: string | null;
  patient: OrderRow["patient"];
  labsPending: number;
  labsReleased: number;
  admitOrdered: boolean;
  dischargeOrdered: boolean;
  packet: "none" | "draft" | "signed";
  lastVitalsAt: string | null;
};

/** The doctor's worklist: everyone in the ER or admitted now, with what is waiting on the chart. */
export function worklist(): WorkItem[] {
  const doctors = new Map(readDb().doctors.map((d) => [d.id, d.name]));
  const encs = mapRows<Encounter>(sql().prepare("SELECT * FROM encounters WHERE status IN ('open','admitted') AND type IN ('ER','INPATIENT') ORDER BY started_at DESC").all(), ["sample"]);
  const count = (q: string, id: string) => (sql().prepare(q).get(id) as { n: number }).n;
  return encs.flatMap((e) => {
    const p = getPatientRow(e.patientId);
    if (!p) return [];
    const bed = e.bedId ? (sql().prepare("SELECT code FROM beds WHERE id = ?").get(e.bedId) as { code: string } | undefined) : undefined;
    const packet = sql().prepare("SELECT status FROM discharge_packets WHERE encounter_id = ? ORDER BY drafted_at DESC LIMIT 1").get(e.id) as { status: "draft" | "signed" } | undefined;
    const lastV = sql().prepare("SELECT max(taken_at) AS t FROM vitals WHERE encounter_id = ?").get(e.id) as { t: string | null };
    return [{
      encounterId: e.id, encNo: e.encNo, type: e.type, status: e.status, startedAt: e.startedAt, triageLevel: e.triageLevel,
      chiefComplaint: e.chiefComplaint, diagnosis: e.diagnosis, doctorId: e.doctorId, doctorName: doctors.get(e.doctorId) ?? "", bedCode: bed?.code ?? null,
      patient: { id: p.id, hospitalNo: p.hospitalNo, lastName: p.lastName, firstName: p.firstName, middleName: p.middleName, sex: p.sex, birthDate: p.birthDate, allergies: p.allergies },
      labsPending: count("SELECT count(*) AS n FROM orders WHERE encounter_id = ? AND kind = 'lab' AND status IN ('ordered','received')", e.id),
      labsReleased: count("SELECT count(*) AS n FROM orders WHERE encounter_id = ? AND kind = 'lab' AND status = 'released'", e.id),
      admitOrdered: count("SELECT count(*) AS n FROM orders WHERE encounter_id = ? AND kind = 'admit' AND status = 'ordered'", e.id) > 0,
      dischargeOrdered: count("SELECT count(*) AS n FROM orders WHERE encounter_id = ? AND kind = 'discharge' AND status = 'ordered'", e.id) > 0,
      packet: packet?.status ?? "none",
      lastVitalsAt: lastV.t,
    }];
  });
}

/* ---------------- Vital signs and notes ---------------- */

function num(v: unknown, min: number, max: number, name: string, decimals = 0): number | null {
  if (v === undefined || v === null || v === "") return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n < min || n > max) throw new HospitalError(`${name} must be between ${min} and ${max}.`);
  const f = 10 ** decimals;
  return Math.round(n * f) / f;
}

export function recordVitals(encounterId: string, b: Record<string, unknown>, actor: string): Vitals {
  return tx(() => {
    const enc = openEncounter(encounterId);
    const v: Vitals = {
      id: newId("vs"), encounterId, takenAt: now(),
      bpSys: num(b.bpSys, 40, 300, "Systolic blood pressure"), bpDia: num(b.bpDia, 20, 200, "Diastolic blood pressure"),
      hr: num(b.hr, 20, 250, "Heart rate"), rr: num(b.rr, 4, 80, "Breathing rate"), temp: num(b.temp, 30, 45, "Temperature", 1),
      spo2: num(b.spo2, 50, 100, "Oxygen saturation"), pain: num(b.pain, 0, 10, "Pain score"), note: text(b.note, 200), takenBy: actor,
    };
    if ([v.bpSys, v.hr, v.rr, v.temp, v.spo2].every((x) => x === null)) throw new HospitalError("Enter at least one vital sign.");
    if ((v.bpSys === null) !== (v.bpDia === null)) throw new HospitalError("Enter both numbers of the blood pressure.");
    sql()
      .prepare("INSERT INTO vitals (id, encounter_id, taken_at, bp_sys, bp_dia, hr, rr, temp, spo2, pain, note, taken_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)")
      .run(v.id, v.encounterId, v.takenAt, v.bpSys, v.bpDia, v.hr, v.rr, v.temp, v.spo2, v.pain, v.note, v.takenBy);
    logAction(actor, "Recorded vital signs", label(enc));
    return v;
  });
}

export function addNote(encounterId: string, kind: NoteKind, body: string, actor: string): ClinicalNote {
  return tx(() => {
    const enc = openEncounter(encounterId);
    const t = text(body, 2000);
    if (t.length < 3) throw new HospitalError("Write the note first.");
    const n: ClinicalNote = { id: newId("note"), encounterId, kind, text: t, writtenAt: now(), writtenBy: actor };
    sql().prepare("INSERT INTO clinical_notes (id, encounter_id, kind, text, written_at, written_by) VALUES (?,?,?,?,?,?)").run(n.id, n.encounterId, n.kind, n.text, n.writtenAt, n.writtenBy);
    logAction(actor, kind === "nursing" ? "Wrote a nursing note" : kind === "assessment" ? "Wrote the doctor's assessment" : "Wrote a progress note", label(enc));
    return n;
  });
}

/** A medicine given from the ward stock: recorded on the chart and charged from the price list in one step. */
export function giveMedicine(encounterId: string, b: { itemId: string; qty: number; dose: string; route: string }, actor: string): MedGiven {
  return tx(() => {
    const enc = openEncounter(encounterId);
    const item = must(getPriceItem(b.itemId), "Medicine not found in the price list.");
    if (item.category !== "pharmacy") throw new HospitalError("Choose a medicine from the pharmacy items.");
    if (!item.active) throw new HospitalError("This item is no longer offered.");
    const qty = Math.round(Number(b.qty));
    if (!Number.isFinite(qty) || qty < 1 || qty > 99) throw new HospitalError("Quantity must be between 1 and 99.");
    const charge = insertCharge({
      encounterId, itemId: item.id, description: item.name, category: item.category, qty, unitPrice: item.price, amount: qty * item.price,
      vatable: item.vatable, doctorId: "", chargedAt: now(), chargedBy: actor,
    });
    const m: MedGiven = { id: newId("med"), encounterId, itemId: item.id, drug: item.name, qty, dose: text(b.dose, 60), route: text(b.route, 30), givenAt: now(), givenBy: actor, chargeId: charge.id };
    sql()
      .prepare("INSERT INTO med_given (id, encounter_id, item_id, drug, qty, dose, route, given_at, given_by, charge_id) VALUES (?,?,?,?,?,?,?,?,?,?)")
      .run(m.id, m.encounterId, m.itemId, m.drug, m.qty, m.dose, m.route, m.givenAt, m.givenBy, m.chargeId);
    logAction(actor, `Gave ${qty} × ${item.name}${m.dose ? ` (${m.dose})` : ""} and charged it`, label(enc));
    return m;
  });
}

/* ---------------- Orders ---------------- */

function newOrderNo() {
  const y = new Date().getFullYear();
  return `ORD-${String(y).slice(2)}-${String(nextNumber("order", y)).padStart(5, "0")}`;
}

function insertOrder(o: Omit<Order, "id" | "orderNo" | "receivedAt" | "receivedBy" | "releasedAt" | "releasedBy" | "doneAt" | "doneBy" | "result" | "remarks" | "chargeId" | "cancelReason">): Order {
  const id = newId("ord");
  sql()
    .prepare("INSERT INTO orders (id, order_no, encounter_id, kind, item_id, test_code, details, status, priority, doctor_id, ordered_at, ordered_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)")
    .run(id, newOrderNo(), o.encounterId, o.kind, o.itemId, o.testCode, JSON.stringify(o.details), o.status, o.priority, o.doctorId, o.orderedAt, o.orderedBy);
  return getOrder(id)!;
}

function openOrderOf(encounterId: string, kind: OrderKind) {
  const r = sql().prepare("SELECT * FROM orders WHERE encounter_id = ? AND kind = ? AND status = 'ordered' LIMIT 1").get(encounterId, kind);
  return r ? toOrder(r) : null;
}

export function orderLab(encounterId: string, b: { itemId: string; priority?: string; notes?: string }, actor: string, doctorId: string): Order {
  return tx(() => {
    const enc = openEncounter(encounterId);
    const item = must(getPriceItem(b.itemId), "Test not found in the price list.");
    if (item.category !== "lab" || !item.active) throw new HospitalError("Choose a laboratory test.");
    const dup = sql().prepare("SELECT order_no FROM orders WHERE encounter_id = ? AND kind = 'lab' AND item_id = ? AND status IN ('ordered','received')").get(encounterId, item.id) as { order_no: string } | undefined;
    if (dup) throw new HospitalError(`${item.name} is already ordered and not yet released (${dup.order_no}).`, 409);
    const o = insertOrder({
      encounterId, kind: "lab", itemId: item.id, testCode: item.code, details: { test: item.name, notes: text(b.notes, 200) }, status: "ordered",
      priority: b.priority === "stat" ? "stat" : "routine", doctorId: doctorId || enc.doctorId, orderedAt: now(), orderedBy: actor,
    });
    logAction(actor, `Ordered ${item.name}${o.priority === "stat" ? " (STAT)" : ""} · ${o.orderNo}`, label(enc));
    return o;
  });
}

export function orderAdmit(encounterId: string, b: { diagnosis: string; doctorId: string; roomType?: string; notes?: string }, actor: string): Order {
  return tx(() => {
    const enc = openEncounter(encounterId);
    if (enc.status !== "open" || enc.type === "INPATIENT") throw new HospitalError("Only an open ER or clinic visit can get an admit order.", 409);
    if (openOrderOf(encounterId, "admit")) throw new HospitalError("An admit order is already waiting for a bed.", 409);
    if (!text(b.diagnosis)) throw new HospitalError("Enter the admitting diagnosis.");
    const doctors = readDb().doctors;
    const doctor = doctors.find((d) => d.id === b.doctorId);
    if (!doctor) throw new HospitalError("Choose the attending doctor.");
    const o = insertOrder({
      encounterId, kind: "admit", itemId: null, testCode: "",
      details: { diagnosis: text(b.diagnosis, 200), roomType: text(b.roomType, 30), notes: text(b.notes, 300), attending: doctor.name },
      status: "ordered", priority: "routine", doctorId: doctor.id, orderedAt: now(), orderedBy: actor,
    });
    logAction(actor, `Wrote an admit order under ${doctor.name} · ${o.orderNo}`, label(enc));
    return o;
  });
}

export function orderDischarge(encounterId: string, b: { condition: string; diagnosis?: string; notes?: string }, actor: string, doctorId: string): Order {
  return tx(() => {
    const enc = openEncounter(encounterId);
    if (enc.status !== "admitted") throw new HospitalError("Only an admitted patient gets a discharge order.", 409);
    if (openOrderOf(encounterId, "discharge")) throw new HospitalError("A discharge order is already written.", 409);
    if (!text(b.condition)) throw new HospitalError("Choose the condition on discharge.");
    const diagnosis = text(b.diagnosis, 200) || enc.diagnosis;
    const o = insertOrder({
      encounterId, kind: "discharge", itemId: null, testCode: "", details: { condition: text(b.condition, 60), diagnosis, notes: text(b.notes, 500) },
      status: "ordered", priority: "routine", doctorId: doctorId || enc.doctorId, orderedAt: now(), orderedBy: actor,
    });
    if (diagnosis !== enc.diagnosis) sql().prepare("UPDATE encounters SET diagnosis = ? WHERE id = ?").run(diagnosis, enc.id);
    logAction(actor, `Wrote a discharge order (${o.details.condition}) · ${o.orderNo}`, label(enc));
    return o;
  });
}

export function cancelOrder(orderId: string, reason: string, actor: string) {
  return tx(() => {
    const o = must(getOrder(orderId), "Order not found.");
    if (o.status !== "ordered" && o.status !== "received") throw new HospitalError("This order is already finished.", 409);
    if (!text(reason)) throw new HospitalError("Give a reason for cancelling the order.");
    sql().prepare("UPDATE orders SET status = 'cancelled', cancel_reason = ?, done_at = ?, done_by = ? WHERE id = ?").run(text(reason, 200), now(), actor, orderId);
    const enc = getEncounterRow(o.encounterId)!;
    logAction(actor, `Cancelled order ${o.orderNo}${o.details.test ? ` (${o.details.test})` : ""}. Reason: ${text(reason, 120)}`, label(enc));
  });
}

/** Called by admit() and discharge() in actions.ts: the waiting order of that kind is now done. */
export function completeOrders(encounterId: string, kind: "admit" | "discharge", actor: string) {
  sql().prepare("UPDATE orders SET status = 'done', done_at = ?, done_by = ? WHERE encounter_id = ? AND kind = ? AND status = 'ordered'").run(now(), actor, encounterId, kind);
}

/* ---------------- Laboratory ---------------- */

export function receiveSpecimen(orderId: string, actor: string) {
  return tx(() => {
    const o = must(getOrder(orderId), "Order not found.");
    if (o.kind !== "lab" || o.status !== "ordered") throw new HospitalError("This specimen is already received or the order is closed.", 409);
    const enc = openEncounter(o.encounterId);
    const item = o.itemId ? getPriceItem(o.itemId) : null;
    let chargeId: string | null = null;
    if (item) {
      // The test is charged when the laboratory takes the specimen, not when it is ordered.
      chargeId = insertCharge({
        encounterId: enc.id, itemId: item.id, description: item.name, category: item.category, qty: 1, unitPrice: item.price, amount: item.price,
        vatable: item.vatable, doctorId: "", chargedAt: now(), chargedBy: actor,
      }).id;
    }
    sql().prepare("UPDATE orders SET status = 'received', received_at = ?, received_by = ?, charge_id = ? WHERE id = ?").run(now(), actor, chargeId, orderId);
    logAction(actor, `Received the specimen for ${o.details.test ?? o.testCode} and charged it · ${o.orderNo}`, label(enc));
    return getOrder(orderId)!;
  });
}

/** Save results (still unreleased). CBC gets numeric values with flags; other tests a text result. */
export function saveResult(orderId: string, b: { values?: Record<string, unknown>; text?: string; remarks?: string }, actor: string) {
  return tx(() => {
    const o = must(getOrder(orderId), "Order not found.");
    if (o.kind !== "lab" || o.status !== "received") throw new HospitalError("Receive the specimen first. Released results cannot be changed.", 409);
    const enc = must(getEncounterRow(o.encounterId), "Visit not found.");
    const p = must(getPatientRow(enc.patientId), "Patient not found.");
    let result: LabResult;
    if (o.testCode === "LAB-CBC") {
      const values = CBC_FIELDS.map((f) => {
        const raw = b.values?.[f.key];
        const value = raw === undefined || raw === null || raw === "" ? null : Number(raw);
        if (value !== null && (!Number.isFinite(value) || value < 0 || value > 2000)) throw new HospitalError(`${f.label}: enter a number.`);
        const r = cbcRange(f, p.sex);
        return { key: f.key, label: f.label, value, unit: f.unit, low: r.low, high: r.high, flag: flagFor(value, r) };
      });
      result = { values };
    } else {
      result = { text: text(b.text, 2000) };
    }
    sql().prepare("UPDATE orders SET result = ?, remarks = ? WHERE id = ?").run(JSON.stringify(result), text(b.remarks, 300), orderId);
    logAction(actor, `Entered results for ${o.details.test ?? o.testCode} · ${o.orderNo}`, label(enc));
    return getOrder(orderId)!;
  });
}

export function releaseResult(orderId: string, actor: string) {
  return tx(() => {
    const o = must(getOrder(orderId), "Order not found.");
    if (o.kind !== "lab" || o.status !== "received") throw new HospitalError("Only a received test with results can be released.", 409);
    const r = o.result;
    const filled = r?.values ? r.values.filter((v) => v.value !== null).length : r?.text ? 1 : 0;
    if (!filled) throw new HospitalError("Enter and save the results before releasing.");
    if (r?.values && filled < 4) throw new HospitalError("Enter at least hemoglobin, hematocrit, white cells and platelets before releasing a CBC.");
    sql().prepare("UPDATE orders SET status = 'released', released_at = ?, released_by = ? WHERE id = ?").run(now(), actor, orderId);
    const enc = getEncounterRow(o.encounterId)!;
    const flags = r?.values?.filter((v) => v.flag).map((v) => `${v.label} ${v.flag}`) ?? [];
    logAction(actor, `Released ${o.details.test ?? o.testCode} results${flags.length ? ` (flags: ${flags.join(", ")})` : ""} · ${o.orderNo}`, label(enc));
    return getOrder(orderId)!;
  });
}

/* ---------------- Discharge packet ---------------- */

export type PacketDraft = Pick<DischargePacket, "lang" | "summary" | "homeMeds" | "instructions" | "warningSigns" | "followUpDate" | "followUpWith">;

function cleanPacket(d: Partial<PacketDraft>): PacketDraft {
  const list = (v: unknown, max: number) => (Array.isArray(v) ? v.map((x) => text(x, 300)).filter(Boolean).slice(0, max) : []);
  const meds: HomeMed[] = Array.isArray(d.homeMeds)
    ? d.homeMeds.slice(0, 12).map((m) => ({ drug: text(m?.drug, 80), dose: text(m?.dose, 60), how: text(m?.how, 120), days: text(m?.days, 40) })).filter((m) => m.drug)
    : [];
  const date = text(d.followUpDate, 10);
  return {
    lang: d.lang === "fil" ? "fil" : "en",
    summary: text(d.summary, 3000),
    homeMeds: meds,
    instructions: list(d.instructions, 10),
    warningSigns: list(d.warningSigns, 10),
    followUpDate: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : "",
    followUpWith: text(d.followUpWith, 120),
  };
}

/** A new draft replaces the unsigned one. Once signed, the packet can no longer be redrafted. */
export function savePacketDraft(encounterId: string, draft: Partial<PacketDraft>, engine: "claude" | "rules", actor: string, runId = ""): DischargePacket {
  return tx(() => {
    const enc = openEncounter(encounterId);
    if (enc.status !== "admitted") throw new HospitalError("The discharge packet is for admitted patients.", 409);
    const signed = sql().prepare("SELECT 1 AS ok FROM discharge_packets WHERE encounter_id = ? AND status = 'signed'").get(encounterId);
    if (signed) throw new HospitalError("The discharge packet is already signed.", 409);
    const d = cleanPacket(draft);
    sql().prepare("DELETE FROM discharge_packets WHERE encounter_id = ? AND status = 'draft'").run(encounterId);
    const id = newId("dp");
    sql()
      .prepare(`INSERT INTO discharge_packets (id, encounter_id, lang, summary, home_meds, instructions, warning_signs, follow_up_date, follow_up_with, status, engine, drafted_at, drafted_by, run_id)
        VALUES (?,?,?,?,?,?,?,?,?,'draft',?,?,?,?)`)
      .run(id, encounterId, d.lang, d.summary, JSON.stringify(d.homeMeds), JSON.stringify(d.instructions), JSON.stringify(d.warningSigns), d.followUpDate, d.followUpWith, engine, now(), actor, runId);
    logAction(actor, `Saved a discharge packet draft (${d.lang === "fil" ? "Filipino" : "English"})`, label(enc));
    return toPacket(sql().prepare("SELECT * FROM discharge_packets WHERE id = ?").get(id));
  });
}

export function signPacket(encounterId: string, edits: Partial<PacketDraft>, actor: string, engine: "claude" | "rules"): DischargePacket {
  return tx(() => {
    const draft = sql().prepare("SELECT * FROM discharge_packets WHERE encounter_id = ? AND status = 'draft' ORDER BY drafted_at DESC LIMIT 1").get(encounterId);
    const current = draft ? toPacket(draft) : null;
    // Save the doctor's final edits first, then sign that version.
    const saved = savePacketDraft(encounterId, { ...(current ?? {}), ...edits }, current?.engine ?? engine, actor, current?.runId ?? "");
    if (!saved.summary) throw new HospitalError("Write the discharge summary before signing.");
    if (!saved.followUpDate) throw new HospitalError("Set the follow-up date before signing.");
    sql().prepare("UPDATE discharge_packets SET status = 'signed', signed_at = ?, signed_by = ? WHERE id = ?").run(now(), actor, saved.id);
    const enc = getEncounterRow(encounterId)!;
    logAction(actor, "Signed the discharge packet", label(enc));
    return toPacket(sql().prepare("SELECT * FROM discharge_packets WHERE id = ?").get(saved.id));
  });
}
