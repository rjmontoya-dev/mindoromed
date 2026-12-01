import { readBody } from "@/lib/api";
import { closeShift, shiftExpected } from "@/lib/agents";
import { METHOD_LABEL } from "@/lib/hospital/billing";
import { money, run, staffFor } from "@/lib/hospital/api";
import type { PaymentMethod } from "@/lib/hospital/types";

export const dynamic = "force-dynamic";

/** The signed-in cashier's open shift: receipts since the last close and what the drawer should hold. */
export async function GET() {
  const auth = await staffFor(["cashier"]);
  if ("response" in auth) return auth.response;
  return run(() => shiftExpected(auth.user.name));
}

/** Close the shift with the counted amounts; the reconciler explains any difference. */
export async function POST(request: Request) {
  const auth = await staffFor(["cashier"]);
  if ("response" in auth) return auth.response;
  const b = (await readBody<{ counted?: Record<string, unknown>; note?: string }>(request)) ?? {};
  return run(async () => {
    const counted = {} as Record<PaymentMethod, number>;
    for (const m of Object.keys(METHOD_LABEL) as PaymentMethod[]) {
      const v = b.counted?.[m];
      counted[m] = v === undefined || v === "" ? 0 : money(v, `${METHOD_LABEL[m].toLowerCase()} count`);
    }
    return { close: await closeShift(auth.user.name, counted, typeof b.note === "string" ? b.note : "") };
  });
}
