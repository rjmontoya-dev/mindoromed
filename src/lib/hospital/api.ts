// Shared pieces for the hospital route handlers.

import "server-only";
import { fail } from "../api";
import { can, getSessionUser, type SessionUser } from "../auth";
import { toCentavos } from "./billing";
import { HospitalError } from "./actions";

/** Signed-in staff who may open at least one of the given areas. */
export async function staffFor(areas: string[]): Promise<{ user: SessionUser } | { response: Response }> {
  const user = await getSessionUser();
  if (!user) return { response: fail("Please sign in.", 401) };
  if (!areas.some((a) => can(user, a))) return { response: fail("Your role cannot do this.", 403) };
  return { user };
}

// Areas that open patient-level data. "census" is left out: the management view sees totals only.
export const HOSPITAL_AREAS = ["patients", "er", "admissions", "rooms", "charges", "billing", "cashier", "chart", "orders"];

/** Runs a hospital action and turns its errors into clean JSON responses. */
export async function run<T>(fn: () => T | Promise<T>): Promise<Response> {
  try {
    const result = await fn();
    return Response.json(result ?? { ok: true });
  } catch (err) {
    if (err instanceof HospitalError) return fail(err.message, err.status);
    console.error("[hospital]", err);
    return fail("Something went wrong while saving. Nothing was changed.", 500);
  }
}

/** Amounts arrive from forms as pesos ("1,250.50"); store them as centavos. */
export function money(value: unknown, field = "amount"): number {
  const c = toCentavos(typeof value === "number" ? value.toFixed(2) : String(value ?? ""));
  if (c === null) throw new HospitalError(`Enter a valid ${field} in pesos.`);
  return c;
}
