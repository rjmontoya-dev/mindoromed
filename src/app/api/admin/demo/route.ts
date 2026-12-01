import { fail, json, readBody, requireStaff } from "@/lib/api";
import { addLog, mutate, resetDb, wipeSampleData } from "@/lib/db";

/** Demo tools (administrators only): put the sample data back, or remove it all. */
export async function POST(request: Request) {
  const auth = await requireStaff("settings");
  if ("response" in auth) return auth.response;
  const body = await readBody<{ action?: string; confirm?: string }>(request);
  if (!body || (body.action !== "reset" && body.action !== "wipe")) return fail("Unknown action.");
  const expected = body.action === "reset" ? "RESET" : "REMOVE";
  if (body.confirm !== expected) return fail(`Type ${expected} to confirm.`);

  if (body.action === "reset") {
    // The seeded accounts are rebuilt with the same ids, so the current session stays valid.
    resetDb();
    mutate((db) => addLog(db, { actor: auth.user.name, actorType: "staff", action: "Reset the demo data", target: "All collections" }));
    return json({ ok: true, message: "Sample data restored." });
  }

  wipeSampleData();
  mutate((db) => addLog(db, { actor: auth.user.name, actorType: "staff", action: "Removed all sample data", target: "All collections" }));
  return json({ ok: true, message: "Sample records removed. Staff accounts and site settings were kept." });
}
