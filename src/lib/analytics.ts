// Simple website visit counting, kept in the hospital's own database. No cookies and no IP address
// is stored: a visitor is an anonymous code made from the day, the connection and the browser, so
// the same person counts once a day and cannot be traced back.

import "server-only";
import { createHash } from "node:crypto";
import { getCondition } from "@/lib/conditions";
import { readDb } from "@/lib/db";
import { doctorSlug, findDoctorBySlug, findJobBySlug } from "@/lib/doctors";
import { PAGE_TEXT } from "@/lib/pageText";
import { sql, tx } from "@/lib/sqlite";

export type Device = "phone" | "tablet" | "computer";
export type Range = "today" | "7" | "30";
export const RANGES: { key: Range; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "7", label: "Last 7 days" },
  { key: "30", label: "Last 30 days" },
];

const SECRET = process.env.SESSION_SECRET || "mmcc-local-demo-secret-change-me";
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|discord|curl|wget|python|headless|lighthouse/i;

/** Calendar day in Manila, as YYYY-MM-DD. */
export function manilaDay(d = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

export function deviceOf(ua: string): Device {
  if (/ipad|tablet|kindle|silk|playbook|(android(?!.*mobile))/i.test(ua)) return "tablet";
  if (/mobi|iphone|ipod|android|blackberry|opera mini|iemobile/i.test(ua)) return "phone";
  return "computer";
}

export const isBot = (ua: string) => !ua || BOT.test(ua);

/** A public page path worth counting, or null (admin, API, files, odd input). */
export function cleanPath(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const path = raw.split(/[?#]/)[0].slice(0, 200);
  if (!path.startsWith("/") || /^\/(admin|api|_next)(\/|$)/.test(path) || !/^[\w\-/.%]*$/.test(path) || /\.\w{2,4}$/.test(path)) return null;
  return path.length > 1 ? path.replace(/\/+$/, "") : "/";
}

export function recordView(path: string, ip: string, ua: string) {
  const day = manilaDay();
  const visitor = createHash("sha256").update(`${day}|${ip}|${ua}|${SECRET}`).digest("hex").slice(0, 16);
  sql()
    .prepare("INSERT INTO page_views (at, day, path, visitor, device, sample) VALUES (?, ?, ?, ?, ?, 0)")
    .run(new Date().toISOString(), day, path, visitor, deviceOf(ua));
}

/** Readable name for a page path, e.g. "/doctors/ramon-villareal" → "Doctor: Dr. Ramon T. Villareal". */
export function pageLabel(path: string): string {
  const main = PAGE_TEXT.find((p) => p.path === path && !p.shared);
  if (main) return path === "/" ? "Home" : main.label;
  const [, section, slug] = path.split("/");
  const pretty = (s: string) => decodeURIComponent(s).replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  if (!slug) return pretty(section ?? path);
  const db = readDb();
  switch (section) {
    case "doctors":
      return `Doctor: ${findDoctorBySlug(db, slug)?.name ?? pretty(slug)}`;
    case "conditions":
      return `Health guide: ${getCondition(slug)?.name.en ?? pretty(slug)}`;
    case "careers":
      return `Job: ${findJobBySlug(db, slug)?.title ?? pretty(slug)}`;
    case "news":
      return `News: ${pretty(slug)}`;
    default:
      return `${pretty(section)}: ${pretty(slug)}`;
  }
}

export type Stats = {
  visitors: number;
  views: number;
  devices: { device: Device; visitors: number }[];
  pages: { path: string; label: string; views: number; visitors: number }[];
  sample: boolean;
};

/** Counts for the range. A visitor counts once a day, so a 7-day figure adds up the daily visitors. */
export function getStats(range: Range): Stats {
  seedSampleViews();
  const days = range === "today" ? 1 : Number(range);
  const from = manilaDay(new Date(Date.now() - (days - 1) * 86_400_000));
  const db = sql();
  const totals = db
    .prepare("SELECT count(*) AS views, count(DISTINCT day || visitor) AS visitors, max(sample) AS sample FROM page_views WHERE day >= ?")
    .get(from) as { views: number; visitors: number; sample: number | null };
  const devices = db
    .prepare("SELECT device, count(DISTINCT day || visitor) AS visitors FROM page_views WHERE day >= ? GROUP BY device")
    .all(from) as { device: Device; visitors: number }[];
  const pages = db
    .prepare("SELECT path, count(*) AS views, count(DISTINCT day || visitor) AS visitors FROM page_views WHERE day >= ? GROUP BY path ORDER BY views DESC, path")
    .all(from) as { path: string; views: number; visitors: number }[];
  const order: Device[] = ["phone", "computer", "tablet"];
  return {
    visitors: totals.visitors,
    views: totals.views,
    devices: order.map((d) => ({ device: d, visitors: devices.find((x) => x.device === d)?.visitors ?? 0 })),
    pages: pages.map((p) => ({ ...p, label: pageLabel(p.path) })),
    sample: totals.sample === 1,
  };
}

/**
 * Demo only: 30 days of made-up visits, marked sample, so the page is not empty for the
 * presentation. Runs once, when nothing has been counted yet. Delete rows with sample = 1 before
 * going live.
 */
function seedSampleViews() {
  const db = sql();
  if ((db.prepare("SELECT count(*) AS n FROM page_views").get() as { n: number }).n > 0) return;
  const data = readDb();
  const weighted: [string, number][] = [
    ["/", 30], ["/doctors", 16], ["/services", 10], ["/contact", 9], ["/appointment", 7], ["/departments", 6],
    ["/conditions", 5], ["/patient-guide", 5], ["/news", 4], ["/careers", 4], ["/about", 3], ["/feedback", 1],
    ...data.doctors.slice(0, 5).map((d) => [`/doctors/${doctorSlug(d)}`, 2] as [string, number]),
    ["/conditions/dengue", 3], ["/conditions/hypertension", 2], ["/conditions/fever-in-children", 2],
  ];
  const total = weighted.reduce((t, [, w]) => t + w, 0);
  // Small seeded random generator, so the sample looks the same on every machine.
  let seed = 20261202;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  const pick = () => {
    let r = rnd() * total;
    for (const [p, w] of weighted) if ((r -= w) < 0) return p;
    return "/";
  };
  const insert = db.prepare("INSERT INTO page_views (at, day, path, visitor, device, sample) VALUES (?, ?, ?, ?, ?, 1)");
  tx(() => {
    for (let back = 29; back >= 0; back--) {
      const date = new Date(Date.now() - back * 86_400_000);
      const day = manilaDay(date);
      const weekend = [0, 6].includes(new Date(`${day}T12:00:00+08:00`).getUTCDay());
      const visitors = Math.round((weekend ? 35 : 60) + rnd() * 40);
      for (let v = 0; v < visitors; v++) {
        const r = rnd();
        const device: Device = r < 0.72 ? "phone" : r < 0.94 ? "computer" : "tablet";
        const id = `sample-${day}-${v}`;
        const pages = 1 + Math.floor(rnd() * 4);
        for (let i = 0; i < pages; i++) {
          const at = new Date(`${day}T${String(7 + Math.floor(rnd() * 15)).padStart(2, "0")}:${String(Math.floor(rnd() * 60)).padStart(2, "0")}:00+08:00`);
          insert.run(at.toISOString(), day, i === 0 && rnd() < 0.5 ? "/" : pick(), id, device);
        }
      }
    }
  });
}
