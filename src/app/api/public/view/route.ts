import { cleanPath, isBot, recordView } from "@/lib/analytics";
import { rateLimit } from "@/lib/api";
import { getSessionUser } from "@/lib/auth";

/** One page view from the public site (sent by PageViewTracker). Always answers 204. */
export async function POST(request: Request) {
  const done = new Response(null, { status: 204 });
  if (!rateLimit(request, "view", 120, 60_000)) return done;
  const ua = request.headers.get("user-agent") ?? "";
  if (isBot(ua)) return done;
  // Staff checking the site while signed in to the admin are not visitors.
  if (await getSessionUser()) return done;

  let body: unknown;
  try {
    body = JSON.parse(await request.text());
  } catch {
    return done;
  }
  const path = cleanPath((body as { path?: unknown })?.path);
  if (!path) return done;

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
  recordView(path, ip, ua);
  return done;
}
