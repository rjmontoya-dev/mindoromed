// Low-level reads and writes for the hospital tables. No permission checks or activity log here;
// actions.ts adds those. The sample-data seed uses these directly.

import "server-only";
import { newId } from "../ids";
import { mapRow, mapRows, nextNumber, sql } from "../sqlite";
import type { Bed, BedMove, Charge, Encounter, EncounterType, Loa, Patient, Payment, PriceItem, PromissoryNote } from "./types";

const pad = (n: number, len: number) => String(n).padStart(len, "0");

/* ---------------- Numbers ---------------- */

export function newHospitalNo(year = new Date().getFullYear()) {
  return `MMCC-${year}-${pad(nextNumber("hospital_no", year), 5)}`;
}

export function newEncounterNo(type: EncounterType, year = new Date().getFullYear()) {
  const prefix = type === "ER" ? "ER" : type === "OPD" ? "OPD" : "IP";
  return `${prefix}-${String(year).slice(2)}-${pad(nextNumber(`enc_${prefix}`, year), 5)}`;
}

export function newReceiptNo(year = new Date().getFullYear()) {
  return `AR-${year}-${pad(nextNumber("receipt", year), 6)}`;
}

/* ---------------- Patients ---------------- */

export function insertPatient(p: Omit<Patient, "id"> & { id?: string }): Patient {
  const row: Patient = { ...p, id: p.id ?? newId("pt") };
  sql()
    .prepare(
      `INSERT INTO patients (id, hospital_no, last_name, first_name, middle_name, sex, birth_date, civil_status, phone, address,
        emergency_name, emergency_phone, emergency_relation, senior_id, pwd_id, hmo_provider, hmo_member_no, allergies, created_at, created_by, sample)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    )
    .run(
      row.id, row.hospitalNo, row.lastName, row.firstName, row.middleName, row.sex, row.birthDate, row.civilStatus, row.phone, row.address,
      row.emergencyName, row.emergencyPhone, row.emergencyRelation, row.seniorId, row.pwdId, row.hmoProvider, row.hmoMemberNo, row.allergies,
      row.createdAt, row.createdBy, row.sample ? 1 : 0,
    );
  return row;
}

export function updatePatientRow(id: string, p: Partial<Patient>) {
  const cols: Record<string, string> = {
    lastName: "last_name", firstName: "first_name", middleName: "middle_name", sex: "sex", birthDate: "birth_date", civilStatus: "civil_status",
    phone: "phone", address: "address", emergencyName: "emergency_name", emergencyPhone: "emergency_phone", emergencyRelation: "emergency_relation",
    seniorId: "senior_id", pwdId: "pwd_id", hmoProvider: "hmo_provider", hmoMemberNo: "hmo_member_no", allergies: "allergies",
  };
  const sets: string[] = [];
  const vals: (string | number)[] = [];
  for (const [k, col] of Object.entries(cols)) {
    const v = p[k as keyof Patient];
    if (typeof v === "string") {
      sets.push(`${col} = ?`);
      vals.push(v);
    }
  }
  if (sets.length) sql().prepare(`UPDATE patients SET ${sets.join(", ")} WHERE id = ?`).run(...vals, id);
}

export function getPatientRow(id: string): Patient | null {
  const r = sql().prepare("SELECT * FROM patients WHERE id = ?").get(id);
  return r ? mapRow<Patient>(r, ["sample"]) : null;
}

/* ---------------- Encounters ---------------- */

export function insertEncounter(e: Omit<Encounter, "id"> & { id?: string }): Encounter {
  const row: Encounter = { ...e, id: e.id ?? newId("enc") };
  sql()
    .prepare(
      `INSERT INTO encounters (id, enc_no, patient_id, type, status, started_at, admitted_at, ended_at, doctor_id, chief_complaint, triage_level,
        er_disposition, diagnosis, bed_id, discount_type, discount_id_no, discharge_condition, discharge_notes, created_by, sample)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    )
    .run(
      row.id, row.encNo, row.patientId, row.type, row.status, row.startedAt, row.admittedAt, row.endedAt, row.doctorId, row.chiefComplaint,
      row.triageLevel, row.erDisposition, row.diagnosis, row.bedId, row.discountType, row.discountIdNo, row.dischargeCondition, row.dischargeNotes,
      row.createdBy, row.sample ? 1 : 0,
    );
  return row;
}

