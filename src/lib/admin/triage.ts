// Runs the Feedback agent on one item and stores its suggestion for staff to review.

import "server-only";
import { triageFeedback } from "@/lib/agents";
import { addLog, mutate, readDb } from "@/lib/db";
import type { Feedback } from "@/lib/types";
import { recordRun, short } from "./server";

export async function runTriage(id: string): Promise<Feedback | null> {
  const current = readDb().feedback.find((x) => x.id === id);
  if (!current) return null;
  const result = await triageFeedback(current);

  return mutate((db) => {
    const fb = db.feedback.find((x) => x.id === id);
    if (!fb) return null;
    fb.topic = result.topic;
    fb.urgency = result.urgency;
    fb.draftReply = result.draftReply;
    fb.agentNote = result.note;
    if (fb.status === "new") fb.status = "in_review";
    // Older pending suggestions for the same item are replaced by this one.
    for (const r of db.agentRuns) if (r.agent === "feedback" && r.refId === id && r.status === "pending") r.status = "dismissed";
    recordRun(db, {
      agent: "feedback",
      title: `Sorted feedback from ${fb.name || "Anonymous"}`,
      input: short(fb.message),
      output: `${result.topic} · ${result.urgency} urgency. ${result.note}`,
      status: "pending",
      refId: id,
      engine: result.engine,
    });
    addLog(db, { actor: "Feedback agent", actorType: "agent", action: `Suggested topic "${result.topic}", ${result.urgency} urgency, and drafted a reply`, target: `Feedback from ${fb.name || "Anonymous"}` });
    return fb;
  });
}
