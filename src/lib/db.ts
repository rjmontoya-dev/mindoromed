// Data store for the presentation build.
// Website content, inboxes, users and the activity log are one JSON document kept in SQLite
// (data/mmcc.db), next to the hospital tables (patients, visits, beds, charges, payments).
// Keeping both in one database means a change and its activity-log entry commit together.

import "server-only";
import path from "node:path";
import { seedHospital, wipeSampleHospital } from "./hospital/seed";
import { jobSlug } from "./doctors";
import { newId } from "./ids";
import { SEED_LANDMARK } from "./landmark";
import {
  buildSeed,
  OLD_SAMPLE_HMO_IDS,
  OLD_SEED_BEDS,
  OLD_SEED_TAGLINE,
  REAL_TAGLINE,
  REAL_TAGLINE_SOURCE,
  seedAccreditations,
  seedDoctors,
  seedFacts,
  seedHmo,
  seedJobs,
  seedPhones,
  VERIFIED_BEDS,
} from "./seed";
import { DATA_DIR, sql, tx } from "./sqlite";
import type { Db, Doctor, HmoPartner, Job, LogEntry, Phone, Room } from "./types";

export { newId };
export const UPLOAD_DIR = path.join(DATA_DIR, "uploads");

const SITE_KEY = "site";

/** Bumped on every save in this process (see siteRevision). */
let saves = 0;

function save(db: Db) {
  // Rooms are a live view of the beds table, never stored in the document.
  const { rooms: _rooms, ...rest } = db;
  void _rooms;
  sql().prepare("INSERT INTO documents (key, json) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET json = excluded.json").run(SITE_KEY, JSON.stringify({ ...rest, rooms: [] }));
  saves++;
}

/**
 * Cheap fingerprint of the site document (no JSON parse): this process's save count plus the
 * stored text length, so caches built from readDb() (e.g. the search index) know when to rebuild.
 */
export function siteRevision(): string {
  ensureSeeded();
  const row = sql().prepare("SELECT length(json) AS n FROM documents WHERE key = ?").get(SITE_KEY) as { n: number } | undefined;
  return `${saves}:${row?.n ?? 0}`;
}

function seedAll() {
  const seed = buildSeed();
  // A fresh seed already contains everything the migrations below would add.
  seed.meta = { migrations: MIGRATIONS.map((m) => m.name) };
  save(seed);
  seedHospital(seed);
}

// ---------------------------------------------------------------------------
// Data migrations. The live document was seeded before some fields existed.
// Each named migration runs once per document (names are kept in db.meta.migrations),
// only fills fields that are missing, and never brings back records an admin deleted.
// ---------------------------------------------------------------------------

type Migration = { name: string; run: (db: Db) => void };

