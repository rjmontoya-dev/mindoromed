import "server-only";
import path from "node:path";
import { UPLOAD_DIR } from "./db";

/** Uploaded CMS images live here and are served by src/app/media/[file]/route.ts. */
export const MEDIA_DIR = path.join(UPLOAD_DIR, "media");

/** A plain stored file name (hex id + .webp), or null: never lets a path escape MEDIA_DIR. */
export function mediaPath(file: string): string | null {
  if (!/^[a-f0-9]{24}\.webp$/.test(file)) return null;
  const root = path.resolve(MEDIA_DIR);
  const full = path.resolve(root, file);
  return full.startsWith(root + path.sep) ? full : null;
}
