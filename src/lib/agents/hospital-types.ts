// Shapes for the five hospital-side agents and the screens that show their work.
// Safe to import from client components.

import type { HomeMed } from "../hospital/clinical-types";
import type { PatientInput } from "../hospital/types";
import type { Engine, Lang } from "./types";

/* ---------------- Registration helper (Admitting) ---------------- */

export type RegistrationFields = Partial<Pick<PatientInput, "lastName" | "firstName" | "middleName" | "sex" | "birthDate" | "address" | "civilStatus" | "seniorId" | "pwdId">>;

export type DuplicateHit = {
  id: string;
  hospitalNo: string;
  name: string;
  birthDate: string;
  phone: string;
  /** likely: same birth date and a near-identical name. possible: same name, or same phone. */
  level: "likely" | "possible";
  reason: string;
};

export type RegistrationResult = {
  fields: RegistrationFields;
  /** What kind of ID it looked like, e.g. "Senior citizen ID". Empty when unknown. */
  idType: string;
  /** Fields the agent could not read and the clerk must fill in. */
  missing: string[];
  notes: string[];
  duplicates: DuplicateHit[];
  engine: Engine;
};

/* ---------------- Discharge packet (Doctor / Nurse) ---------------- */

export type DischargeDraft = {
  lang: Lang;
  summary: string;
  homeMeds: HomeMed[];
  instructions: string[];
  warningSigns: string[];
  followUpDate: string;
  followUpWith: string;
  engine: Engine;
};

/* ---------------- Charge capture checker (Billing) ---------------- */

export type ChargeFinding = {
  kind: "missed" | "duplicate" | "check";
  severity: "warn" | "info";
  text: string;
  /** For "missed": the price-list item to post. */
  itemId?: string;
  qty?: number;
  /** For "duplicate": the extra charge to remove. */
  chargeId?: string;
};

export type ChargeCheck = {
  summary: string;
  findings: ChargeFinding[];
  checked: { orders: number; labs: number; meds: number; roomDays: number; charges: number };
  engine: Engine;
};

/* ---------------- PhilHealth and HMO claims prep (Billing) ---------------- */

export type ClaimField = { label: string; value: string; ok: boolean };

export type ClaimPrep = {
  philhealth: {
    fields: ClaimField[];
    /** Suggested ICD-10 code for the final diagnosis; a coder confirms it. */
    icd10: string;
    icd10Label: string;
    /** SAMPLE case-rate amount in centavos for the demo, not a PhilHealth rate. 0 when none matched. */
    caseRateAmount: number;
    caseRateLabel: string;
    /** What the deduction would be on this bill (capped at what is still owed), centavos. */
    deduction: number;
  };
  hmo: { provider: string; memberNo: string; requestAmount: number; letter: string } | null;
  missingDocs: string[];
  notes: string[];
  engine: Engine;
};

/* ---------------- Cashier close-out reconciler (Cashier) ---------------- */

export type CloseOutLine = { method: string; expected: number; counted: number; difference: number };

export type CloseOut = {
  cashier: string;
  startedAt: string;
  endedAt: string;
  lines: CloseOutLine[];
  receipts: { first: string; last: string; count: number; voided: string[]; gaps: string[] };
  difference: number;
  flags: { level: "warn" | "info"; text: string }[];
  explanation: string;
  engine: Engine;
};
