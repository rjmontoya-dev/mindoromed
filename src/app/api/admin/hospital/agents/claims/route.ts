import { fail, readBody } from "@/lib/api";
import { applyPhilhealth, claimsPrep } from "@/lib/agents";
import { money, run, staffFor } from "@/lib/hospital/api";

export const dynamic = "force-dynamic";

/** PhilHealth and HMO claims prep. action "prepare" (default) drafts; "apply" puts the PhilHealth deduction on the bill. */
export async function POST(request: Request) {
  const auth = await staffFor(["billing"]);
  if ("response" in auth) return auth.response;
  const b = (await readBody<Record<string, unknown>>(request)) ?? {};
  const encounterId = typeof b.encounterId === "string" ? b.encounterId : "";
  if (!encounterId) return fail("Choose a visit.");
  const s = (k: string) => (typeof b[k] === "string" ? (b[k] as string).trim() : "");
  if (b.action === "apply") {
    return run(() => {
      applyPhilhealth(encounterId, s("draftId"), money(b.amount, "PhilHealth amount"), auth.user.name);
      return { ok: true };
    });
  }
  const mt = s("memberType");
  const memberType = mt === "member" || mt === "dependent" ? mt : "";
  return run(async () => claimsPrep(encounterId, { pin: s("pin"), memberType, memberName: s("memberName") }, auth.user.name));
}
