// Payer names for the admin HMO pickers (datalist suggestions; staff can still type any name).
// Client-safe. Matches the verified list in seed.ts `seedHmo()`; PhilHealth is billed separately.

// Avega Managed Care is left out until MMCC confirms it (see public/images/hmo/sources.json).
export const ACCEPTED_HMO_NAMES = [
  "Cocolife Healthcare",
  "Insular Health Care (iCare)",
  "Intellicare",
  "MediCard Philippines",
  "Medocare",
  "Pacific Cross",
  "Wellcare",
  "Allianz PNB Life",
];

/** Confirmed private payers (HMOs and insurers) with a recorded public source; PhilHealth is not counted. */
export function payerCount(hmo: { verified: boolean; sample?: boolean; evidenceUrl?: string; kind?: string }[]) {
  return hmo.filter((h) => h.verified && !h.sample && Boolean(h.evidenceUrl) && h.kind !== "government").length;
}
