import { readBody } from "@/lib/api";
import { admit } from "@/lib/hospital/actions";
import { run, staffFor } from "@/lib/hospital/api";

/** Direct admission of a registered patient (planned admissions, not from the ER). */
export async function POST(request: Request) {
  const auth = await staffFor(["admissions"]);
  if ("response" in auth) return auth.response;
  const b = (await readBody<Record<string, string>>(request)) ?? {};
  return run(() => ({
    encounter: admit({ patientId: String(b.patientId ?? ""), bedId: String(b.bedId ?? ""), doctorId: String(b.doctorId ?? ""), diagnosis: String(b.diagnosis ?? ""), chiefComplaint: String(b.chiefComplaint ?? "") }, auth.user.name),
  }));
}
