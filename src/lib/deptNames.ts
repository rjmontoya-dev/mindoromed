// One place for the Filipino department and specialty names, so every page (home, doctors,
// departments, conditions, search, the forms) shows the same words. Plain module: safe for
// server and client code. Names an admin renames or adds are not in the map and show as stored.

const DEPT_FIL: Record<string, string> = {
  Surgery: "Operasyon (Surgery)",
  "Laboratory and Imaging": "Laboratoryo at Imaging",
};

/** Department name in the reader's language (by the stored English name). */
export function deptName(name: string, fil: boolean): string {
  return fil ? (DEPT_FIL[name] ?? name) : name;
}

/** A doctor's specialty in the reader's language (the profile's own specialtyFil when present). */
export function specialtyName(d: { specialty: string; specialtyFil?: string }, fil: boolean): string {
  return fil && d.specialtyFil ? d.specialtyFil : d.specialty;
}

/** Extra feedback topics (beside the departments) as [value stored in English, Filipino label]. */
export const FEEDBACK_TOPICS: { value: string; fil: string }[] = [
  { value: "Billing", fil: "Billing at bayarin" },
  { value: "Front desk", fil: "Front desk at admitting" },
  { value: "Facilities", fil: "Pasilidad" },
];