export function updateEncounterRow(id: string, e: Partial<Encounter>) {
  const cols: Record<string, string> = {
    type: "type", status: "status", admittedAt: "admitted_at", endedAt: "ended_at", doctorId: "doctor_id", chiefComplaint: "chief_complaint",
    triageLevel: "triage_level", erDisposition: "er_disposition", diagnosis: "diagnosis", bedId: "bed_id", discountType: "discount_type",
    discountIdNo: "discount_id_no", dischargeCondition: "discharge_condition", dischargeNotes: "discharge_notes",
  };
  const sets: string[] = [];
  const vals: (string | number | null)[] = [];
  for (const [k, col] of Object.entries(cols)) {
    if (k in e) {
      sets.push(`${col} = ?`);
      vals.push((e as Record<string, string | number | null>)[k]);
    }
  }
  if (sets.length) sql().prepare(`UPDATE encounters SET ${sets.join(", ")} WHERE id = ?`).run(...vals, id);
}

export function getEncounterRow(id: string): Encounter | null {
  const r = sql().prepare("SELECT * FROM encounters WHERE id = ?").get(id);
  return r ? mapRow<Encounter>(r, ["sample"]) : null;
}

/* ---------------- Beds ---------------- */

export function insertBed(b: Bed) {
  sql()
    .prepare("INSERT INTO beds (id, code, room, floor, ward, type, status, note, encounter_id, daily_rate, updated_at, updated_by, sample) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)")
    .run(b.id, b.code, b.room, b.floor, b.ward, b.type, b.status, b.note, b.encounterId, b.dailyRate, b.updatedAt, b.updatedBy, b.sample ? 1 : 0);
}

export function getBedRow(id: string): Bed | null {
  const r = sql().prepare("SELECT * FROM beds WHERE id = ?").get(id);
  return r ? mapRow<Bed>(r, ["sample"]) : null;
}

export function setBed(id: string, b: { status: Bed["status"]; encounterId?: string | null; note?: string; at: string; by: string }) {
  const sets = ["status = ?", "updated_at = ?", "updated_by = ?"];
  const vals: (string | null)[] = [b.status, b.at, b.by];
  if (b.encounterId !== undefined) {
    sets.push("encounter_id = ?");
    vals.push(b.encounterId);
  }
  if (b.note !== undefined) {
    sets.push("note = ?");
    vals.push(b.note);
  }
  sql().prepare(`UPDATE beds SET ${sets.join(", ")} WHERE id = ?`).run(...vals, id);
}

export function listBedRows(): Bed[] {
  return mapRows<Bed>(sql().prepare("SELECT * FROM beds ORDER BY floor DESC, ward, code").all(), ["sample"]);
}

export function insertBedMove(m: Omit<BedMove, "id">) {
  sql().prepare("INSERT INTO bed_moves (id, encounter_id, bed_id, from_at, to_at, reason) VALUES (?,?,?,?,?,?)").run(newId("mv"), m.encounterId, m.bedId, m.fromAt, m.toAt, m.reason);
}

export function closeOpenMove(encounterId: string, at: string) {
  sql().prepare("UPDATE bed_moves SET to_at = ? WHERE encounter_id = ? AND to_at IS NULL").run(at, encounterId);
}

export function movesFor(encounterId: string): BedMove[] {
  return mapRows<BedMove>(sql().prepare("SELECT * FROM bed_moves WHERE encounter_id = ? ORDER BY from_at").all(encounterId));
}

/* ---------------- Price list and charges ---------------- */

export function insertPriceItem(i: PriceItem) {
  sql().prepare("INSERT INTO price_items (id, code, name, category, price, vatable, active, sample) VALUES (?,?,?,?,?,?,?,?)").run(i.id, i.code, i.name, i.category, i.price, i.vatable ? 1 : 0, i.active ? 1 : 0, i.sample ? 1 : 0);
}

