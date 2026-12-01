import { json, requireStaff } from "@/lib/api";
import { readDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireStaff("agents");
  if ("response" in auth) return auth.response;
  return json({ runs: readDb().agentRuns.slice(0, 60) });
}
