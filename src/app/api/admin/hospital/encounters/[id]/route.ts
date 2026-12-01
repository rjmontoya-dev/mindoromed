import { fail, readBody } from "@/lib/api";
import {
  HospitalError, addCharge, addPromissoryNote, admit, closeClinicVisit, decideLoa, discharge, erDisposition, recordPayment, requestLoa,
  setDiscount, transfer, updateVisit, voidCharge, voidPayment,
} from "@/lib/hospital/actions";
import { HOSPITAL_AREAS, money, run, staffFor } from "@/lib/hospital/api";
import { getAccount } from "@/lib/hospital/queries";
import type { DiscountType, PaymentMethod } from "@/lib/hospital/types";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/** The full account for one visit: patient, charges, statement of account, HMO, payments. */
export async function GET(_request: Request, { params }: Ctx) {
  const auth = await staffFor(HOSPITAL_AREAS);
  if ("response" in auth) return auth.response;
  const account = getAccount((await params).id);
  return account ? Response.json({ account }) : fail("Visit not found.", 404);
}

/** Which role may run each action on a visit. */
const AREA: Record<string, string[]> = {
  update: ["er", "admissions"],
  admit: ["admissions"],
  transfer: ["admissions"],
  disposition: ["er"],
  close: ["patients", "billing"],
  discharge: ["admissions"],
  charge: ["charges"],
  voidCharge: ["charges", "billing"],
  discount: ["billing"],
  loaRequest: ["billing"],
  loaDecide: ["billing"],
  payment: ["cashier"],
  voidPayment: ["cashier"],
  promissory: ["billing", "cashier"],
};

export async function POST(request: Request, { params }: Ctx) {
  const { id } = await params;
  const b = (await readBody<Record<string, unknown>>(request)) ?? {};
  const action = String(b.action ?? "");
  if (!AREA[action]) return fail("Unknown action.");
  const auth = await staffFor(AREA[action]);
  if ("response" in auth) return auth.response;
  const actor = auth.user.name;
  const s = (key: string) => (typeof b[key] === "string" ? (b[key] as string) : "");

  return run(() => {
    switch (action) {
      case "update":
        return { encounter: updateVisit(id, { triageLevel: b.triageLevel === undefined ? undefined : Number(b.triageLevel), doctorId: b.doctorId === undefined ? undefined : s("doctorId"), diagnosis: b.diagnosis === undefined ? undefined : s("diagnosis") }, actor) };
      case "admit":
        return { encounter: admit({ encounterId: id, bedId: s("bedId"), doctorId: s("doctorId"), diagnosis: s("diagnosis") }, actor) };
      case "transfer":
        return { encounter: transfer(id, s("bedId"), s("reason"), actor) };
      case "disposition": {
        const d = s("disposition");
        if (d !== "home" && d !== "transferred" && d !== "hama") throw new HospitalError("Choose where the patient is going.");
        return { encounter: erDisposition(id, d, s("notes"), actor) };
      }
      case "close":
        return { encounter: closeClinicVisit(id, actor) };
      case "discharge":
        return { encounter: discharge(id, { condition: s("condition"), notes: s("notes"), diagnosis: b.diagnosis === undefined ? undefined : s("diagnosis") }, actor) };
      case "charge":
        return { charge: addCharge(id, { itemId: s("itemId"), qty: Number(b.qty ?? 1), doctorId: s("doctorId") || undefined }, actor) };
      case "voidCharge":
        return voidCharge(s("chargeId"), s("reason"), actor);
      case "discount":
        return setDiscount(id, s("type") as DiscountType, s("idNo"), actor);
      case "loaRequest":
        return { loa: requestLoa(id, { provider: s("provider"), memberNo: s("memberNo"), requestedAmount: money(b.requestedAmount, "amount to request"), notes: s("notes") }, actor) };
      case "loaDecide": {
        const status = s("status");
        if (status !== "approved" && status !== "denied" && status !== "cancelled") throw new HospitalError("Choose approved, denied or cancelled.");
        return decideLoa(s("loaId"), { status, approvedAmount: status === "approved" ? money(b.approvedAmount, "approved amount") : 0, loaNo: s("loaNo"), notes: s("notes") }, actor);
      }
      case "payment":
        return { payment: recordPayment(id, { amount: money(b.amount), method: s("method") as PaymentMethod, reference: s("reference"), payer: s("payer") }, actor) };
      case "voidPayment":
        return voidPayment(s("paymentId"), s("reason"), actor);
      case "promissory":
        return { note: addPromissoryNote(id, { amount: money(b.amount), dueDate: s("dueDate"), guarantorName: s("guarantorName"), guarantorPhone: s("guarantorPhone"), guarantorRelation: s("guarantorRelation") }, actor) };
    }
  });
}
