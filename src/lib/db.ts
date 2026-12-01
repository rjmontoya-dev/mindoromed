// Local data store for the presentation build.
// One JSON file (data/db.json), created from the sample data on first use.
// All reads and writes go through this file, so moving to a hosted database later
// means replacing this module only.

import "server-only";
import fs from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { buildSeed } from "./seed";
import type { Db, LogEntry } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "db.json");
export const UPLOAD_DIR = path.join(DATA_DIR, "uploads");

export function newId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}${randomBytes(3).toString("hex")}`;
}

function write(db: Db) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), "utf8");
  fs.renameSync(tmp, DB_FILE);
}

export function readDb(): Db {
  if (!fs.existsSync(DB_FILE)) {
    const seed = buildSeed();
    write(seed);
    return seed;
  }
  return JSON.parse(fs.readFileSync(DB_FILE, "utf8")) as Db;
}

/** Read, change and save in one step. Returns whatever the callback returns. */
export function mutate<T>(fn: (db: Db) => T): T {
  const db = readDb();
  const result = fn(db);
  write(db);
  return result;
}

export function addLog(db: Db, entry: Omit<LogEntry, "id" | "at">) {
  db.log.unshift({ id: newId("log"), at: new Date().toISOString(), ...entry });
  if (db.log.length > 400) db.log.length = 400;
}

/** Put the sample data back (used by the "Reset demo" button). */
export function resetDb() {
  const seed = buildSeed();
  write(seed);
  return seed;
}

/** Remove every record tagged as sample, keeping settings and real entries. */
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
    db.rooms = keep(db.rooms);
    addLog(db, { actor: "System", actorType: "system", action: "Removed all sample data", target: "All collections" });
  });
}
