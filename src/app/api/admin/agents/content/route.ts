import { clean, fail, json, readBody, requireStaff } from "@/lib/api";
import { draftArticle } from "@/lib/agents";
import { addLog, mutate } from "@/lib/db";
import { recordRun, short } from "@/lib/admin/server";
import type { NewsCategory } from "@/lib/types";

const CATEGORIES: NewsCategory[] = ["Announcement", "Health tip", "Training", "Community"];

/** Content agent: turn rough notes or a pasted post into an article draft. Nothing is saved to news here. */
export async function POST(request: Request) {
  const auth = await requireStaff("content");
  if ("response" in auth) return auth.response;
  const body = await readBody<{ notes?: string; category?: string }>(request);
  const notes = clean(body?.notes, 6000);
  if (notes.length < 15) return fail("Paste a little more text for the agent to work with.");
  const category = CATEGORIES.includes(body?.category as NewsCategory) ? (body?.category as NewsCategory) : undefined;

  const draft = await draftArticle(notes, category);
  const run = mutate((db) => {
    addLog(db, { actor: "Content agent", actorType: "agent", action: "Drafted an article for review", target: draft.title });
    return recordRun(db, {
      agent: "content",
      title: `Drafted "${short(draft.title, 70)}"`,
      input: short(notes),
      output: short(draft.excerpt),
      status: "pending",
      engine: draft.engine,
    });
  });
  return json({ draft, runId: run.id });
}
