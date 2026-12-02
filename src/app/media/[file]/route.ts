import fs from "node:fs";
import { mediaPath } from "@/lib/mediaStore";

// Public: serves images uploaded in the CMS (always re-encoded to WebP on upload).
// File names are random and never reused, so they can be cached for good.
export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const full = mediaPath(file);
  if (!full || !fs.existsSync(full)) return new Response("Not found", { status: 404 });
  const data = fs.readFileSync(full);
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": "image/webp",
      "Content-Length": String(data.length),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
