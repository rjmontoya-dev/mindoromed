import { readBody } from "@/lib/api";
import { startVisit } from "@/lib/hospital/actions";
import { HOSPITAL_AREAS, run, staffFor } from "@/lib/hospital/api";
import { listEncounters } from "@/lib/hospital/queries";
import type { Encounter } from "@/lib/hospital/types";

export const dynamic = "force-dynamic";

const STATUSES: Encounter["status"][] = ["open", "admitted", "discharged", "closed", "cancelled"];
const TYPES: Encounter["type"][] = ["ER", "OPD", "INPATIENT"];

/** GET ?status=open,admitted&type=ER&balance=1 */
export async function GET(request: Request) {
  const auth = await staffFor(HOSPITAL_AREAS);
  if ("response" in auth) return auth.response;
  const sp = new URL(request.url).searchParams;
  const list = <T extends string>(key: string, allowed: T[]) => (sp.get(key) ?? "").split(",").filter((v): v is T => allowed.includes(v as T));
  return run(() => ({
    encounters: listEncounters({ status: list("status", STATUSES), type: list("type", TYPES), withBalance: sp.get("balance") === "1" }),
  }));
}

/** Start an ER arrival or a clinic visit for a registered patient. */
export async function POST(request: Request) {
  const body = await readBody<{ patientId?: string; type?: string; chiefComplaint?: string; triageLevel?: number; doctorId?: string }>(request);
  const type = body?.type === "OPD" ? "OPD" : "ER";
  const auth = await staffFor(type === "ER" ? ["er"] : ["patients"]);
  if ("response" in auth) return auth.response;
  return run(() => ({
    encounter: startVisit(String(body?.patientId ?? ""), { type, chiefComplaint: String(body?.chiefComplaint ?? ""), triageLevel: Number(body?.triageLevel) || null, doctorId: body?.doctorId ? String(body.doctorId) : undefined }, auth.user.name),
  }));
}
