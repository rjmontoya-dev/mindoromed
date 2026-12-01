// Formatting helpers safe to use on both server and client.

import type { Day, Doctor, Room, RoomStatus, RoomType } from "./types";

export const DAY_ORDER: Day[] = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const DAY_LONG: Record<Day, string> = {
  Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday", Fri: "Friday", Sat: "Saturday", Sun: "Sunday",
};

/** No-break space: keeps "12:00" and "PM" on one line. */
const NBSP = " ";

export function time12(t: string) {
  const [h, m] = t.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")}${NBSP}${suffix}`;
}

/** Stored hours text ("Mon to Sat, 8:00 AM to 5:00 PM"): glue each time to its AM/PM so a line never breaks inside one. */
export function keepTimes(text: string) {
  return text.replace(/(\d{1,2}:\d{2}) (AM|PM|noon)/g, `$1${NBSP}$2`);
}

/** "Mon, Wed, Fri · 9:00 AM – 12:00 PM" (groups days that share the same hours). */
export function scheduleLines(schedule: Doctor["schedule"]): { days: string; hours: string }[] {
  const groups = new Map<string, Day[]>();
  for (const s of schedule) {
    const key = `${s.start}-${s.end}`;
    groups.set(key, [...(groups.get(key) ?? []), s.day]);
  }
  return [...groups.entries()].map(([key, days]) => {
    const [start, end] = key.split("-");
    const sorted = days.sort((a, b) => DAY_ORDER.indexOf(a) - DAY_ORDER.indexOf(b));
    return { days: compactDays(sorted), hours: `${time12(start)} – ${time12(end)}` };
  });
}

function compactDays(days: Day[]) {
  if (days.length >= 3) {
    const idx = days.map((d) => DAY_ORDER.indexOf(d));
    const consecutive = idx.every((v, i) => i === 0 || v === idx[i - 1] + 1);
    if (consecutive) return `${days[0]} to ${days[days.length - 1]}`;
  }
  return days.join(", ");
}

export function todayKey(date = new Date()): Day {
  return DAY_ORDER[(date.getDay() + 6) % 7];
}

export function formatDate(iso: string, opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" }, locale: "en-PH" | "fil-PH" = "en-PH") {
  return new Intl.DateTimeFormat(locale, { timeZone: "Asia/Manila", ...opts }).format(new Date(iso));
}

export function formatDateTime(iso: string) {
  return formatDate(iso, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export function timeAgo(iso: string, now = Date.now()) {
  const mins = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

export const STATUS_META: Record<RoomStatus, { label: string; color: string; soft: string; text: string }> = {
  available: { label: "Available", color: "#12916b", soft: "#e3f6ef", text: "#0b6b4e" },
  occupied: { label: "Occupied", color: "#1b2a6b", soft: "#e6eaf7", text: "#1b2a6b" },
  cleaning: { label: "Cleaning", color: "#d99a00", soft: "#fff5d6", text: "#7a5600" },
  reserved: { label: "Reserved", color: "#7a4fd0", soft: "#efe8fb", text: "#5a34a8" },
  maintenance: { label: "Maintenance", color: "#7c8598", soft: "#eceff4", text: "#4d5567" },
};

export const ROOM_TYPES: RoomType[] = ["Ward", "Semi-private", "Private", "Suite", "ICU", "NICU"];

export type Occupancy = {
  total: number;
  byStatus: Record<RoomStatus, number>;
  byType: { type: RoomType; total: number; available: number; occupied: number }[];
  /** Occupied rooms as a share of rooms in service (maintenance excluded), 0–100. */
  rate: number;
  /** Rooms in "cleaning" for longer than `staleHours`. */
  staleCleaning: Room[];
};

export function occupancy(rooms: Room[], staleHours = 3, now = Date.now()): Occupancy {
  const byStatus: Record<RoomStatus, number> = { available: 0, occupied: 0, cleaning: 0, reserved: 0, maintenance: 0 };
  for (const r of rooms) byStatus[r.status]++;
  const inService = rooms.length - byStatus.maintenance;
  return {
    total: rooms.length,
    byStatus,
    byType: ROOM_TYPES.map((type) => {
      const list = rooms.filter((r) => r.type === type);
      return {
        type,
        total: list.length,
        available: list.filter((r) => r.status === "available").length,
        occupied: list.filter((r) => r.status === "occupied").length,
      };
    }).filter((t) => t.total > 0),
    rate: inService ? Math.round((byStatus.occupied / inService) * 100) : 0,
    staleCleaning: rooms.filter((r) => r.status === "cleaning" && now - new Date(r.updatedAt).getTime() > staleHours * 3600_000),
  };
}
