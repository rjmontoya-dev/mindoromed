import { fail, readBody } from "@/lib/api";
import { registrationHelper, sampleIdText, type IdImage } from "@/lib/agents";
import { run, staffFor } from "@/lib/hospital/api";

export const dynamic = "force-dynamic";

const TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

/** Sample ID text for the demo: ?sample=new or ?sample=returning. */
export async function GET(request: Request) {
  const auth = await staffFor(["patients"]);
  if ("response" in auth) return auth.response;
  const kind = new URL(request.url).searchParams.get("sample") === "returning" ? "returning" : "new";
  return Response.json({ text: sampleIdText(kind) });
}

/** Registration helper: read an ID photo or typed ID text, then check for an existing record. */
export async function POST(request: Request) {
  const auth = await staffFor(["patients"]);
  if ("response" in auth) return auth.response;
  const b = (await readBody<{ idText?: string; image?: { data?: string; mediaType?: string }; phone?: string }>(request)) ?? {};
  let image: IdImage | undefined;
  if (b.image?.data) {
    const mediaType = TYPES.find((t) => t === b.image?.mediaType);
    if (!mediaType) return fail("Use a JPG, PNG or WebP photo.");
    if (b.image.data.length > 6_000_000) return fail("The photo is too large. Take it again closer to the card.");
    image = { data: b.image.data, mediaType };
  }
  return run(() => registrationHelper({ idText: typeof b.idText === "string" ? b.idText : "", image, phone: typeof b.phone === "string" ? b.phone : "" }, auth.user.name));
}
