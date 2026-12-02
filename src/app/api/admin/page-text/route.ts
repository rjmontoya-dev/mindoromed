import { clean, fail, json, readBody, requireStaff } from "@/lib/api";
import { addLog, mutate, readDb } from "@/lib/db";
import { pageTextDef } from "@/lib/pageText";

export const dynamic = "force-dynamic";

/** All saved page-text edits ("<page>.<field>" -> { en }). Defaults live in src/lib/pageText.ts. */
export async function GET() {
  const auth = await requireStaff("content");
  if ("response" in auth) return auth.response;
  return json({ edits: readDb().pageText ?? {} });
}

/**
 * Save one page's fields: { page, values: { field: { en } } }. Staff edit English only; an edit
 * shows in English on the Filipino site too (see getPageText). A value that is empty or the same
 * as the default is removed, so the page follows the default (and its Filipino) again.
 */
export async function PUT(request: Request) {
  const auth = await requireStaff("content");
  if ("response" in auth) return auth.response;
  const body = await readBody<{ page?: string; values?: Record<string, { en?: unknown }> }>(request);
  const def = pageTextDef(typeof body?.page === "string" ? body.page : "");
  if (!body || !def || !body.values || typeof body.values !== "object") return fail("Invalid request.");

  const edits = mutate((db) => {
    const all = (db.pageText ??= {});
    let changed = 0;
    for (const f of def.fields) {
      const id = `${def.key}.${f.key}`;
      const v = body.values?.[f.key];
      const text = clean(v?.en, f.long ? 600 : 160);
      const before = JSON.stringify(all[id] ?? {});
      if (text && text !== f.en) all[id] = { en: text };
      else delete all[id];
      if (JSON.stringify(all[id] ?? {}) !== before) changed++;
    }
    if (changed) addLog(db, { actor: auth.user.name, actorType: "staff", action: "Updated page text", target: `${def.label} page (${changed} field${changed === 1 ? "" : "s"})` });
    return all;
  });
  return json({ edits });
}
