import { json, requireStaff } from "@/lib/api";
import { readDb } from "@/lib/db";
import { runTriage } from "@/lib/admin/triage";

export async function POST() {
  const auth = await requireStaff("feedback");
  if ("response" in auth) return auth.response;
  const ids = readDb().feedback.filter((f) => f.status === "new").map((f) => f.id).slice(0, 20);
  let done = 0;
  // One at a time, so each result is saved before the next starts.
  for (const id of ids) {
    if (await runTriage(id)) done++;
  }
  return json({ done });
}
