import type { NextRequest } from "next/server";
import { fail, rateLimit } from "@/lib/api";
import { LANG_COOKIE, type Lang } from "@/lib/i18n";
import { searchSite } from "@/lib/searchIndex";

/**
 * GET /api/public/search?q=dengue&lang=fil
 * Top matches grouped by type: { q, lang, total, groups: [{ type, label, results: [{ title, subtitle, href, icon }] }] }.
 * `lang` falls back to the language cookie, then English.
 */
export function GET(request: NextRequest) {
  if (!rateLimit(request, "search", 240, 60_000)) return fail("Too many searches. Please wait a moment.", 429);
  const sp = request.nextUrl.searchParams;
  const q = (sp.get("q") ?? "").slice(0, 100);
  const param = sp.get("lang");
  const lang: Lang = param === "fil" || param === "en" ? param : request.cookies.get(LANG_COOKIE)?.value === "fil" ? "fil" : "en";
  const limit = Math.min(30, Math.max(1, Number(sp.get("limit")) || 12));

  return Response.json(searchSite(q, lang, { limit }), {
    headers: { "Cache-Control": "no-store" },
  });
}
