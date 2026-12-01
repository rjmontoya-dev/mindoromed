import { run, staffFor } from "@/lib/hospital/api";
import { listLoas } from "@/lib/hospital/queries";
import type { LoaStatus } from "@/lib/hospital/types";

export const dynamic = "force-dynamic";

/** HMO letters of authorization across all visits. GET ?status=requested */
export async function GET(request: Request) {
  const auth = await staffFor(["billing"]);
  if ("response" in auth) return auth.response;
  const status = new URL(request.url).searchParams.get("status") as LoaStatus | null;
  const allowed: LoaStatus[] = ["requested", "approved", "denied", "cancelled"];
  return run(() => ({ loas: listLoas(status && allowed.includes(status) ? status : undefined) }));
}
