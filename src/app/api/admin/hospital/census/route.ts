import { run, staffFor } from "@/lib/hospital/api";
import { getCensus } from "@/lib/hospital/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await staffFor(["census"]);
  if ("response" in auth) return auth.response;
  return run(() => ({ census: getCensus() }));
}
