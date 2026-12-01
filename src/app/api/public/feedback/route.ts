import { after } from "next/server";
import { triageFeedback } from "@/lib/agents";
import { clean, fail, json, rateLimit, readBody } from "@/lib/api";
import { addLog, mutate, newId } from "@/lib/db";
import type { Feedback } from "@/lib/types";

const TYPES: Feedback["type"][] = ["Compliment", "Concern", "Suggestion", "Question"];

export async function POST(request: Request) {
  if (!rateLimit(request, "feedback", 6, 10 * 60_000)) return fail("Too many messages. Please try again later.", 429);
  const b = await readBody(request);
  if (!b) return fail("Invalid form.");
  if (clean(b.website)) return json({ ok: true }); // honeypot field: bots fill it, people don't see it

  const message = clean(b.message, 2000);
  if (message.length < 5) return fail("Please write a short message.");
  const type = TYPES.includes(b.type as Feedback["type"]) ? (b.type as Feedback["type"]) : "Concern";
  const rating = Math.max(0, Math.min(5, Math.round(Number(b.rating) || 0)));

  const fb: Feedback = {
    id: newId("fb"),
    name: clean(b.name, 80) || "Anonymous",
    contact: clean(b.contact, 120),
    type,
    department: clean(b.department, 60) || "General",
    message,
    rating,
    createdAt: new Date().toISOString(),
    status: "new",
    source: b.source === "chat" ? "chat" : "web",
  };

  mutate((db) => {
    db.feedback.unshift(fb);
    addLog(db, { actor: "Website visitor", actorType: "public", action: `Sent ${type.toLowerCase()} feedback`, target: fb.department });
  });

  // The Feedback agent sorts the message after the visitor gets a reply. It only drafts;
  // staff approve any reply in the admin inbox.
  after(async () => {
    try {
      const r = await triageFeedback(fb);
      mutate((db) => {
        const item = db.feedback.find((x) => x.id === fb.id);
        if (!item || item.topic) return;
        item.topic = r.topic;
        item.urgency = r.urgency;
        item.draftReply = r.draftReply;
        item.agentNote = r.note;
        db.agentRuns.unshift({
          id: newId("run"), agent: "feedback", at: new Date().toISOString(), title: `Sorted feedback from ${fb.name}`,
          input: fb.message.slice(0, 280), output: `${r.topic} · ${r.urgency} urgency. ${r.note}`, status: "pending", refId: fb.id, engine: r.engine,
        });
        addLog(db, { actor: "Feedback agent", actorType: "agent", action: `Sorted as ${r.topic}, ${r.urgency} urgency, and drafted a reply`, target: fb.name });
      });
    } catch (err) {
      console.error("[feedback triage]", err);
    }
  });

  return json({ ok: true, id: fb.id });
}
