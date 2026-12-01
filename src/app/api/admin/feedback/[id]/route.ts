import { clean, fail, json, readBody, requireStaff } from "@/lib/api";
import { addLog, mutate } from "@/lib/db";
import type { FeedbackStatus } from "@/lib/types";

const STATUSES: FeedbackStatus[] = ["new", "in_review", "resolved"];

type Body = { status?: string; assignedTo?: string; draftReply?: string; approve?: boolean; dismissDraft?: boolean };

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireStaff("feedback");
  if ("response" in auth) return auth.response;
  const { id } = await params;
  const body = await readBody<Body>(request);
  if (!body) return fail("Invalid request.");
  if (body.status !== undefined && !STATUSES.includes(body.status as FeedbackStatus)) return fail("Unknown status.");

  const result = mutate((db) => {
    const fb = db.feedback.find((x) => x.id === id);
    if (!fb) return null;
    const who = fb.name || "Anonymous";
    const pendingRun = db.agentRuns.find((r) => r.agent === "feedback" && r.refId === fb.id && r.status === "pending");

    if (typeof body.assignedTo === "string") {
      fb.assignedTo = clean(body.assignedTo, 80) || undefined;
      addLog(db, { actor: auth.user.name, actorType: "staff", action: fb.assignedTo ? `Assigned feedback to ${fb.assignedTo}` : "Cleared feedback assignment", target: `Feedback from ${who}` });
    }
    if (typeof body.draftReply === "string") fb.draftReply = clean(body.draftReply, 3000);

    if (body.dismissDraft) {
      fb.draftReply = undefined;
      if (pendingRun) pendingRun.status = "dismissed";
      addLog(db, { actor: auth.user.name, actorType: "staff", action: "Dismissed the agent's draft reply", target: `Feedback from ${who}` });
    }

    if (body.approve) {
      if (!fb.draftReply) return "no-draft" as const;
      fb.status = "resolved";
      if (pendingRun) pendingRun.status = "approved";
      // Nothing is sent from this demo build: approval records the reply and closes the item.
      addLog(db, { actor: auth.user.name, actorType: "staff", action: "Approved reply and marked as replied", target: `Feedback from ${who}` });
    } else if (body.status && body.status !== fb.status) {
      fb.status = body.status as FeedbackStatus;
      addLog(db, { actor: auth.user.name, actorType: "staff", action: `Marked feedback as ${fb.status.replace("_", " ")}`, target: `Feedback from ${who}` });
    }
    return fb;
  });

  if (result === null) return fail("Feedback not found.", 404);
  if (result === "no-draft") return fail("Write or generate a reply first.");
  return json({ feedback: result });
}
