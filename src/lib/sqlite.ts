// One SQLite database file (data/mmcc.db) for everything: website content, patients and billing.
// Uses Node's built-in SQLite, so there is nothing to install. Every write that touches more than
// one table runs inside tx(), so a payment and its receipt number are saved together or not at all.

import "server-only";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

export const DATA_DIR = path.join(process.cwd(), "data");
const FILE = path.join(DATA_DIR, "mmcc.db");

const SCHEMA = `
CREATE TABLE IF NOT EXISTS documents (key TEXT PRIMARY KEY, json TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS counters (
  name TEXT NOT NULL, year INTEGER NOT NULL, value INTEGER NOT NULL,
  PRIMARY KEY (name, year)
);

CREATE TABLE IF NOT EXISTS patients (
  id TEXT PRIMARY KEY, hospital_no TEXT NOT NULL UNIQUE,
  last_name TEXT NOT NULL, first_name TEXT NOT NULL, middle_name TEXT NOT NULL DEFAULT '',
  sex TEXT NOT NULL, birth_date TEXT NOT NULL, civil_status TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '', address TEXT NOT NULL DEFAULT '',
  emergency_name TEXT NOT NULL DEFAULT '', emergency_phone TEXT NOT NULL DEFAULT '', emergency_relation TEXT NOT NULL DEFAULT '',
  senior_id TEXT NOT NULL DEFAULT '', pwd_id TEXT NOT NULL DEFAULT '',
  hmo_provider TEXT NOT NULL DEFAULT '', hmo_member_no TEXT NOT NULL DEFAULT '',
  allergies TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL, created_by TEXT NOT NULL, sample INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS patients_name ON patients (last_name, first_name);

CREATE TABLE IF NOT EXISTS beds (
  id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, room TEXT NOT NULL, floor INTEGER NOT NULL,
  ward TEXT NOT NULL, type TEXT NOT NULL, status TEXT NOT NULL, note TEXT NOT NULL DEFAULT '',
  encounter_id TEXT, daily_rate INTEGER NOT NULL,
  updated_at TEXT NOT NULL, updated_by TEXT NOT NULL, sample INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS encounters (
  id TEXT PRIMARY KEY, enc_no TEXT NOT NULL UNIQUE, patient_id TEXT NOT NULL REFERENCES patients(id),
  type TEXT NOT NULL, status TEXT NOT NULL,
  started_at TEXT NOT NULL, admitted_at TEXT, ended_at TEXT,
  doctor_id TEXT NOT NULL DEFAULT '', chief_complaint TEXT NOT NULL DEFAULT '', triage_level INTEGER,
  er_disposition TEXT NOT NULL DEFAULT '', diagnosis TEXT NOT NULL DEFAULT '', bed_id TEXT,
  discount_type TEXT NOT NULL DEFAULT 'none', discount_id_no TEXT NOT NULL DEFAULT '',
  discharge_condition TEXT NOT NULL DEFAULT '', discharge_notes TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL, sample INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS encounters_patient ON encounters (patient_id);
CREATE INDEX IF NOT EXISTS encounters_status ON encounters (status);

CREATE TABLE IF NOT EXISTS bed_moves (
  id TEXT PRIMARY KEY, encounter_id TEXT NOT NULL REFERENCES encounters(id), bed_id TEXT NOT NULL,
  from_at TEXT NOT NULL, to_at TEXT, reason TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS bed_moves_encounter ON bed_moves (encounter_id);

CREATE TABLE IF NOT EXISTS price_items (
  id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, name TEXT NOT NULL, category TEXT NOT NULL,
  price INTEGER NOT NULL, vatable INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1, sample INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS charges (
  id TEXT PRIMARY KEY, encounter_id TEXT NOT NULL REFERENCES encounters(id), item_id TEXT,
  description TEXT NOT NULL, category TEXT NOT NULL, qty INTEGER NOT NULL, unit_price INTEGER NOT NULL,
  amount INTEGER NOT NULL, vatable INTEGER NOT NULL DEFAULT 0, doctor_id TEXT NOT NULL DEFAULT '',
  charged_at TEXT NOT NULL, charged_by TEXT NOT NULL,
  voided INTEGER NOT NULL DEFAULT 0, void_reason TEXT NOT NULL DEFAULT '', voided_by TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS charges_encounter ON charges (encounter_id);

CREATE TABLE IF NOT EXISTS loas (
  id TEXT PRIMARY KEY, encounter_id TEXT NOT NULL REFERENCES encounters(id), provider TEXT NOT NULL,
  member_no TEXT NOT NULL DEFAULT '', loa_no TEXT NOT NULL DEFAULT '', status TEXT NOT NULL,
  requested_amount INTEGER NOT NULL DEFAULT 0, approved_amount INTEGER NOT NULL DEFAULT 0,
  requested_at TEXT NOT NULL, decided_at TEXT, notes TEXT NOT NULL DEFAULT '', created_by TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS loas_encounter ON loas (encounter_id);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY, receipt_no TEXT NOT NULL UNIQUE, encounter_id TEXT NOT NULL REFERENCES encounters(id),
  amount INTEGER NOT NULL, method TEXT NOT NULL, reference TEXT NOT NULL DEFAULT '', payer TEXT NOT NULL DEFAULT '',
  received_at TEXT NOT NULL, received_by TEXT NOT NULL,
  voided INTEGER NOT NULL DEFAULT 0, void_reason TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS payments_encounter ON payments (encounter_id);
CREATE INDEX IF NOT EXISTS payments_date ON payments (received_at);

CREATE TABLE IF NOT EXISTS promissory_notes (
  id TEXT PRIMARY KEY, encounter_id TEXT NOT NULL REFERENCES encounters(id), amount INTEGER NOT NULL,
  due_date TEXT NOT NULL, guarantor_name TEXT NOT NULL, guarantor_phone TEXT NOT NULL DEFAULT '',
  guarantor_relation TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL, created_by TEXT NOT NULL, status TEXT NOT NULL
);

-- Clinical chart: vital signs, notes, medicines given, doctor orders (lab, admit, discharge).
CREATE TABLE IF NOT EXISTS vitals (
  id TEXT PRIMARY KEY, encounter_id TEXT NOT NULL REFERENCES encounters(id), taken_at TEXT NOT NULL,
  bp_sys INTEGER, bp_dia INTEGER, hr INTEGER, rr INTEGER, temp REAL, spo2 INTEGER, pain INTEGER,
  note TEXT NOT NULL DEFAULT '', taken_by TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS vitals_encounter ON vitals (encounter_id);

CREATE TABLE IF NOT EXISTS clinical_notes (
  id TEXT PRIMARY KEY, encounter_id TEXT NOT NULL REFERENCES encounters(id), kind TEXT NOT NULL,
  text TEXT NOT NULL, written_at TEXT NOT NULL, written_by TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS clinical_notes_encounter ON clinical_notes (encounter_id);

CREATE TABLE IF NOT EXISTS med_given (
  id TEXT PRIMARY KEY, encounter_id TEXT NOT NULL REFERENCES encounters(id), item_id TEXT NOT NULL,
  drug TEXT NOT NULL, qty INTEGER NOT NULL, dose TEXT NOT NULL DEFAULT '', route TEXT NOT NULL DEFAULT '',
  given_at TEXT NOT NULL, given_by TEXT NOT NULL, charge_id TEXT
);
CREATE INDEX IF NOT EXISTS med_given_encounter ON med_given (encounter_id);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY, order_no TEXT NOT NULL UNIQUE, encounter_id TEXT NOT NULL REFERENCES encounters(id),
  kind TEXT NOT NULL, item_id TEXT, test_code TEXT NOT NULL DEFAULT '', details TEXT NOT NULL DEFAULT '{}',
  status TEXT NOT NULL, priority TEXT NOT NULL DEFAULT 'routine', doctor_id TEXT NOT NULL DEFAULT '',
  ordered_at TEXT NOT NULL, ordered_by TEXT NOT NULL,
  received_at TEXT, received_by TEXT NOT NULL DEFAULT '', released_at TEXT, released_by TEXT NOT NULL DEFAULT '',
  done_at TEXT, done_by TEXT NOT NULL DEFAULT '', result TEXT NOT NULL DEFAULT '', remarks TEXT NOT NULL DEFAULT '',
  charge_id TEXT, cancel_reason TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS orders_encounter ON orders (encounter_id);
CREATE INDEX IF NOT EXISTS orders_status ON orders (kind, status);

CREATE TABLE IF NOT EXISTS discharge_packets (
  id TEXT PRIMARY KEY, encounter_id TEXT NOT NULL REFERENCES encounters(id), lang TEXT NOT NULL,
  summary TEXT NOT NULL, home_meds TEXT NOT NULL DEFAULT '[]', instructions TEXT NOT NULL DEFAULT '[]',
  warning_signs TEXT NOT NULL DEFAULT '[]', follow_up_date TEXT NOT NULL DEFAULT '', follow_up_with TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL, engine TEXT NOT NULL, drafted_at TEXT NOT NULL, drafted_by TEXT NOT NULL,
  signed_at TEXT, signed_by TEXT NOT NULL DEFAULT '', run_id TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS discharge_packets_encounter ON discharge_packets (encounter_id);

CREATE TABLE IF NOT EXISTS claim_drafts (
  id TEXT PRIMARY KEY, encounter_id TEXT NOT NULL REFERENCES encounters(id), data TEXT NOT NULL,
  engine TEXT NOT NULL, created_at TEXT NOT NULL, created_by TEXT NOT NULL, applied_at TEXT, applied_by TEXT NOT NULL DEFAULT '',
  run_id TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS claim_drafts_encounter ON claim_drafts (encounter_id);

-- Website visits (Website > Analytics). visitor is an anonymous code that changes daily; no IP is kept.
CREATE TABLE IF NOT EXISTS page_views (
  id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL, day TEXT NOT NULL, path TEXT NOT NULL,
  visitor TEXT NOT NULL, device TEXT NOT NULL, sample INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS page_views_day ON page_views (day);

CREATE TABLE IF NOT EXISTS shift_closes (
  id TEXT PRIMARY KEY, cashier TEXT NOT NULL, started_at TEXT NOT NULL, ended_at TEXT NOT NULL,
  data TEXT NOT NULL, difference INTEGER NOT NULL, engine TEXT NOT NULL, closed_at TEXT NOT NULL
);
`;

