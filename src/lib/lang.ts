import "server-only";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { DICT, type Lang } from "./i18n";

/**
 * The public site is English only (the FIL switch was removed at the client's request), so an
 * old mmcc_lang=fil cookie is ignored. The Filipino strings stay in i18n in case it returns.
 * cookies() is still read so every page keeps rendering per request (live clinic days, ER status).
 */
export async function getLang(): Promise<Lang> {
  await cookies();
  return "en";
}

/** Page title / description in the visitor's language (the URL is the same for EN and FIL). */
export async function langMetadata(en: Metadata, fil: Metadata): Promise<Metadata> {
  return (await getLang()) === "fil" ? fil : en;
}

export async function getDict() {
  const lang = await getLang();
  return { lang, t: DICT[lang] };
}
