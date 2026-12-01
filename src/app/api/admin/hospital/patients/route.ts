import { readBody } from "@/lib/api";
import { cleanPatientInput, registerPatient } from "@/lib/hospital/actions";
import { HOSPITAL_AREAS, run, staffFor } from "@/lib/hospital/api";
import { searchPatients } from "@/lib/hospital/queries";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await staffFor(HOSPITAL_AREAS);
  if ("response" in auth) return auth.response;
  const q = new URL(request.url).searchParams.get("q") ?? "";
  return run(() => ({ patients: searchPatients(q.slice(0, 80)) }));
}

export async function POST(request: Request) {
  const auth = await staffFor(["patients"]);
  if ("response" in auth) return auth.response;
  const body = await readBody(request);
  return run(() => registerPatient(cleanPatientInput(body ?? {}), auth.user.name, { force: body?.force === true }));
}
