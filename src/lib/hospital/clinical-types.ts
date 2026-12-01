// Shapes for the clinical chart: vital signs, notes, medicines given, doctor orders, lab results
// and the discharge packet. Safe to import from client components (no server code here).

import type { Sex } from "./types";

export type Vitals = {
  id: string;
  encounterId: string;
  takenAt: string;
  bpSys: number | null;
  bpDia: number | null;
  hr: number | null;
  rr: number | null;
  temp: number | null;
  spo2: number | null;
  pain: number | null;
  note: string;
  takenBy: string;
};

/** nursing: by the nurse; assessment and progress: by the doctor. */
export type NoteKind = "nursing" | "assessment" | "progress";

export type ClinicalNote = { id: string; encounterId: string; kind: NoteKind; text: string; writtenAt: string; writtenBy: string };

export type MedGiven = {
  id: string;
  encounterId: string;
  itemId: string;
  drug: string;
  qty: number;
  dose: string;
  route: string;
  givenAt: string;
  givenBy: string;
  chargeId: string | null;
};

export type OrderKind = "lab" | "admit" | "discharge";
/** Lab: ordered → received (specimen taken, charge posted) → released. Admit/discharge: ordered → done. */
export type OrderStatus = "ordered" | "received" | "released" | "done" | "cancelled";

export type LabValue = { key: string; label: string; value: number | null; unit: string; low: number; high: number; flag: "H" | "L" | "" };
export type LabResult = { values?: LabValue[]; text?: string };

export type Order = {
  id: string;
  orderNo: string;
  encounterId: string;
  kind: OrderKind;
  itemId: string | null;
  testCode: string;
  /** Free fields: test name, notes, diagnosis, condition, room type, attending doctor. */
  details: Record<string, string>;
  status: OrderStatus;
  priority: "routine" | "stat";
  doctorId: string;
  orderedAt: string;
  orderedBy: string;
  receivedAt: string | null;
  receivedBy: string;
  releasedAt: string | null;
  releasedBy: string;
  doneAt: string | null;
  doneBy: string;
  result: LabResult | null;
  remarks: string;
  chargeId: string | null;
  cancelReason: string;
};

export type HomeMed = { drug: string; dose: string; how: string; days: string };

export type DischargePacket = {
  id: string;
  encounterId: string;
  lang: "en" | "fil";
  summary: string;
  homeMeds: HomeMed[];
  instructions: string[];
  warningSigns: string[];
  followUpDate: string;
  followUpWith: string;
  status: "draft" | "signed";
  engine: "claude" | "rules";
  draftedAt: string;
  draftedBy: string;
  signedAt: string | null;
  signedBy: string;
  runId: string;
};

export type Chart = {
  vitals: Vitals[];
  notes: ClinicalNote[];
  meds: MedGiven[];
  orders: Order[];
  packet: DischargePacket | null;
};

/* ---------------- CBC panel ---------------- */

type Range = { low: number; high: number };
export type CbcField = { key: string; label: string; unit: string; range: Range | { M: Range; F: Range }; step: string };

/**
 * Complete blood count fields with typical adult reference ranges. Each laboratory sets its own ranges;
 * these are for the demo screen and are labelled that way wherever they appear.
 */
export const CBC_FIELDS: CbcField[] = [
  { key: "hgb", label: "Hemoglobin", unit: "g/L", range: { M: { low: 135, high: 175 }, F: { low: 120, high: 155 } }, step: "1" },
  { key: "hct", label: "Hematocrit", unit: "%", range: { M: { low: 40, high: 52 }, F: { low: 36, high: 46 } }, step: "0.1" },
  { key: "rbc", label: "Red blood cells", unit: "×10¹²/L", range: { M: { low: 4.5, high: 5.9 }, F: { low: 4.0, high: 5.2 } }, step: "0.01" },
  { key: "wbc", label: "White blood cells", unit: "×10⁹/L", range: { low: 4.5, high: 11.0 }, step: "0.1" },
  { key: "neu", label: "Neutrophils", unit: "%", range: { low: 50, high: 70 }, step: "1" },
  { key: "lym", label: "Lymphocytes", unit: "%", range: { low: 20, high: 40 }, step: "1" },
  { key: "mon", label: "Monocytes", unit: "%", range: { low: 2, high: 8 }, step: "1" },
  { key: "eos", label: "Eosinophils", unit: "%", range: { low: 1, high: 4 }, step: "1" },
  { key: "bas", label: "Basophils", unit: "%", range: { low: 0, high: 1 }, step: "1" },
  { key: "plt", label: "Platelets", unit: "×10⁹/L", range: { low: 150, high: 400 }, step: "1" },
];

export function cbcRange(f: CbcField, sex: Sex): Range {
  return "low" in f.range ? f.range : f.range[sex];
}

export function flagFor(value: number | null, r: Range): LabValue["flag"] {
  if (value === null || !Number.isFinite(value)) return "";
  return value < r.low ? "L" : value > r.high ? "H" : "";
}

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  ordered: "Ordered",
  received: "Specimen received",
  released: "Result released",
  done: "Done",
  cancelled: "Cancelled",
};

export const NOTE_KIND_LABEL: Record<NoteKind, string> = { nursing: "Nursing note", assessment: "Doctor's assessment", progress: "Progress note" };
