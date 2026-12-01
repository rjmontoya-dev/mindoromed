import "server-only";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { DICT, LANG_COOKIE, type Lang } from "./i18n";

export async function getLang(): Promise<Lang> {
  return (await cookies()).get(LANG_COOKIE)?.value === "fil" ? "fil" : "en";
}

/** Page title / description in the visitor's language (the URL is the same for EN and FIL). */
export async function langMetadata(en: Metadata, fil: Metadata): Promise<Metadata> {
  return (await getLang()) === "fil" ? fil : en;
}

export async function getDict() {
  const lang = await getLang();
  return { lang, t: DICT[lang] };
}
