// Read side of the hospital module: statements of account, worklists, the bed view and the census.

import "server-only";
import { readDb } from "../db";
import { mapRow, mapRows, sql } from "../sqlite";
import type { RoomType } from "../types";
import { billableDays, computeSoa, fullName } from "./billing";
import { chargesFor, getEncounterRow, getPatientRow, listBedRows, listPriceItems, loasFor, movesFor, paymentsFor, promissoryFor } from "./store";
import type {
  Bed, BedMove, BedView, Census, Charge, Encounter, EncounterSummary, Loa, Patient, Payment, PaymentMethod, PromissoryNote, Soa, SoaLine,
} from "./types";

export const manilaDate = (iso: string | Date = new Date()) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });

function doctorNames(): Map<string, string> {
  return new Map(readDb().doctors.map((d) => [d.id, d.name]));
}

/* ---------------- Room and board ---------------- */

function roomLines(enc: Encounter, moves: BedMove[], beds: Map<string, Bed>, nowIso: string): Omit<SoaLine, "discount" | "vatRemoved" | "net">[] {
  if (!moves.length) return [];
  const end = enc.endedAt ?? nowIso;
  const total = billableDays(enc.admittedAt ?? moves[0].fromAt, end);
  const days = moves.map((m) => Math.round((new Date(m.toAt ?? end).getTime() - new Date(m.fromAt).getTime()) / 86_400_000));
  // Make the parts add up to the billable total, adjusting the longest stay.
  const longest = days.indexOf(Math.max(...days));
  days[longest] += total - days.reduce((a, b) => a + b, 0);
  return moves
    .map((m, i) => {
      const bed = beds.get(m.bedId);
      const qty = Math.max(0, days[i]);
      const rate = bed?.dailyRate ?? 0;
      return {
        key: `room-${m.id}`, chargeId: null, date: m.fromAt, category: "room" as const,
        description: `Room and board · ${bed ? `${bed.type} ${bed.code}` : "Bed"}`,
        qty, unitPrice: rate, amount: qty * rate, vatable: false,
      };
    })
    .filter((l) => l.qty > 0);
}

/* ---------------- Statement of account ---------------- */

export type Account = {
  encounter: Encounter;
  patient: Patient;
  charges: Charge[];
  loas: Loa[];
  payments: Payment[];
  notes: PromissoryNote[];
  moves: (BedMove & { bedCode: string })[];
  soa: Soa;
  doctorName: string;
  bedCode: string | null;
};

function buildAccount(enc: Encounter, beds: Map<string, Bed>, doctors: Map<string, string>, nowIso: string): Account {
  const patient = getPatientRow(enc.patientId)!;
  const charges = chargesFor(enc.id);
  const loas = loasFor(enc.id);
  const payments = paymentsFor(enc.id);
  const notes = promissoryFor(enc.id);
  const moves = movesFor(enc.id);
  const lines = [
    ...roomLines(enc, moves, beds, nowIso),
    ...charges
      .filter((c) => !c.voided)
      .map((c) => ({
        key: c.id, chargeId: c.id, date: c.chargedAt, category: c.category,
        description: c.category === "pf" && c.doctorId ? `${c.description} · ${doctors.get(c.doctorId) ?? ""}`.replace(/ · $/, "") : c.description,
        qty: c.qty, unitPrice: c.unitPrice, amount: c.amount, vatable: c.vatable,
      })),
  ].sort((a, b) => a.date.localeCompare(b.date));

  const soa = computeSoa({
    lines,
    discountType: enc.discountType,
    approvedHmo: loas.filter((l) => l.status === "approved").reduce((t, l) => t + l.approvedAmount, 0),
    requestedHmo: loas.filter((l) => l.status === "requested").reduce((t, l) => t + l.requestedAmount, 0),
    payments,
    promissory: notes,
  });

  return {
    encounter: enc, patient, charges, loas, payments, notes,
    moves: moves.map((m) => ({ ...m, bedCode: beds.get(m.bedId)?.code ?? "?" })),
    soa,
    doctorName: doctors.get(enc.doctorId) ?? "",
    bedCode: enc.bedId ? beds.get(enc.bedId)?.code ?? null : null,
  };
}

