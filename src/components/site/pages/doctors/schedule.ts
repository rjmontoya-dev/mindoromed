// Clinic-schedule helpers shared by the doctors directory and the doctor profile.
// Client-safe: no DB or file access.

import { doctorPhoto } from "@/lib/doctors";
import { DAY_ORDER, todayKey } from "@/lib/format";
import type { Day, Doctor } from "@/lib/types";

/** Day of the week at the hospital (Asia/Manila), whatever the server's or browser's time zone. */
export function manilaToday(): Day {
  return todayKey(new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Manila" })));
}

export type NextClinic = Doctor["schedule"][number] & { isToday: boolean };

/** Today's slot, or the next clinic day in the coming week (null when there is no schedule). */
export function nextClinic(schedule: Doctor["schedule"], today: Day): NextClinic | null {
  const start = DAY_ORDER.indexOf(today);
  for (let i = 0; i < 7; i++) {
    const day = DAY_ORDER[(start + i) % 7];
    const slot = schedule.find((s) => s.day === day);
    if (slot) return { ...slot, isToday: i === 0 };
  }
  return null;
}

/** Stock portraits shipped for the sample roster (see public/images/doctors/credits.json). */
export function isStockPortrait(d: Pick<Doctor, "id"> & { photo?: string; sample?: boolean }): boolean {
  return Boolean(doctorPhoto(d)?.startsWith("/images/doctors/doc-"));
}
