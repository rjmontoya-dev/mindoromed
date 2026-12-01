import { run, staffFor } from "@/lib/hospital/api";
import { getBedViews } from "@/lib/hospital/queries";

export const dynamic = "force-dynamic";

/** Beds with the patient in each, for admitting and transfers. */
export async function GET() {
  const auth = await staffFor(["rooms", "admissions"]);
  if ("response" in auth) return auth.response;
  return run(() => ({ beds: getBedViews(), serverTime: new Date().toISOString() }));
}
