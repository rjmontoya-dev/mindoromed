import { fail, readBody } from "@/lib/api";
import { chargeCheck } from "@/lib/agents";
import { run, staffFor } from "@/lib/hospital/api";

export const dynamic = "force-dynamic";

/** Charge capture checker: orders, lab work, medicines given and room days against posted charges. */
export async function POST(request: Request) {
  const auth = await staffFor(["billing"]);
  if ("response" in auth) return auth.response;
  const b = (await readBody<{ encounterId?: string }>(request)) ?? {};
  const encounterId = typeof b.encounterId === "string" ? b.encounterId : "";
  if (!encounterId) return fail("Choose a visit.");
  return run(async () => ({ check: await chargeCheck(encounterId, auth.user.name) }));
}
