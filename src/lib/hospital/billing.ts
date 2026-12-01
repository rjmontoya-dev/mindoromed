// Billing arithmetic. Pure functions, safe on server and client, all in centavos.
//
// Senior citizen and PWD rule used here (demo calculation, to be confirmed with MMCC's accountant):
// - VAT-able items: VAT is removed first (price / 1.12), then 20% off the VAT-exclusive amount.
// - VAT-exempt items: 20% off the price.
// HMO coverage is applied after the discount, up to the total of approved letters of authorization.

import type { ChargeCategory, DiscountType, Payment, PaymentMethod, PromissoryNote, Soa, SoaLine } from "./types";

export const CATEGORY_LABEL: Record<ChargeCategory, string> = {
  er: "Emergency room",
  consult: "Consultation",
  lab: "Laboratory",
  imaging: "Imaging",
  pharmacy: "Medicines",
  supplies: "Medical supplies",
  procedure: "Procedures",
  room: "Room and board",
  pf: "Professional fees",
  misc: "Other charges",
};

export const CATEGORY_ORDER: ChargeCategory[] = ["room", "er", "consult", "lab", "imaging", "pharmacy", "supplies", "procedure", "misc", "pf"];

export const METHOD_LABEL: Record<PaymentMethod, string> = { cash: "Cash", card: "Debit/credit card", ewallet: "E-wallet", check: "Check" };

export const DISCOUNT_LABEL: Record<DiscountType, string> = { none: "No discount", senior: "Senior citizen", pwd: "Person with disability" };

const VAT = 0.12;
const RATE = 0.2;

export function peso(centavos: number, opts: { sign?: boolean } = {}) {
  const value = Math.abs(centavos) / 100;
  const text = `₱${value.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  if (centavos < 0) return `−${text}`;
  return opts.sign && centavos > 0 ? `+${text}` : text;
}

/** "1,250.50" or "1250.5" → 125050 centavos. Returns null if not a valid amount. */
export function toCentavos(input: string | number): number | null {
  const text = String(input).replace(/[₱,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return null;
  const [whole, frac = ""] = text.split(".");
  return Number(whole) * 100 + Number(frac.padEnd(2, "0"));
}

export function lineDiscount(amount: number, vatable: boolean, type: DiscountType): { discount: number; vatRemoved: number } {
  if (type === "none" || amount <= 0) return { discount: 0, vatRemoved: 0 };
  if (vatable) {
    const base = Math.round(amount / (1 + VAT));
    return { vatRemoved: amount - base, discount: Math.round(base * RATE) };
  }
  return { vatRemoved: 0, discount: Math.round(amount * RATE) };
}

export type SoaInput = {
  lines: Omit<SoaLine, "discount" | "vatRemoved" | "net">[];
  discountType: DiscountType;
  approvedHmo: number;
  requestedHmo: number;
  payments: Pick<Payment, "amount" | "voided">[];
  promissory: Pick<PromissoryNote, "amount" | "status">[];
};

export function computeSoa(input: SoaInput): Soa {
  const lines: SoaLine[] = input.lines.map((l) => {
    const { discount, vatRemoved } = lineDiscount(l.amount, l.vatable, input.discountType);
    return { ...l, discount, vatRemoved, net: l.amount - discount - vatRemoved };
  });
  const sum = (f: (l: SoaLine) => number) => lines.reduce((t, l) => t + f(l), 0);
  const gross = sum((l) => l.amount);
  const discount = sum((l) => l.discount);
  const vatRemoved = sum((l) => l.vatRemoved);
  const netOfDiscount = gross - discount - vatRemoved;
  const hmoCovered = Math.min(input.approvedHmo, netOfDiscount);
  const paid = input.payments.filter((p) => !p.voided).reduce((t, p) => t + p.amount, 0);
  const promissory = input.promissory.filter((p) => p.status === "open").reduce((t, p) => t + p.amount, 0);
  const balance = netOfDiscount - hmoCovered - paid;

  const byCategory = CATEGORY_ORDER.map((category) => {
    const ls = lines.filter((l) => l.category === category);
    return { category, label: CATEGORY_LABEL[category], gross: ls.reduce((t, l) => t + l.amount, 0), net: ls.reduce((t, l) => t + l.net, 0) };
  }).filter((c) => c.gross > 0);

  return {
    lines,
    byCategory,
    gross,
    discount,
    vatRemoved,
    netOfDiscount,
    hmoCovered,
    hmoPending: input.requestedHmo,
    paid,
    promissory,
    balance,
    cleared: balance <= 0 || promissory >= balance,
  };
}

/** Nights in a bed, counted the way hotels and hospitals usually do: started days, at least one. */
export function billableDays(fromIso: string, toIso: string) {
  const ms = new Date(toIso).getTime() - new Date(fromIso).getTime();
  return Math.max(1, Math.ceil(ms / 86_400_000));
}

export function age(birthDate: string, at = new Date()) {
  const b = new Date(`${birthDate}T00:00:00`);
  let years = at.getFullYear() - b.getFullYear();
  const m = at.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && at.getDate() < b.getDate())) years--;
  if (years > 0) return `${years} y`;
  const months = (at.getFullYear() - b.getFullYear()) * 12 + at.getMonth() - b.getMonth() - (at.getDate() < b.getDate() ? 1 : 0);
  if (months > 0) return `${months} mo`;
  const days = Math.max(0, Math.floor((at.getTime() - b.getTime()) / 86_400_000));
  return `${days} d`;
}

export function fullName(p: { lastName: string; firstName: string; middleName?: string }) {
  return `${p.lastName}, ${p.firstName}${p.middleName ? ` ${p.middleName.charAt(0)}.` : ""}`;
}

export const TRIAGE: Record<number, { label: string; color: string; soft: string }> = {
  1: { label: "Resuscitation", color: "#b3121f", soft: "#fde4e6" },
  2: { label: "Emergent", color: "#e0561a", soft: "#fdebe1" },
  3: { label: "Urgent", color: "#c99400", soft: "#fff5d6" },
  4: { label: "Less urgent", color: "#12916b", soft: "#e3f6ef" },
  5: { label: "Non-urgent", color: "#1a6fb5", soft: "#e6f1fb" },
};
