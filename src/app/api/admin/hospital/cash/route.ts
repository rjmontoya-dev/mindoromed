import { run, staffFor } from "@/lib/hospital/api";
import { getCashReport, manilaDate } from "@/lib/hospital/queries";

export const dynamic = "force-dynamic";

/** Daily cash report. GET ?date=YYYY-MM-DD (defaults to today in Manila). */
export async function GET(request: Request) {
  const auth = await staffFor(["cashier", "billing"]);
  if ("response" in auth) return auth.response;
  const date = new URL(request.url).searchParams.get("date") ?? "";
  return run(() => ({ report: getCashReport(/^\d{4}-\d{2}-\d{2}$/.test(date) ? date : manilaDate()) }));
}
