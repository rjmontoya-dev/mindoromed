import "server-only";
import { readDb } from "./db";
import { pageTextDef } from "./pageText";
import { PAGE_IMAGES } from "./pageImages";
import type { Photo } from "./media";
import type { Lang } from "./i18n";

/**
 * The text for one public page in the visitor's language: the staff edit if there is one,
 * otherwise the default from src/lib/pageText.ts. Staff edit in English only, so an edited field
 * shows the English edit on the Filipino site too. Returns field key -> text.
 */
export function getPageText(page: string, lang: Lang): Record<string, string> {
  const def = pageTextDef(page);
  if (!def) return {};
  const edits = readDb().pageText ?? {};
  const out: Record<string, string> = {};
  for (const f of def.fields) {
    const e = edits[`${page}.${f.key}`];
    out[f.key] = (e?.[lang] || e?.en)?.trim() || f[lang];
  }
  return out;
}

/**
 * The photos for one public page: the staff choice if there is one (Website content > Pages >
 * Images), otherwise the default from src/lib/pageImages.ts. Alt text follows the visitor's language.
 */
export function getPageImages(page: string, lang: Lang): Record<string, Photo> {
  const chosen = readDb().pageImages ?? {};
  const out: Record<string, Photo> = {};
  for (const slot of PAGE_IMAGES[page] ?? []) {
    const c = chosen[`${page}.${slot.key}`];
    out[slot.key] = c ? { src: c.src, width: c.width, height: c.height, alt: (lang === "fil" && c.altFil) || c.alt } : slot.default;
  }
  return out;
}
