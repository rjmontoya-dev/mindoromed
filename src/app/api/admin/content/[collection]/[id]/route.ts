import { fail, json, readBody, requireStaff } from "@/lib/api";
import { addLog, mutate } from "@/lib/db";
import { getSchema, sanitize } from "@/lib/admin/schemas";

type Item = { id: string } & Record<string, unknown>;
type Ctx = { params: Promise<{ collection: string; id: string }> };

export async function PUT(request: Request, { params }: Ctx) {
  const auth = await requireStaff("content");
  if ("response" in auth) return auth.response;
  const { collection, id } = await params;
  const schema = getSchema(collection);
  if (!schema) return fail("Unknown collection.", 404);
  const body = await readBody(request);
  if (!body) return fail("Invalid request.");
  const result = sanitize(schema, body);
  if ("error" in result) return fail(result.error);

  const item = mutate((db) => {
    const list = db[schema.key] as unknown as Item[];
    const existing = list.find((x) => x.id === id);
    if (!existing) return null;
    // The profile page prefers the long bio (not editable here); once staff rewrite the
    // short profile, drop the old long one so the page shows what they wrote.
    if (schema.key === "doctors" && "bioLong" in existing && existing.bio !== result.values.bio) delete existing.bioLong;
    Object.assign(existing, result.values);
    addLog(db, { actor: auth.user.name, actorType: "staff", action: `Edited ${schema.singular}`, target: String(existing[schema.titleKey] ?? id) });
    return existing;
  });
  if (!item) return fail("Record not found.", 404);
  return json({ item });
}

export async function DELETE(_request: Request, { params }: Ctx) {
  const auth = await requireStaff("content");
  if ("response" in auth) return auth.response;
  const { collection, id } = await params;
  const schema = getSchema(collection);
  if (!schema) return fail("Unknown collection.", 404);

  const removed = mutate((db) => {
    const list = db[schema.key] as unknown as Item[];
    const index = list.findIndex((x) => x.id === id);
    if (index < 0) return false;
    const [gone] = list.splice(index, 1);
    addLog(db, { actor: auth.user.name, actorType: "staff", action: `Deleted ${schema.singular}`, target: String(gone[schema.titleKey] ?? id) });
    return true;
  });
  if (!removed) return fail("Record not found.", 404);
  return json({ ok: true });
}