export function getAccount(encounterId: string): Account | null {
  const enc = getEncounterRow(encounterId);
  if (!enc) return null;
  const beds = new Map(listBedRows().map((b) => [b.id, b]));
  return buildAccount(enc, beds, doctorNames(), new Date().toISOString());
}

/* ---------------- Lists ---------------- */

function summaries(encs: Encounter[]): EncounterSummary[] {
  const beds = new Map(listBedRows().map((b) => [b.id, b]));
  const doctors = doctorNames();
  const now = new Date().toISOString();
  return encs.map((enc) => {
    const a = buildAccount(enc, beds, doctors, now);
    const p = a.patient;
    return {
      ...enc,
      patient: { id: p.id, hospitalNo: p.hospitalNo, lastName: p.lastName, firstName: p.firstName, middleName: p.middleName, sex: p.sex, birthDate: p.birthDate, hmoProvider: p.hmoProvider, seniorId: p.seniorId, pwdId: p.pwdId, allergies: p.allergies },
      bedCode: a.bedCode,
      doctorName: a.doctorName,
      balance: a.soa.balance,
      cleared: a.soa.cleared,
      gross: a.soa.gross,
      pendingLoas: a.loas.filter((l) => l.status === "requested").length,
    };
  });
}

export function listEncounters(filter: { status?: Encounter["status"][]; type?: Encounter["type"][]; patientId?: string; withBalance?: boolean } = {}): EncounterSummary[] {
  const where: string[] = [];
  const vals: string[] = [];
  if (filter.status?.length) {
    where.push(`status IN (${filter.status.map(() => "?").join(",")})`);
    vals.push(...filter.status);
  }
  if (filter.type?.length) {
    where.push(`type IN (${filter.type.map(() => "?").join(",")})`);
    vals.push(...filter.type);
  }
  if (filter.patientId) {
    where.push("patient_id = ?");
    vals.push(filter.patientId);
  }
  const rows = sql().prepare(`SELECT * FROM encounters ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY started_at DESC`).all(...vals);
  const list = summaries(mapRows<Encounter>(rows, ["sample"]));
  return filter.withBalance ? list.filter((e) => e.balance > 0) : list;
}

export function searchPatients(q: string, limit = 40): (Patient & { lastVisit: string | null; active: { id: string; encNo: string; type: string; status: string } | null })[] {
  const term = q.trim().toLowerCase();
  const like = `%${term.replace(/[%_]/g, "")}%`;
  const rows = term
    ? sql()
        .prepare(
          `SELECT * FROM patients WHERE lower(last_name || ', ' || first_name || ' ' || middle_name) LIKE ? OR lower(first_name || ' ' || last_name) LIKE ?
           OR lower(hospital_no) LIKE ? OR replace(phone, ' ', '') LIKE ? ORDER BY last_name, first_name LIMIT ?`,
        )
        .all(like, like, like, `%${term.replace(/\s/g, "")}%`, limit)
    : sql().prepare("SELECT * FROM patients ORDER BY created_at DESC LIMIT ?").all(limit);
  const patients = mapRows<Patient>(rows, ["sample"]);
  const lastVisit = sql().prepare("SELECT max(started_at) AS at FROM encounters WHERE patient_id = ?");
  const active = sql().prepare("SELECT id, enc_no, type, status FROM encounters WHERE patient_id = ? AND status IN ('open','admitted') ORDER BY started_at DESC LIMIT 1");
  return patients.map((p) => {
    const a = active.get(p.id) as { id: string; enc_no: string; type: string; status: string } | undefined;
    return {
      ...p,
      lastVisit: ((lastVisit.get(p.id) as { at: string | null } | undefined)?.at) ?? null,
      active: a ? { id: a.id, encNo: a.enc_no, type: a.type, status: a.status } : null,
    };
  });
}

