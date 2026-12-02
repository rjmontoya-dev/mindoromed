import type { CSSProperties, ReactNode } from "react";
import { tightPunct } from "./punct";

// Server components. The mask-line reveals are pure CSS keyed off the nearest
// `.reveal` ancestor gaining `.is-in` (RevealObserver in ../Motion.tsx).

/**
 * How the accent words look. No style underlines anything (the client read heading
 * underlines as misspellings): "mark" is a teal-to-aqua gradient on the words and
 * "serif-mark" is the same gradient in the italic serif. Names kept so callers don't change.
 */
export type AccentStyle = "color" | "mark" | "serif" | "serif-mark";

const ACCENT_CLASS: Record<AccentStyle, string> = {
  color: "ml-accent-color",
  mark: "accent-grad-words",
  serif: "accent-serif",
  "serif-mark": "accent-serif accent-grad-words",
};

/** `05 · LABEL`: number in bold, "·" hidden from screen readers. `dark` forces the navy-band colours. */
export function EyebrowNum({ index, children, dark = false, className = "" }: { index?: string; children: ReactNode; dark?: boolean; className?: string }) {
  return (
    <p className={`eyebrow-num${dark ? " eyebrow-num--dark" : ""} ${className}`}>
      {index ? (
        <>
          <b>{index}</b>
          <span aria-hidden="true"> · </span>
        </>
      ) : null}
      <span>{children}</span>
    </p>
  );
}

/**
 * Splits `text` on spaces into masked words that rise into place on reveal:
 * `<span class="ml-w"><span class="ml-i" style="--i:n">word</span></span>`, with real
 * spaces between words so screen readers read the sentence normally.
 * The last `accent` words are wrapped together in one accent span.
 * `type`: the accent words type themselves in, letter by letter, behind a blinking yellow caret
 * (page-hero h1s). Pure CSS from first paint: each letter is an aria-hidden span with its index
 * in --c, and a visually hidden copy carries the words for screen readers. With motion off the
 * letters simply show.
 */
export function SplitWords({
  text,
  accent = 0,
  accentStyle = "color",
  startIndex = 0,
  type = false,
}: {
  text: string;
  accent?: number;
  accentStyle?: AccentStyle;
  startIndex?: number;
  type?: boolean;
}) {
  const words = text.split(/\s+/).filter(Boolean);
  const cut = Math.max(0, words.length - Math.max(0, Math.floor(accent)));
  const word = (w: string, k: number) => (
    <span className="ml-w" key={k}>
      <span className="ml-i" style={{ "--i": startIndex + k } as CSSProperties}>
        {tightPunct(w)}
      </span>
    </span>
  );
  const join = (list: string[], offset: number) => list.flatMap((w, k) => (k === 0 ? [word(w, offset + k)] : [" ", word(w, offset + k)]));
  const plain = join(words.slice(0, cut), 0);
  const accented = words.slice(cut);
  if (accented.length === 0) return <>{plain}</>;
  if (type) {
    // Letters numbered across the accent words (the space between words counts as one step).
    const chars = accented.map((w) => Array.from(w));
    const offsets = chars.map((_, k) => chars.slice(0, k).reduce((n, l) => n + l.length + 1, 0));
    const total = chars.reduce((n, l) => n + l.length, 0) + chars.length - 1;
    const typed = chars.map((list, k) => {
      const letters = list.map((ch, j) => (
        <span key={j} className="tw-c" style={{ "--c": offsets[k] + j } as CSSProperties}>
          {ch}
        </span>
      ));
      return (
        <span className="ml-w" key={k}>
          <span className="ml-i">{letters}</span>
        </span>
      );
    });
    const typedNodes = typed.flatMap((n, k) => (k === 0 ? [n] : [" ", n]));
    return (
      <>
        {plain}
        {plain.length ? " " : null}
        <span className={`${ACCENT_CLASS[accentStyle]} type-words`} style={{ "--tw-start": `${(startIndex + cut) * 45 + 350}ms`, "--tw-n": total } as CSSProperties}>
          <span className="visually-hidden">{accented.join(" ")}</span>
          <span aria-hidden="true">{typedNodes}</span>
          <span aria-hidden="true" className="tw-caret" />
        </span>
      </>
    );
  }
  return (
    <>
      {plain}
      {plain.length ? " " : null}
      <span className={ACCENT_CLASS[accentStyle]}>{join(accented, cut)}</span>
    </>
  );
}

