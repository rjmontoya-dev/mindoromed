import fs from "node:fs";
import { clean, fail, json, readBody, requireStaff } from "@/lib/api";
import { addLog, mutate, readDb } from "@/lib/db";
import { mediaPath } from "@/lib/mediaStore";

export const dynamic = "force-dynamic";

/** Edit an upload's alt text: { alt }. */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireStaff("content");
  if ("response" in auth) return auth.response;
  const { id } = await params;
  const body = await readBody<{ alt?: unknown }>(request);
  if (!body) return fail("Invalid request.");
  const item = mutate((db) => {
    const m = db.media?.find((x) => x.id === id);
    if (m) m.alt = clean(body.alt, 300);
    return m;
  });
  return item ? json({ item }) : fail("Image not found.", 404);
}

/** Delete an upload. Refused while a page still uses it, so no page is left with a broken image. */
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireStaff("content");
  if ("response" in auth) return auth.response;
  const { id } = await params;
  const db = readDb();
  const item = db.media?.find((x) => x.id === id);
  if (!item) return fail("Image not found.", 404);
  const usedBy = Object.entries(db.pageImages ?? {}).filter(([, v]) => v.src === item.src).map(([k]) => k);
  const usedByDoctor = db.doctors.filter((d) => d.photo === item.src).map((d) => d.name);
  const usedByList = [...db.departments, ...db.services].filter((x) => x.photo?.src === item.src).map((x) => x.name);
  if (usedBy.length || usedByDoctor.length || usedByList.length) {
    return fail(`This image is still in use (${[...usedBy, ...usedByDoctor, ...usedByList].join(", ")}). Change those first.`, 409);
  }
  mutate((d) => {
    d.media = (d.media ?? []).filter((x) => x.id !== id);
    addLog(d, { actor: auth.user.name, actorType: "staff", action: "Deleted an image", target: item.name });
  });
  const full = mediaPath(item.file);
  if (full && fs.existsSync(full)) fs.unlinkSync(full);
  return json({ ok: true });
}
