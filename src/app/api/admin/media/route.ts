import fs from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import sharp from "sharp";
import { clean, fail, json, requireStaff } from "@/lib/api";
import { addLog, mutate, newId, readDb } from "@/lib/db";
import { MEDIA_DIR } from "@/lib/mediaStore";
import { MEDIA_PREFIX } from "@/lib/pageImages";
import type { MediaItem } from "@/lib/types";

export const dynamic = "force-dynamic";

const MAX_BYTES = 10 * 1024 * 1024;
const MAX_SIDE = 2400;
const TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

/** The media library: images staff uploaded, newest first. */
export async function GET() {
  const auth = await requireStaff("content");
  if ("response" in auth) return auth.response;
  return json({ media: readDb().media ?? [] });
}

/**
 * Upload one image (multipart: file, alt). It is decoded and re-encoded as WebP (at most
 * 2400px on the long side), which also drops anything that is not a real picture and strips
 * camera data such as GPS location.
 */
export async function POST(request: Request) {
  const auth = await requireStaff("content");
  if ("response" in auth) return auth.response;
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail("Invalid upload.");
  }
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return fail("Choose an image to upload.");
  if (!TYPES.has(file.type)) return fail("Use a JPG, PNG, WebP or AVIF image.");
  if (file.size > MAX_BYTES) return fail("The image must be 10 MB or smaller.");
  const alt = clean(form.get("alt"), 300);

  let out: { data: Buffer; info: { width: number; height: number } };
  try {
    out = await sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 80_000_000 })
      .rotate()
      .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82, alphaQuality: 90 })
      .toBuffer({ resolveWithObject: true });
  } catch {
    return fail("That file could not be read as an image.");
  }

  fs.mkdirSync(MEDIA_DIR, { recursive: true });
  const name = `${randomBytes(12).toString("hex")}.webp`;
  fs.writeFileSync(path.join(MEDIA_DIR, name), out.data);

  const item: MediaItem = {
    id: newId("media"),
    file: name,
    src: `${MEDIA_PREFIX}${name}`,
    width: out.info.width,
    height: out.info.height,
    alt,
    name: file.name.replace(/[^\w.\- ]+/g, "_").slice(0, 100),
    bytes: out.data.length,
    uploadedAt: new Date().toISOString(),
    uploadedBy: auth.user.name,
  };
  mutate((db) => {
    (db.media ??= []).unshift(item);
    addLog(db, { actor: auth.user.name, actorType: "staff", action: "Uploaded an image", target: item.name });
  });
  return json({ item });
}
