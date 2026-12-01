import type { ReactNode } from "react";

/**
 * Plus Jakarta Sans 800 draws "," and "." with a wide left side-bearing, which reads as
 * a gap ("care ,") at display sizes. Pull a trailing comma / full stop back by 0.07em.
 * Font itself is unchanged; screen readers read the same text.
 */
export const PUNCT_PULL = "-ml-[0.07em]";

/** Splits a trailing "," or "." off `text`. */
export function splitPunct(text: string): [string, string] {
  const m = /[.,]$/.exec(text);
  return m ? [text.slice(0, -1), m[0]] : [text, ""];
}

/** `text` with its trailing "," / "." pulled in. */
export function tightPunct(text: string): ReactNode {
  const [body, mark] = splitPunct(text);
  if (!mark) return text;
  return (
    <>
      {body}
      <span className={PUNCT_PULL}>{mark}</span>
    </>
  );
}
