import type { ReactNode } from "react";

/* Search-term highlighting shared by the /search page (server) and the search dialog (client).
   Pure function component: no hooks, no browser APIs, so it renders the same on both sides. */

/** One folded character per source character (lowercase, accents dropped), so indexes line up. */
function fold(text: string): string {
  let out = "";
  for (const ch of text) {
    const base = ch.normalize("NFKD")[0] ?? ch;
    // Keep one UTF-16 unit per original unit so positions match the source string.
    out += ch.length === 1 ? base.toLowerCase().slice(0, 1) || ch : ch;
  }
  return out;
}

/** Query words worth marking: 2+ letters, accent-insensitive, longest first. */
function terms(query: string): string[] {
  const words = query
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 2);
  return [...new Set(words)].sort((a, b) => b.length - a.length);
}

/**
 * Wraps every occurrence of the query's words in `<mark class="search-mark">` (glass background,
 * ink text, no underline). Matching ignores case and accents ("nino" marks "Niño").
 */
export function Highlight({ text, query }: { text: string; query: string }) {
  const words = terms(query);
  if (!words.length || !text) return <>{text}</>;
  const folded = fold(text);
  const hit = new Uint8Array(text.length);
  for (const w of words) {
    let from = 0;
    for (;;) {
      const at = folded.indexOf(w, from);
      if (at < 0) break;
      hit.fill(1, at, at + w.length);
      from = at + w.length;
    }
  }
  const parts: ReactNode[] = [];
  let start = 0;
  for (let i = 1; i <= text.length; i++) {
    if (i === text.length || hit[i] !== hit[start]) {
      const chunk = text.slice(start, i);
      parts.push(hit[start] ? <mark key={start} className="search-mark">{chunk}</mark> : chunk);
      start = i;
    }
  }
  return <>{parts}</>;
}
