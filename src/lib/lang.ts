import "server-only";
import { cookies } from "next/headers";
import { DICT, LANG_COOKIE, type Lang } from "./i18n";

export async function getLang(): Promise<Lang> {
  return (await cookies()).get(LANG_COOKIE)?.value === "fil" ? "fil" : "en";
}

export async function getDict() {
  const lang = await getLang();
  return { lang, t: DICT[lang] };
}
