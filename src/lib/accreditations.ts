import type { Accreditation } from "./types";

/** Today's date in Manila as YYYY-MM-DD (en-CA formats as ISO). */
export function manilaIsoDate(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/**
 * Accreditations still backed by their source: no expiry printed, or the expiry is
 * today or later (Manila date). An expired entry is no longer a verified fact, so it
 * drops off the public pages until someone records the renewal.
 */
export function currentAccreditations(list: Accreditation[] | undefined, now = new Date()): Accreditation[] {
  const today = manilaIsoDate(now);
  return (list ?? []).filter((a) => !a.validUntil || a.validUntil >= today);
}
