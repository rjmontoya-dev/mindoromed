import { fail, json, readBody, requireStaff } from "@/lib/api";
import { addLog, mutate, newId, readDb } from "@/lib/db";
import { getSchema, sanitize } from "@/lib/admin/schemas";
import { resolveImages } from "@/lib/admin/resolveImages";

export const dynamic = "force-dynamic";

type Item = { id: string } & Record<string, unknown>;

export async function GET(_request: Request, { params }: { params: Promise<{ collection: string }> }) {
  const auth = await requireStaff("content");
  if ("response" in auth) return auth.response;
  const schema = getSchema((await params).collection);
  if (!schema) return fail("Unknown collection.", 404);
  const db = readDb();
  return json({
    items: db[schema.key],
    departments: db.departments.map((d) => ({ value: d.id, label: d.name })),
  });
}

export async function POST(request: Request, { params }: { params: Promise<{ collection: string }> }) {
  const auth = await requireStaff("content");
  if ("response" in auth) return auth.response;
  const schema = getSchema((await params).collection);
  if (!schema) return fail("Unknown collection.", 404);
  const body = await readBody(request);
  if (!body) return fail("Invalid request.");
  const result = sanitize(schema, body);
  if ("error" in result) return fail(result.error);
  const imageError = resolveImages(schema, result.values, readDb());
  if (imageError) return fail(imageError);

  const item = mutate((db) => {
    const created: Item = { ...schema.defaults, ...result.values, id: newId(schema.idPrefix) };
    (db[schema.key] as unknown as Item[]).unshift(created);
    addLog(db, { actor: auth.user.name, actorType: "staff", action: `Added ${schema.singular}`, target: String(created[schema.titleKey] ?? created.id) });
    return created;
  });
  return json({ item }, 201);
}
