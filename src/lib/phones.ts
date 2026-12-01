// Phone lines looked up by number, never by position: admins can reorder or rename lines,
// and the "Information" line (index 1 in the first seed) has no public source yet.
import type { Phone } from "./types";

/** Emergency and main line, from the hospital's Facebook page (seed.ts seedPhones). */
export const MAIN_TEL = "+639175678103";
/** Clinic appointments line, from the hospital's own clinic poster (seed.ts seedPhones). */
export const CLINIC_TEL = "+639175678412";

/** The verified main line (falls back to any emergency line, then the first one). */
export function mainPhone(phones: Phone[]): Phone {
  return phones.find((p) => p.tel === MAIN_TEL) ?? phones.find((p) => p.emergency) ?? phones[0];
}

/** The verified clinic appointments line, for schedule and rate questions; falls back to the main line. */
export function clinicPhone(phones: Phone[]): Phone {
  return phones.find((p) => p.tel === CLINIC_TEL) ?? mainPhone(phones);
}
