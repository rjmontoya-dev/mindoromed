import { clean, fail, json, readBody, requireStaff } from "@/lib/api";
import { addLog, mutate, newId } from "@/lib/db";
import { slugify } from "@/lib/admin/schemas";
import type { NewsCategory, NewsPost } from "@/lib/types";

const CATEGORIES: NewsCategory[] = ["Announcement", "Health tip", "Training", "Community"];
const lines = (v: unknown) => (Array.isArray(v) ? v.map((x) => clean(x, 2000)).filter(Boolean).slice(0, 40) : []);

type Body = { runId?: string; dismiss?: boolean; title?: string; category?: string; excerpt?: string; body?: unknown; titleFil?: string; bodyFil?: unknown };

/** A staff member accepts (or dismisses) the Content agent's draft. Accepted drafts are saved as unpublished news. */
export async function POST(request: Request) {
  const auth = await requireStaff("content");
  if ("response" in auth) return auth.response;
  const body = await readBody<Body>(request);
  if (!body) return fail("Invalid request.");

  if (body.dismiss) {
    mutate((db) => {
      const run = db.agentRuns.find((r) => r.id === body.runId);
      if (run && run.status === "pending") run.status = "dismissed";
      addLog(db, { actor: auth.user.name, actorType: "staff", action: "Dismissed the Content agent's draft", target: run?.title ?? "Article draft" });
    });
    return json({ ok: true });
  }

  const title = clean(body.title, 200);
  const paragraphs = lines(body.body);
  if (!title || !paragraphs.length) return fail("The draft needs a title and at least one paragraph.");

  const post = mutate((db) => {
    const id = newId("news");
    const created: NewsPost = {
      id,
      slug: `${slugify(title)}-${id.slice(-4)}`,
      title,
      category: CATEGORIES.includes(body.category as NewsCategory) ? (body.category as NewsCategory) : "Announcement",
      excerpt: clean(body.excerpt, 400),
      body: paragraphs,
      titleFil: clean(body.titleFil, 200) || undefined,
      bodyFil: lines(body.bodyFil),
      date: new Date().toISOString(),
      author: "MMCC Communications",
      status: "draft",
      source: "agent",
    };
    db.news.unshift(created);
    const run = db.agentRuns.find((r) => r.id === body.runId);
    if (run) {
      run.status = "approved";
      run.refId = id;
    }
    addLog(db, { actor: auth.user.name, actorType: "staff", action: "Saved the Content agent's draft as an unpublished post", target: title });
    return created;
  });
  return json({ post }, 201);
}
