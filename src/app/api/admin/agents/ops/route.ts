import { clean, fail, json, readBody, requireStaff } from "@/lib/api";
import { can } from "@/lib/auth";
import { opsAsk, opsSummary } from "@/lib/agents";
import { mutate } from "@/lib/db";
import { recordRun, short } from "@/lib/admin/server";

export const dynamic = "force-dynamic";

/** Operations agent: a fresh summary of rooms and queues. Room status only, no patient data. */
export async function GET() {
  const auth = await requireStaff("agents");
  if ("response" in auth) return auth.response;
  if (!can(auth.user, "rooms") && !can(auth.user, "ops")) return fail("Your role cannot see room data.", 403);
  const summary = await opsSummary();
  mutate((db) =>
    recordRun(db, {
      agent: "operations",
      title: "Room and inbox summary",
      input: `Requested by ${auth.user.name}`,
      output: short(`${summary.headline} ${summary.flags.map((f) => f.text).join(" ")}`, 300),
      status: "info",
      engine: summary.engine,
    }),
  );
  return json({ summary });
}

export async function POST(request: Request) {
  const auth = await requireStaff("agents");
  if ("response" in auth) return auth.response;
  if (!can(auth.user, "rooms") && !can(auth.user, "ops")) return fail("Your role cannot see room data.", 403);
  const body = await readBody<{ question?: string }>(request);
  const question = clean(body?.question, 300);
  if (question.length < 3) return fail("Type a question first.");
  const result = await opsAsk(question);
  mutate((db) =>
    recordRun(db, { agent: "operations", title: "Answered a staff question", input: question, output: short(result.answer, 300), status: "info", engine: result.engine }),
  );
  return json(result);
}