/** Copies keys that are undefined on target from source (deep copy). */
function fillMissing<T extends object>(target: T, source: T, keys: readonly (keyof T)[]) {
  for (const k of keys) {
    if (target[k] === undefined && source[k] !== undefined) target[k] = structuredClone(source[k]);
  }
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const normName = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

const DOCTOR_PROFILE_KEYS = [
  "slug", "photo", "title", "titleFil", "specialtyFil", "languages", "education", "training",
  "expertise", "expertiseFil", "memberships", "conditionSlugs", "bioLong",
] as const satisfies readonly (keyof Doctor)[];

/** The first seed's landmark text, written as a pattern (the university's name is kept out of the source). */
const OLD_SEED_LANDMARK = /^Across Mindoro\s+State University \(Min[S]U\)$/;

const MIGRATIONS: Migration[] = [
  {
    // Profile fields for the 14 seed doctors (sample people with stock portraits).
    name: "2026-12-doctor-profiles",
    run(db) {
      const seed = new Map(seedDoctors().map((d) => [d.id, d]));
      for (const d of db.doctors) {
        const s = seed.get(d.id);
        if (!s || s.name !== d.name) continue; // an admin replaced this person: leave the record alone
        fillMissing(d, s, DOCTOR_PROFILE_KEYS);
        // The Filipino short bio only matches if the English one was not edited.
        if (d.bioFil === undefined && d.bio === s.bio) d.bioFil = s.bioFil;
      }
    },
  },
  {
    // Verified HMO / PhilHealth / insurer list with logos; drops the four placeholder HMO entries from the first seed.
    name: "2026-12-verified-hmo",
    run(db) {
      db.hmo = db.hmo.filter((h) => !(OLD_SAMPLE_HMO_IDS.includes(h.id) && h.sample));
      const seed = seedHmo();
      const keys = ["logo", "evidenceUrl", "kind", "noteFil", "logoMaxWidth"] as const satisfies readonly (keyof HmoPartner)[];
      for (const s of seed) {
        const first = normName(s.name.split(" ")[0]);
        const existing =
          db.hmo.find((h) => h.id === s.id) ??
          db.hmo.find((h) => normName(h.name) === normName(s.name) || (first.length >= 5 && normName(h.name).startsWith(first)));
        if (existing) fillMissing(existing, s, keys);
        else db.hmo.push(structuredClone(s));
      }
      // Seed order first (PhilHealth, then HMOs A-Z, then insurers); anything an admin added keeps its place after.
      const rank = new Map(seed.map((s, i) => [s.id, i]));
      db.hmo = db.hmo
        .map((h, i) => ({ h, r: rank.get(h.id) ?? seed.length + i }))
        .sort((a, b) => a.r - b.r)
        .map((x) => x.h);
    },
  },
  {
    // Slugs, location, responsibilities and Filipino text for job openings.
    name: "2026-12-job-details",
    run(db) {
      const seed = new Map(seedJobs(new Date()).map((j) => [j.id, j]));
      for (const j of db.jobs) {
        const s = seed.get(j.id);
        if (!s || s.title !== j.title) continue;
        fillMissing(j, s, ["location", "titleFil", "responsibilities", "responsibilitiesFil", "howToApply"] as const satisfies readonly (keyof Job)[]);
        if (j.summaryFil === undefined && j.summary === s.summary) j.summaryFil = s.summaryFil;
        if (j.requirementsFil === undefined && same(j.requirements, s.requirements)) j.requirementsFil = structuredClone(s.requirementsFil);
      }
      const used = new Set<string>();
      for (const j of db.jobs) {
        let slug = j.slug || jobSlug(j);
        if (used.has(slug)) slug = `${slug}-${j.id}`;
        j.slug = slug;
        used.add(slug);
      }
    },
  },
  {
    // Facts with public sources: real tagline, PhilHealth bed count, extra phone lines, accreditations.
    name: "2026-12-verified-facts",
    run(db) {
      const s = db.settings;
      if (s.tagline === OLD_SEED_TAGLINE) {
        s.tagline = REAL_TAGLINE;
        s.taglineSourceUrl = REAL_TAGLINE_SOURCE;
      }
      const beds = s.stats.find((x) => x.label === "Patient beds");
      if (beds && beds.value === OLD_SEED_BEDS) beds.value = VERIFIED_BEDS;
      for (const p of seedPhones()) {
        const existing = s.phones.find((x) => x.tel === p.tel);
        if (!existing) s.phones.push(structuredClone(p));
        else if (existing.label === p.label) fillMissing(existing, p, ["labelFil", "sourceUrl"] as const satisfies readonly (keyof Phone)[]);
      }
      s.accreditations ??= seedAccreditations();
      s.facts ??= seedFacts();
    },
  },
  {
    // Review fixes (2026-12-01): Avega unconfirmed, Wellcare logo, no real societies or MMCC
    // facility claims on sample doctors, and no headline figure counted from sample doctors.
    name: "2026-12-review-fixes",
    run(db) {
      const seedHmoById = new Map(seedHmo().map((h) => [h.id, h]));
      const avega = db.hmo.find((h) => h.id === "hmo-avega" || normName(h.name).startsWith("avega"));
      const avegaSeed = seedHmoById.get("hmo-avega");
      if (avega && avegaSeed && avega.verified) {
        avega.verified = false;
        if (/^Listed in /.test(avega.note ?? "")) {
          avega.note = avegaSeed.note;
          avega.noteFil = avegaSeed.noteFil;
        }
      }
      const wellcare = db.hmo.find((h) => h.id === "hmo-wellcare" || normName(h.name).startsWith("wellcare"));
      const wellcareSeed = seedHmoById.get("hmo-wellcare");
      if (wellcare && wellcareSeed && !wellcare.logo) wellcare.logo = wellcareSeed.logo;

      // Sample doctors only, and only while an admin has not replaced the person.
      const seed = new Map(seedDoctors().map((d) => [d.id, d]));
      for (const d of db.doctors) {
        const s = seed.get(d.id);
        if (!s || s.name !== d.name || !d.sample) continue;
        d.memberships = [];
        d.expertise = structuredClone(s.expertise);
        d.expertiseFil = structuredClone(s.expertiseFil);
        // bioLong is dropped by the admin when the short bio is edited, so its presence means the bios are still the seed's.
        if (d.bioLong) {
          d.bio = s.bio;
          d.bioFil = s.bioFil;
          d.bioLong = structuredClone(s.bioLong);
        }
      }

      db.settings.stats = db.settings.stats.filter((x) => x.label !== "Doctors and specialists");

      // Sample posts are labelled once per page; the byline no longer carries "(sample)".
      for (const n of db.news) {
        if (n.sample && n.author.endsWith(" (sample)")) n.author = n.author.slice(0, -" (sample)".length);
      }
    },
  },
  {
    // The first seed's landmark named a neighbouring university MMCC is not affiliated with.
    // Replaced only while it is still that exact seed text (an admin's own wording stays).
    name: "2026-12-landmark-no-university",
    run(db) {
      if (OLD_SEED_LANDMARK.test(db.settings.landmark ?? "")) db.settings.landmark = SEED_LANDMARK.en;
    },
  },
  {
    // The sample outreach post spoke of "students" and a "campus" across the highway, which reads
    // as the neighbouring university. Reworded only while each line is still the first seed's text.
    name: "2026-12-outreach-post-no-campus",
    run(db) {
      const OLD_EXCERPT = "Our nurses checked the blood pressure and blood sugar of more than 150 residents and students across the highway.";
      const OLD_BODY0 = "As part of our community outreach, MMCC nurses offered free blood pressure and blood sugar checks to residents and students near our Masipit campus.";
      const post = db.news.find((n) => n.id === "news-07" && n.sample);
      if (!post) return;
      if (post.excerpt === OLD_EXCERPT) post.excerpt = "Our nurses checked the blood pressure and blood sugar of more than 150 of our neighbours in Masipit.";
      if (post.body[0] === OLD_BODY0) {
        post.body[0] = "As part of our community outreach, MMCC nurses offered free blood pressure and blood sugar checks to residents living near the hospital in Masipit.";
      }
    },
  },
  {
    // Patient-story quotes mix English and Tagalog: record the language of each seed quote so the
    // page can mark it with lang (SC 3.1.2). Seed stories only, and only while the quote is unedited.
    name: "2026-12-story-lang",
    run(db) {
      const SEED_LANG: Record<string, { lang: "en" | "fil"; start: string }> = {
        "story-01": { lang: "en", start: "From the guard at the door" },
        "story-02": { lang: "fil", start: "Dinala ako ng anak ko dito" },
        "story-03": { lang: "en", start: "My son is terrified of needles" },
        "story-04": { lang: "en", start: "My gallbladder surgery" },
      };
      for (const s of db.stories) {
        const seed = SEED_LANG[s.id];
        if (seed && s.lang === undefined && s.quote.startsWith(seed.start)) s.lang = seed.lang;
      }
    },
  },
  {
    // Used to add doctor and medical technologist demo accounts. Retired: the admin side runs with
    // the administrator account only for now (see the next migration).
    name: "2026-12-demo-clinical-accounts",
    run() {},
  },
  {
    // Administrator only, for now: remove every other sign-in account. Roles stay, so staff
    // accounts can be added again in Users and roles.
    name: "2026-12-admin-only-accounts",
    run(db) {
      db.users = db.users.filter((u) => u.role === "admin");
    },
  },
];

function pendingMigrations(db: Db): Migration[] {
  const done = new Set(db.meta?.migrations ?? []);
  return MIGRATIONS.filter((m) => !done.has(m.name));
}

/** Runs pending migrations on db in place. Returns the names applied. */
function runMigrations(db: Db): string[] {
  const pending = pendingMigrations(db);
  const applied: string[] = [];
  if (!pending.length) return applied;
  const done = [...(db.meta?.migrations ?? [])];
  for (const m of pending) {
    // Run each on a copy so a failing migration leaves no half-applied changes.
    const draft = structuredClone(db);
    try {
      m.run(draft);
    } catch (err) {
      console.error(`[db] migration ${m.name} failed; it will be retried on the next read`, err);
      continue;
    }
    Object.assign(db, draft);
    done.push(m.name);
    applied.push(m.name);
  }
  db.meta = { migrations: done };
  return applied;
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

function loadDoc(): Db {
  const row = sql().prepare("SELECT json FROM documents WHERE key = ?").get(SITE_KEY) as { json: string };
  return JSON.parse(row.json) as Db;
}

export function readDb(): Db {
  ensureSeeded();
  let db = loadDoc();
  if (pendingMigrations(db).length) {
    db = tx(() => {
      const fresh = loadDoc(); // re-read inside the write lock
      const applied = runMigrations(fresh);
      if (applied.length) {
        addLog(fresh, { actor: "System", actorType: "system", action: `Updated site data (${applied.join(", ")})`, target: "Data migration" });
        save(fresh);
      }
      return fresh;
    });
  }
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

const HOSPITAL_TABLES = ["shift_closes", "claim_drafts", "discharge_packets", "med_given", "clinical_notes", "vitals", "orders", "promissory_notes", "payments", "loas", "charges", "bed_moves", "encounters", "patients", "beds", "price_items", "counters"];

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
