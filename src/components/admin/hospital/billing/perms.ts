// Server-side: what the signed-in role may do on the billing screens.

import "server-only";
import { redirect } from "next/navigation";
import { can, getSessionUser, type SessionUser } from "@/lib/auth";
import type { Perms } from "./common";

// Areas that open patient-level data. "census" is left out: the management view sees totals only.
export const HOSPITAL_AREAS = ["patients", "er", "admissions", "rooms", "charges", "billing", "cashier", "chart", "orders"];

export function permsFor(user: SessionUser): Perms {
  return {
    charges: can(user, "charges"),
    billing: can(user, "billing"),
    cashier: can(user, "cashier"),
    admissions: can(user, "admissions"),
    er: can(user, "er"),
    patients: can(user, "patients"),
    chart: can(user, "chart"),
    orders: can(user, "orders"),
  };
}

/** For pages: signed-in staff who can open at least one of the areas. */
export async function requireAnyArea(areas: string[] = HOSPITAL_AREAS): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/admin/login");
  if (!areas.some((a) => can(user, a))) redirect("/admin?denied=1");
  return user;
}
