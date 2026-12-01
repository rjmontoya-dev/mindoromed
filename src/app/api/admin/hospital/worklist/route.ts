import { worklist } from "@/lib/hospital/clinical";
import { run, staffFor } from "@/lib/hospital/api";

export const dynamic = "force-dynamic";

/** The doctor's worklist: ER and admitted patients with what is waiting on each chart. */
export async function GET() {
  const auth = await staffFor(["orders"]);
  if ("response" in auth) return auth.response;
  return run(() => ({ items: worklist(), doctorId: auth.user.doctorId ?? "" }));
}