export function listPriceItems(): PriceItem[] {
  return mapRows<PriceItem>(sql().prepare("SELECT * FROM price_items ORDER BY category, name").all(), ["vatable", "active", "sample"]);
}

export function getPriceItem(id: string): PriceItem | null {
  const r = sql().prepare("SELECT * FROM price_items WHERE id = ?").get(id);
  return r ? mapRow<PriceItem>(r, ["vatable", "active", "sample"]) : null;
}

export function insertCharge(c: Omit<Charge, "id" | "voided" | "voidReason" | "voidedBy">): Charge {
  const row: Charge = { ...c, id: newId("chg"), voided: false, voidReason: "", voidedBy: "" };
  sql()
    .prepare("INSERT INTO charges (id, encounter_id, item_id, description, category, qty, unit_price, amount, vatable, doctor_id, charged_at, charged_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)")
    .run(row.id, row.encounterId, row.itemId, row.description, row.category, row.qty, row.unitPrice, row.amount, row.vatable ? 1 : 0, row.doctorId, row.chargedAt, row.chargedBy);
  return row;
}

export function chargesFor(encounterId: string): Charge[] {
  return mapRows<Charge>(sql().prepare("SELECT * FROM charges WHERE encounter_id = ? ORDER BY charged_at").all(encounterId), ["vatable", "voided"]);
}

/* ---------------- HMO, payments, promissory notes ---------------- */

export function insertLoa(l: Omit<Loa, "id">): Loa {
  const row: Loa = { ...l, id: newId("loa") };
  sql()
    .prepare("INSERT INTO loas (id, encounter_id, provider, member_no, loa_no, status, requested_amount, approved_amount, requested_at, decided_at, notes, created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)")
    .run(row.id, row.encounterId, row.provider, row.memberNo, row.loaNo, row.status, row.requestedAmount, row.approvedAmount, row.requestedAt, row.decidedAt, row.notes, row.createdBy);
  return row;
}

export function loasFor(encounterId: string): Loa[] {
  return mapRows<Loa>(sql().prepare("SELECT * FROM loas WHERE encounter_id = ? ORDER BY requested_at").all(encounterId));
}

export function insertPayment(p: Omit<Payment, "id" | "receiptNo" | "voided" | "voidReason"> & { receiptNo?: string }): Payment {
  const row: Payment = { ...p, id: newId("pay"), receiptNo: p.receiptNo ?? newReceiptNo(new Date(p.receivedAt).getFullYear()), voided: false, voidReason: "" };
  sql()
    .prepare("INSERT INTO payments (id, receipt_no, encounter_id, amount, method, reference, payer, received_at, received_by) VALUES (?,?,?,?,?,?,?,?,?)")
    .run(row.id, row.receiptNo, row.encounterId, row.amount, row.method, row.reference, row.payer, row.receivedAt, row.receivedBy);
  return row;
}

export function paymentsFor(encounterId: string): Payment[] {
  return mapRows<Payment>(sql().prepare("SELECT * FROM payments WHERE encounter_id = ? ORDER BY received_at").all(encounterId), ["voided"]);
}

export function insertPromissory(n: Omit<PromissoryNote, "id">): PromissoryNote {
  const row: PromissoryNote = { ...n, id: newId("pn") };
  sql()
    .prepare("INSERT INTO promissory_notes (id, encounter_id, amount, due_date, guarantor_name, guarantor_phone, guarantor_relation, created_at, created_by, status) VALUES (?,?,?,?,?,?,?,?,?,?)")
    .run(row.id, row.encounterId, row.amount, row.dueDate, row.guarantorName, row.guarantorPhone, row.guarantorRelation, row.createdAt, row.createdBy, row.status);
  return row;
}

export function promissoryFor(encounterId: string): PromissoryNote[] {
  return mapRows<PromissoryNote>(sql().prepare("SELECT * FROM promissory_notes WHERE encounter_id = ? ORDER BY created_at").all(encounterId));
}
