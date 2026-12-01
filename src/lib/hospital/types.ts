// Shapes for the hospital side: patients, visits (encounters), beds, charges, billing and payments.
// Money is always a whole number of centavos.

import type { RoomStatus, RoomType } from "../types";

export type Sex = "F" | "M";
export type DiscountType = "none" | "senior" | "pwd";

export type Patient = {
  id: string;
  hospitalNo: string;
  lastName: string;
  firstName: string;
  middleName: string;
  sex: Sex;
  birthDate: string; // YYYY-MM-DD
  civilStatus: string;
  phone: string;
  address: string;
  emergencyName: string;
  emergencyPhone: string;
  emergencyRelation: string;
  seniorId: string;
  pwdId: string;
  hmoProvider: string;
  hmoMemberNo: string;
  allergies: string;
  createdAt: string;
  createdBy: string;
  sample: boolean;
};

export type PatientInput = Omit<Patient, "id" | "hospitalNo" | "createdAt" | "createdBy" | "sample">;

export type EncounterType = "ER" | "OPD" | "INPATIENT";
/** open: being seen (ER or OPD); admitted: in a bed; discharged/closed: finished; cancelled: entered in error. */
export type EncounterStatus = "open" | "admitted" | "discharged" | "closed" | "cancelled";
export type ErDisposition = "" | "admitted" | "home" | "transferred" | "hama";

export type Encounter = {
  id: string;
  encNo: string;
  patientId: string;
  type: EncounterType;
  status: EncounterStatus;
  startedAt: string;
  admittedAt: string | null;
  endedAt: string | null;
  doctorId: string;
  chiefComplaint: string;
  triageLevel: number | null; // 1 (resuscitation) to 5 (non-urgent)
  erDisposition: ErDisposition;
  diagnosis: string;
  bedId: string | null;
  discountType: DiscountType;
  discountIdNo: string;
  dischargeCondition: string;
  dischargeNotes: string;
  createdBy: string;
  sample: boolean;
};

export type Bed = {
  id: string;
  code: string; // what staff call it: "401", "301-B", "ICU-2"
  room: string;
  floor: number;
  ward: string;
  type: RoomType;
  status: RoomStatus;
  note: string;
  encounterId: string | null;
  dailyRate: number;
  updatedAt: string;
  updatedBy: string;
  sample: boolean;
};

export type BedMove = { id: string; encounterId: string; bedId: string; fromAt: string; toAt: string | null; reason: string };

export type ChargeCategory = "er" | "consult" | "lab" | "imaging" | "pharmacy" | "supplies" | "procedure" | "room" | "pf" | "misc";

export type PriceItem = {
  id: string;
  code: string;
  name: string;
  category: ChargeCategory;
  price: number; // centavos
  vatable: boolean;
  active: boolean;
  sample: boolean;
};

export type Charge = {
  id: string;
  encounterId: string;
  itemId: string | null;
  description: string;
  category: ChargeCategory;
  qty: number;
  unitPrice: number;
  amount: number;
  vatable: boolean;
  doctorId: string;
  chargedAt: string;
  chargedBy: string;
  voided: boolean;
  voidReason: string;
  voidedBy: string;
};

export type LoaStatus = "requested" | "approved" | "denied" | "cancelled";

export type Loa = {
  id: string;
  encounterId: string;
  provider: string;
  memberNo: string;
  loaNo: string;
  status: LoaStatus;
  requestedAmount: number;
  approvedAmount: number;
  requestedAt: string;
  decidedAt: string | null;
  notes: string;
  createdBy: string;
};

export type PaymentMethod = "cash" | "card" | "ewallet" | "check";

export type Payment = {
  id: string;
  receiptNo: string;
  encounterId: string;
  amount: number;
  method: PaymentMethod;
  reference: string;
  payer: string;
  receivedAt: string;
  receivedBy: string;
  voided: boolean;
  voidReason: string;
};

export type PromissoryNote = {
  id: string;
  encounterId: string;
  amount: number;
  dueDate: string;
  guarantorName: string;
  guarantorPhone: string;
  guarantorRelation: string;
  createdAt: string;
  createdBy: string;
  status: "open" | "settled";
};

/* ---------------- Statement of account ---------------- */

export type SoaLine = {
  key: string;
  chargeId: string | null; // null for computed room-and-board lines
  date: string;
  description: string;
  category: ChargeCategory;
  qty: number;
  unitPrice: number;
  amount: number;
  vatable: boolean;
  discount: number; // senior/PWD discount on this line
  vatRemoved: number; // VAT taken off for senior/PWD on vatable lines
  net: number;
};

export type Soa = {
  lines: SoaLine[];
  byCategory: { category: ChargeCategory; label: string; gross: number; net: number }[];
  gross: number;
  discount: number;
  vatRemoved: number;
  netOfDiscount: number;
  hmoCovered: number;
  hmoPending: number;
  paid: number;
  promissory: number;
  balance: number;
  /** Discharge can go ahead when nothing is owed, or a promissory note covers what is left. */
  cleared: boolean;
};

/* ---------------- Views ---------------- */

export type EncounterSummary = Encounter & {
  patient: Pick<Patient, "id" | "hospitalNo" | "lastName" | "firstName" | "middleName" | "sex" | "birthDate" | "hmoProvider" | "seniorId" | "pwdId" | "allergies">;
  bedCode: string | null;
  doctorName: string;
  balance: number;
  gross: number;
  pendingLoas: number;
  /** Nothing owed, or a promissory note covers the balance. */
  cleared: boolean;
};

export type BedView = Bed & {
  patient: { name: string; hospitalNo: string; encounterId: string; encNo: string; since: string; doctorName: string; diagnosis: string } | null;
};

export type Census = {
  date: string;
  inpatients: number;
  erNow: number;
  opdToday: number;
  admittedToday: number;
  dischargedToday: number;
  bedsTotal: number;
  bedsOccupied: number;
  bedsAvailable: number;
  occupancyRate: number;
  collectedToday: number;
  collectedByMethod: Record<PaymentMethod, number>;
  chargesToday: number;
  openBalances: number;
  pendingLoas: number;
  byType: { type: RoomType; total: number; occupied: number; available: number }[];
  last7: { date: string; admissions: number; discharges: number; collected: number }[];
};