// Every size: max <= 2.5 x min with a rem term in the preferred value, so text keeps growing
// under browser zoom up to 200% (SC 1.4.4); a vw-only middle value barely grows when zoomed.
const SIZE = {
  /** In-card / aside section heads. */
  sm: "text-[clamp(1.5rem,1.2rem_+_1vw,2rem)] leading-[1.1] tracking-[-0.025em]",
  md: "text-[clamp(1.875rem,1.2rem_+_2.4vw,3.25rem)] leading-[1.02] tracking-[-0.035em]",
  lg: "text-[clamp(2.25rem,1.4rem_+_3vw,4rem)] leading-[1.02] tracking-[-0.035em]",
  xl: "text-[clamp(3.5rem,2rem_+_6vw,8.5rem)] leading-[.95] tracking-[-0.045em]",
} as const;

export type SectionTitleProps = {
  id: string;
  index?: string;
  kicker: string;
  title: string;
  accent?: number;
  accentStyle?: AccentStyle;
  lead?: ReactNode;
  dark?: boolean;
  align?: "left" | "center";
  size?: "sm" | "md" | "lg" | "xl";
  as?: "h2" | "h3" | "h4";
  /** "split" (>=1024px): eyebrow + title on the left 7/12, lead + actions on the right 5/12, bottom-aligned. */
  layout?: "stack" | "split";
  /** Buttons/links under the lead (or in the right column when split). */
  actions?: ReactNode;
  className?: string;
};

/** Eyebrow + masked heading (+ optional lead and actions) inside `.reveal` block(s). */
export function SectionTitle({
  id,
  index,
  kicker,
  title,
  accent = 0,
  accentStyle = "color",
  lead,
  dark = false,
  align = "left",
  size = "md",
  as = "h2",
  layout = "stack",
  actions,
  className = "",
}: SectionTitleProps) {
  const Heading = as;
  const center = align === "center" && layout !== "split";
  const leadSize = size === "sm" ? "text-base md:text-[1.0625rem]" : "text-lg";
  const leadClass = `max-w-[62ch] ${leadSize} leading-relaxed text-pretty ${dark ? "text-white/85" : "text-muted"}${center ? " mx-auto" : ""}`;
  const leadNode = lead ? typeof lead === "string" ? <p className={leadClass}>{lead}</p> : <div className={leadClass}>{lead}</div> : null;
  const actionsNode = actions ? <div className={`flex flex-wrap items-center gap-3${center ? " justify-center" : ""}`}>{actions}</div> : null;
  const head = (
    <>
      <EyebrowNum index={index} dark={dark}>
        {kicker}
      </EyebrowNum>
      <Heading id={id} className={`mask-lines ${size === "sm" ? "mt-2" : "mt-3"} font-extrabold text-balance [overflow-wrap:anywhere] ${SIZE[size]} ${dark ? "text-white" : "text-ink"}`}>
        <SplitWords text={title} accent={accent} accentStyle={accentStyle} />
      </Heading>
    </>
  );

  if (layout === "split") {
    return (
      <div className={`grid gap-5 lg:grid-cols-12 lg:items-end lg:gap-10${dark ? " on-dark" : ""} ${className}`}>
        <div className="reveal min-w-0 lg:col-span-7">{head}</div>
        {leadNode || actionsNode ? (
          <div className="reveal grid min-w-0 gap-5 lg:col-span-5 lg:pb-1" style={{ "--reveal-delay": "120ms" } as CSSProperties}>
            {leadNode}
            {/* Actions alone (no lead) sit at the container's right edge instead of floating mid-row. */}
            {actionsNode && !leadNode ? <div className="lg:flex lg:justify-end">{actionsNode}</div> : actionsNode}
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className={`reveal max-w-3xl${dark ? " on-dark" : ""}${center ? " mx-auto text-center" : ""} ${className}`}>
      {head}
      {leadNode ? <div className={size === "sm" ? "mt-3" : "mt-5"}>{leadNode}</div> : null}
      {actionsNode ? <div className="mt-6">{actionsNode}</div> : null}
    </div>
  );
}
