import { fail, readBody } from "@/lib/api";
import { cleanPatientInput, updatePatient } from "@/lib/hospital/actions";
import { HOSPITAL_AREAS, run, staffFor } from "@/lib/hospital/api";
import { getPatientDetail } from "@/lib/hospital/queries";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await staffFor(HOSPITAL_AREAS);
  if ("response" in auth) return auth.response;
  const detail = getPatientDetail((await params).id);
  return detail ? Response.json(detail) : fail("Patient not found.", 404);
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await staffFor(["patients"]);
  if ("response" in auth) return auth.response;
  const { id } = await params;
  const body = await readBody(request);
  return run(() => ({ patient: updatePatient(id, cleanPatientInput(body ?? {}), auth.user.name) }));
}
