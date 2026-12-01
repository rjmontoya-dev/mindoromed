import { fail, readBody } from "@/lib/api";
import { labQueue, receiveSpecimen, releaseResult, saveResult } from "@/lib/hospital/clinical";
import { run, staffFor } from "@/lib/hospital/api";

export const dynamic = "force-dynamic";

/** Laboratory queue: tests waiting for a specimen or a result, and the last day's released results. */
export async function GET() {
  const auth = await staffFor(["lab"]);
  if ("response" in auth) return auth.response;
  return run(() => ({ orders: labQueue() }));
}

/** action: receive | save | release, with orderId. */
export async function POST(request: Request) {
  const auth = await staffFor(["lab"]);
  if ("response" in auth) return auth.response;
  const b = (await readBody<Record<string, unknown>>(request)) ?? {};
  const orderId = typeof b.orderId === "string" ? b.orderId : "";
  const actor = auth.user.name;
  switch (b.action) {
    case "receive":
      return run(() => ({ order: receiveSpecimen(orderId, actor) }));
    case "save":
      return run(() => ({
        order: saveResult(orderId, { values: (b.values as Record<string, unknown>) ?? {}, text: typeof b.text === "string" ? b.text : "", remarks: typeof b.remarks === "string" ? b.remarks : "" }, actor),
      }));
    case "release":
      return run(() => ({ order: releaseResult(orderId, actor) }));
    default:
      return fail("Unknown action.");
  }
}