/** Possible duplicates: same birth date and a similar name, or the same phone number. */
export function findDuplicates(input: { lastName: string; firstName: string; birthDate: string; phone?: string }, excludeId?: string): Patient[] {
  const rows = sql()
    .prepare(
      `SELECT * FROM patients WHERE id != ? AND (
        (birth_date = ? AND (lower(last_name) = lower(?) OR lower(first_name) = lower(?)))
        OR (lower(last_name) = lower(?) AND lower(first_name) = lower(?))
        OR (? != '' AND replace(phone, ' ', '') = replace(?, ' ', ''))
      ) LIMIT 5`,
    )
    .all(excludeId ?? "", input.birthDate, input.lastName.trim(), input.firstName.trim(), input.lastName.trim(), input.firstName.trim(), input.phone ?? "", input.phone ?? "");
  return mapRows<Patient>(rows, ["sample"]);
}

export function getPatientDetail(id: string) {
  const patient = getPatientRow(id);
  if (!patient) return null;
  return { patient, encounters: listEncounters({ patientId: id }) };
}

export function getPriceList() {
  return listPriceItems().filter((i) => i.active);
}

/* ---------------- Beds ---------------- */

export function getBedViews(): BedView[] {
  const beds = listBedRows();
  const doctors = doctorNames();
  const encs = new Map(
    mapRows<Encounter>(sql().prepare("SELECT * FROM encounters WHERE status = 'admitted'").all(), ["sample"]).map((e) => [e.id, e]),
  );
  return beds.map((b) => {
    const enc = b.encounterId ? encs.get(b.encounterId) : undefined;
    if (!enc) return { ...b, patient: null };
    const p = getPatientRow(enc.patientId)!;
    const move = sql().prepare("SELECT from_at FROM bed_moves WHERE encounter_id = ? AND bed_id = ? AND to_at IS NULL").get(enc.id, b.id) as { from_at: string } | undefined;
    return {
      ...b,
      patient: { name: fullName(p), hospitalNo: p.hospitalNo, encounterId: enc.id, encNo: enc.encNo, since: move?.from_at ?? enc.admittedAt ?? enc.startedAt, doctorName: doctors.get(enc.doctorId) ?? "", diagnosis: enc.diagnosis },
    };
  });
}

/* ---------------- Census and cash ---------------- */

export function getCensus(date = manilaDate()): Census {
  const encs = mapRows<Encounter>(sql().prepare("SELECT * FROM encounters WHERE status != 'cancelled'").all(), ["sample"]);
  const payments = mapRows<Payment>(sql().prepare("SELECT * FROM payments WHERE voided = 0").all(), ["voided"]);
  const charges = sql().prepare("SELECT amount, charged_at FROM charges WHERE voided = 0").all() as { amount: number; charged_at: string }[];
  const beds = listBedRows();
  const on = (iso: string | null, d: string) => !!iso && manilaDate(iso) === d;

  const byMethod: Record<PaymentMethod, number> = { cash: 0, card: 0, ewallet: 0, check: 0 };
  for (const p of payments.filter((x) => on(x.receivedAt, date))) byMethod[p.method] += p.amount;

  const open = summaries(encs.filter((e) => e.status !== "cancelled"));
  const occupied = beds.filter((b) => b.status === "occupied").length;
  const inService = beds.filter((b) => b.status !== "maintenance").length;
  const types = [...new Set(beds.map((b) => b.type))] as RoomType[];

  const last7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(`${date}T12:00:00+08:00`);
    d.setDate(d.getDate() - (6 - i));
    const day = manilaDate(d);
    return {
      date: day,
      admissions: encs.filter((e) => on(e.admittedAt, day)).length,
      discharges: encs.filter((e) => e.status === "discharged" && on(e.endedAt, day)).length,
      collected: payments.filter((p) => on(p.receivedAt, day)).reduce((t, p) => t + p.amount, 0),
    };
  });

  return {
    date,
    inpatients: encs.filter((e) => e.status === "admitted").length,
    erNow: encs.filter((e) => e.type === "ER" && e.status === "open").length,
    opdToday: encs.filter((e) => e.type === "OPD" && on(e.startedAt, date)).length,
    admittedToday: encs.filter((e) => on(e.admittedAt, date)).length,
    dischargedToday: encs.filter((e) => e.status === "discharged" && on(e.endedAt, date)).length,
    bedsTotal: beds.length,
    bedsOccupied: occupied,
    bedsAvailable: beds.filter((b) => b.status === "available").length,
    occupancyRate: inService ? Math.round((occupied / inService) * 100) : 0,
    collectedToday: Object.values(byMethod).reduce((a, b) => a + b, 0),
    collectedByMethod: byMethod,
    chargesToday: charges.filter((c) => on(c.charged_at, date)).reduce((t, c) => t + c.amount, 0),
    openBalances: open.filter((e) => e.balance > 0).reduce((t, e) => t + e.balance, 0),
    pendingLoas: (sql().prepare("SELECT count(*) AS n FROM loas WHERE status = 'requested'").get() as { n: number }).n,
    byType: types.map((type) => {
      const list = beds.filter((b) => b.type === type);
      return { type, total: list.length, occupied: list.filter((b) => b.status === "occupied").length, available: list.filter((b) => b.status === "available").length };
    }),
    last7,
  };
}

