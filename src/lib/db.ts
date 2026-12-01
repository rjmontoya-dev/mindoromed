// Data store for the presentation build.
// Website content, inboxes, users and the activity log are one JSON document kept in SQLite
// (data/mmcc.db), next to the hospital tables (patients, visits, beds, charges, payments).
// Keeping both in one database means a change and its activity-log entry commit together.

import "server-only";
import path from "node:path";
import { seedHospital, wipeSampleHospital } from "./hospital/seed";
import { newId } from "./ids";
import { buildSeed } from "./seed";
import { DATA_DIR, sql, tx } from "./sqlite";
import type { Db, LogEntry, Room } from "./types";

export { newId };
export const UPLOAD_DIR = path.join(DATA_DIR, "uploads");

const SITE_KEY = "site";

function save(db: Db) {
  // Rooms are a live view of the beds table, never stored in the document.
  const { rooms: _rooms, ...rest } = db;
  void _rooms;
  sql().prepare("INSERT INTO documents (key, json) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET json = excluded.json").run(SITE_KEY, JSON.stringify({ ...rest, rooms: [] }));
}

function seedAll() {
  const seed = buildSeed();
  save(seed);
  seedHospital(seed);
}

function ensureSeeded() {
  const row = sql().prepare("SELECT 1 AS ok FROM documents WHERE key = ?").get(SITE_KEY);
  if (!row) tx(() => {
    if (!sql().prepare("SELECT 1 AS ok FROM documents WHERE key = ?").get(SITE_KEY)) seedAll();
  });
}

/** Beds shown in the room-board shape (one tile per bed). */
function bedsAsRooms(): Room[] {
  const rows = sql()
    .prepare("SELECT id, code, floor, ward, type, status, note, updated_at, updated_by, sample FROM beds ORDER BY floor DESC, ward, code")
    .all() as { id: string; code: string; floor: number; ward: string; type: Room["type"]; status: Room["status"]; note: string; updated_at: string; updated_by: string; sample: number }[];
  return rows.map((r) => ({
    id: r.id, number: r.code, floor: r.floor, ward: r.ward, type: r.type, beds: 1, status: r.status, note: r.note,
    updatedAt: r.updated_at, updatedBy: r.updated_by, sample: r.sample === 1,
  }));
}

export function readDb(): Db {
  ensureSeeded();
  const row = sql().prepare("SELECT json FROM documents WHERE key = ?").get(SITE_KEY) as { json: string };
  const db = JSON.parse(row.json) as Db;
  db.rooms = bedsAsRooms();
  return db;
}

/** Read, change and save in one transaction. Returns whatever the callback returns. */
export function mutate<T>(fn: (db: Db) => T): T {
  return tx(() => {
    const db = readDb();
    const result = fn(db);
    save(db);
    return result;
  });
}

export function addLog(db: Db, entry: Omit<LogEntry, "id" | "at">) {
  db.log.unshift({ id: newId("log"), at: new Date().toISOString(), ...entry });
  if (db.log.length > 600) db.log.length = 600;
}

/** Shortcut for hospital actions: one activity-log line inside the current transaction. */
export function logAction(actor: string, action: string, target: string, actorType: LogEntry["actorType"] = "staff") {
  mutate((db) => addLog(db, { actor, actorType, action, target }));
}

const HOSPITAL_TABLES = ["promissory_notes", "payments", "loas", "charges", "bed_moves", "encounters", "patients", "beds", "price_items", "counters"];

/** Put all the sample data back (used by the "Reset demo data" button). */
export function resetDb() {
  tx(() => {
    for (const t of HOSPITAL_TABLES) sql().exec(`DELETE FROM ${t}`);
    sql().exec("DELETE FROM documents");
    seedAll();
  });
  return readDb();
}

/** Remove every record tagged as sample, keeping settings and real entries. Beds and the price list stay. */
export function wipeSampleData() {
  return mutate((db) => {
    const keep = <T extends { sample?: boolean }>(list: T[]) => list.filter((x) => !x.sample);
    db.departments = keep(db.departments);
    db.services = keep(db.services);
    db.doctors = keep(db.doctors);
    db.news = keep(db.news);
    db.guide = keep(db.guide);
    db.jobs = keep(db.jobs);
    db.applications = keep(db.applications);
    db.feedback = keep(db.feedback);
    db.appointments = keep(db.appointments);
    db.hmo = keep(db.hmo);
    db.packages = keep(db.packages);
    db.stories = keep(db.stories);
    wipeSampleHospital();
    addLog(db, { actor: "System", actorType: "system", action: "Removed all sample data, including sample patients and bills", target: "All collections" });
  });
}
