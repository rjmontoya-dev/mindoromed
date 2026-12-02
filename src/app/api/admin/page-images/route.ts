import { clean, fail, json, readBody, requireStaff } from "@/lib/api";
import { addLog, mutate, readDb } from "@/lib/db";
import { findLibraryImage } from "@/lib/admin/resolveImages";
import { PAGE_IMAGES } from "@/lib/pageImages";
import { PAGE_TEXT } from "@/lib/pageText";

export const dynamic = "force-dynamic";

/** All image choices ("<page>.<slot>" -> image). Defaults live in src/lib/pageImages.ts. */
export async function GET() {
  const auth = await requireStaff("content");
  if ("response" in auth) return auth.response;
  return json({ images: readDb().pageImages ?? {} });
}

/**
 * Set one slot: { page, slot, image: { src, alt } }, or image: null for the default. The
 * description is English only and is used on both language versions of the site.
 * The picture must be one of the site's own photos or an upload in the media library; its size
 * comes from there, never from the request.
 */
export async function PUT(request: Request) {
  const auth = await requireStaff("content");
  if ("response" in auth) return auth.response;
  const body = await readBody<{ page?: string; slot?: string; image?: { src?: unknown; alt?: unknown } | null }>(request);
  const slot = PAGE_IMAGES[body?.page ?? ""]?.find((s) => s.key === body?.slot);
  if (!body || !slot) return fail("Invalid request.");
  const id = `${body.page}.${slot.key}`;
  const pageLabel = PAGE_TEXT.find((p) => p.key === body.page)?.label ?? body.page;

  if (body.image === null) {
    const images = mutate((db) => {
      if (db.pageImages) delete db.pageImages[id];
      addLog(db, { actor: auth.user.name, actorType: "staff", action: "Restored a page image", target: `${pageLabel}: ${slot.label}` });
      return db.pageImages ?? {};
    });
    return json({ images });
  }

  const src = clean(body.image?.src, 300);
  const found = findLibraryImage(readDb(), src);
  if (!found) return fail("Choose an image from the library or upload one first.");
  const alt = clean(body.image?.alt, 300) || found.alt;
  if (!alt && !slot.decorative) return fail("Add a short description of the image (alt text) for people who cannot see it.");

  const images = mutate((d) => {
    (d.pageImages ??= {})[id] = { src: found.src, width: found.width, height: found.height, alt };
    addLog(d, { actor: auth.user.name, actorType: "staff", action: "Changed a page image", target: `${pageLabel}: ${slot.label}` });
    return d.pageImages;
  });
  return json({ images });
}