export type CashRow = Payment & { patientName: string; hospitalNo: string; encNo: string };

export function getCashReport(date = manilaDate()) {
  const rows = sql()
    .prepare(
      `SELECT pay.*, p.last_name, p.first_name, p.middle_name, p.hospital_no, e.enc_no FROM payments pay
       JOIN encounters e ON e.id = pay.encounter_id JOIN patients p ON p.id = e.patient_id ORDER BY pay.received_at DESC`,
    )
    .all() as (Record<string, unknown> & { last_name: string; first_name: string; middle_name: string; hospital_no: string; enc_no: string })[];
  const list: CashRow[] = rows
    .map((r) => ({
      ...mapRow<Payment>(r, ["voided"]),
      patientName: fullName({ lastName: r.last_name, firstName: r.first_name, middleName: r.middle_name }),
      hospitalNo: r.hospital_no,
      encNo: r.enc_no,
    }))
    .filter((p) => manilaDate(p.receivedAt) === date);
  const byMethod: Record<PaymentMethod, number> = { cash: 0, card: 0, ewallet: 0, check: 0 };
  const byCashier: Record<string, number> = {};
  for (const p of list.filter((x) => !x.voided)) {
    byMethod[p.method] += p.amount;
    byCashier[p.receivedBy] = (byCashier[p.receivedBy] ?? 0) + p.amount;
  }
  return { date, payments: list, byMethod, byCashier, total: Object.values(byMethod).reduce((a, b) => a + b, 0), voidedCount: list.filter((p) => p.voided).length };
}

export type LoaRow = Loa & { patientName: string; hospitalNo: string; encNo: string; encounterStatus: string };

export function listLoas(status?: Loa["status"]): LoaRow[] {
  const rows = sql()
    .prepare(
      `SELECT l.*, p.last_name, p.first_name, p.middle_name, p.hospital_no, e.enc_no, e.status AS enc_status FROM loas l
       JOIN encounters e ON e.id = l.encounter_id JOIN patients p ON p.id = e.patient_id
       ${status ? "WHERE l.status = ?" : ""} ORDER BY l.requested_at DESC`,
    )
    .all(...(status ? [status] : [])) as (Record<string, unknown> & { last_name: string; first_name: string; middle_name: string; hospital_no: string; enc_no: string; enc_status: string })[];
  return rows.map((r) => {
    const { encStatus, lastName, firstName, middleName, ...loa } = mapRow<Loa & { encStatus: string; lastName: string; firstName: string; middleName: string; hospitalNo: string; encNo: string }>(r);
    return { ...loa, patientName: fullName({ lastName, firstName, middleName }), encounterStatus: encStatus };
  });
}

export function getPaymentWithAccount(paymentId: string) {
  const r = sql().prepare("SELECT * FROM payments WHERE id = ?").get(paymentId);
  if (!r) return null;
  const payment = mapRow<Payment>(r, ["voided"]);
  const account = getAccount(payment.encounterId);
  return account ? { payment, account } : null;
}
