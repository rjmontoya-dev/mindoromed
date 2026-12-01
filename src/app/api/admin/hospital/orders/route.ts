import { pendingOrders } from "@/lib/hospital/clinical";
import { run, staffFor } from "@/lib/hospital/api";
import { getAccount } from "@/lib/hospital/queries";

export const dynamic = "force-dynamic";

/** Admit and discharge orders waiting for the admitting desk. Discharge rows carry the balance. */
export async function GET() {
  const auth = await staffFor(["admissions"]);
  if ("response" in auth) return auth.response;
  return run(() => ({
    admit: pendingOrders("admit"),
    discharge: pendingOrders("discharge").map((o) => {
      const soa = getAccount(o.encounterId)?.soa;
      return { ...o, balance: soa?.balance ?? 0, cleared: soa?.cleared ?? false };
    }),
  }));
}
