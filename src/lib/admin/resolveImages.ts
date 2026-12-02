import "server-only";
import { LIBRARY, MEDIA_PREFIX } from "@/lib/pageImages";
import type { ChosenImage, Db } from "@/lib/types";
import type { CollectionSchema, ImageValue } from "./schemas";

/** A picture staff may use: one of the site's own photos, or an upload in the media library. */
export function findLibraryImage(db: Db, src: string) {
  const upload = src.startsWith(MEDIA_PREFIX) ? db.media?.find((m) => m.src === src) : undefined;
  return upload ?? LIBRARY.flatMap((g) => g.photos).find((p) => p.src === src);
}

/**
 * Turn the "image" fields of a sanitized record into stored pictures: check that each one is in
 * the library, take its size from there (never from the request) and require alt text. An empty
 * field is cleared so the page falls back to its default photo. Returns an error message or null.
 */
export function resolveImages(schema: CollectionSchema, values: Record<string, unknown>, db: Db): string | null {
  for (const f of schema.fields) {
    if (f.type !== "image") continue;
    const v = values[f.key] as ImageValue | null;
    if (!v) {
      values[f.key] = undefined;
      continue;
    }
    const found = findLibraryImage(db, v.src);
    if (!found) return `${f.label}: choose a picture from the library or upload one first.`;
    const alt = v.alt || found.alt;
    if (!alt) return `${f.label}: add a short description of the picture (alt text) for people who cannot see it.`;
    const image: ChosenImage = { src: found.src, width: found.width, height: found.height, alt };
    values[f.key] = image;
  }
  return null;
}