// Next.js dev reloads modules on every edit; keep a single connection per server process.
const g = globalThis as unknown as { __mmccSql?: DatabaseSync; __mmccTxDepth?: number; __mmccSchemaLen?: number };

export function sql(): DatabaseSync {
  if (g.__mmccSql) {
    // A dev reload can bring a newer schema to a connection opened earlier: apply the new tables once.
    if (g.__mmccSchemaLen !== SCHEMA.length) {
      g.__mmccSql.exec(SCHEMA);
      g.__mmccSchemaLen = SCHEMA.length;
    }
    return g.__mmccSql;
  }
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new DatabaseSync(FILE);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 4000;");
  db.exec(SCHEMA);
  g.__mmccSchemaLen = SCHEMA.length;
  g.__mmccSql = db;
  return db;
}

/** Runs fn in one transaction. Nested calls join the outer transaction. */
export function tx<T>(fn: () => T): T {
  const db = sql();
  if (g.__mmccTxDepth) {
    g.__mmccTxDepth++;
    try {
      return fn();
    } finally {
      g.__mmccTxDepth--;
    }
  }
  db.exec("BEGIN IMMEDIATE");
  g.__mmccTxDepth = 1;
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  } finally {
    g.__mmccTxDepth = 0;
  }
}

/** Next number in a yearly series (hospital numbers, bills, receipts). Never repeats or skips. */
export function nextNumber(name: string, year = new Date().getFullYear()): number {
  return tx(() => {
    const db = sql();
    db.prepare("INSERT INTO counters (name, year, value) VALUES (?, ?, 0) ON CONFLICT (name, year) DO NOTHING").run(name, year);
    db.prepare("UPDATE counters SET value = value + 1 WHERE name = ? AND year = ?").run(name, year);
    const row = db.prepare("SELECT value FROM counters WHERE name = ? AND year = ?").get(name, year) as { value: number };
    return row.value;
  });
}

type Row = Record<string, unknown>;

/** snake_case row → camelCase object; listed columns become booleans. */
export function mapRow<T>(row: unknown, bools: string[] = []): T {
  const out: Row = {};
  for (const [k, v] of Object.entries(row as Row)) {
    const key = k.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
    out[key] = bools.includes(key) ? v === 1 || v === true : v;
  }
  return out as T;
}

export function mapRows<T>(rows: unknown[], bools: string[] = []): T[] {
  return rows.map((r) => mapRow<T>(r, bools));
}
