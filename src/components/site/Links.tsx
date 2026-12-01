import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/site/Icon";

/**
 * Site-wide link styles without resting underlines (the client read underlined words as
 * misspellings). Every link keeps a non-colour cue instead: an arrow / external icon for
 * stand-alone links, a phone icon inside a pill for numbers, bold weight inside sentences.
 * The underline only appears on hover and keyboard focus, as extra feedback.
 */

/** Screen-reader suffix for links that open a new tab (one wording site-wide). */
export const NEW_TAB = { en: "(opens in a new tab)", fil: "(magbubukas sa bagong tab)" };

/** Underline on hover / keyboard focus only. Add to any link that already has a non-colour cue. */
export const LINK_HOVER = "underline-offset-[5px] decoration-2 hover:underline focus-visible:underline";

const ARROW_BASE = `group inline-flex min-h-11 items-center font-bold ${LINK_HOVER}`;

/** The arrow flows right after the last word (also when the label wraps) and nudges 3px on hover. */
function Label({ children, external, fil }: { children: ReactNode; external: boolean; fil: boolean }) {
  const icon = <Icon name={external ? "arrow-up-right" : "arrow"} size={16} className="arrow-nudge ml-1.5 inline-block align-[-0.18em]" />;
  const hidden = external ? <span className="visually-hidden"> {fil ? NEW_TAB.fil : NEW_TAB.en}</span> : null;
  return <span>{withTail(children, icon, hidden)}</span>;
}

/** Keeps the last word and the arrow on one line, so the arrow never wraps on its own. */
export function withTail(children: ReactNode, icon: ReactNode, extra?: ReactNode) {
  if (typeof children !== "string") {
    return (
      <>
        {children}
        {extra}
        {icon}
      </>
    );
  }
  const cut = children.lastIndexOf(" ");
  return (
    <>
      {cut > 0 ? children.slice(0, cut + 1) : null}
      <span className="whitespace-nowrap">
        {cut > 0 ? children.slice(cut + 1) : children}
        {extra}
        {icon}
      </span>
    </>
  );
}

export function ArrowLink({
  href,
  children,
  dark = false,
  external = false,
  fil = false,
  className = "",
}: {
  href: string;
  children: ReactNode;
  dark?: boolean;
  external?: boolean;
  fil?: boolean;
  className?: string;
}) {
  const cls = `${ARROW_BASE} ${dark ? "text-aqua" : "text-blue"} ${className}`;
  const label = (
    <Label external={external} fil={fil}>
      {children}
    </Label>
  );
  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>
        {label}
      </a>
    );
  }
  // In-page anchors stay plain <a> (no client navigation needed).
  if (href.startsWith("#")) {
    return (
      <a href={href} className={cls}>
        {label}
      </a>
    );
  }
  return (
    <Link href={href} className={cls}>
      {label}
    </Link>
  );
}

/** Tap-to-call pill: phone icon + number. `label` adds hidden context for screen readers. */
export function PhonePill({ tel, display, label, dark = false, className = "" }: { tel: string; display: string; label?: string; dark?: boolean; className?: string }) {
  return (
    <a
      href={`tel:${tel}`}
      className={`inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full border px-4 font-bold tabular-nums transition-colors ${
        dark ? "border-white/25 bg-white/10 text-white hover:border-aqua hover:text-aqua" : "border-line bg-surface text-blue hover:border-blue"
      } ${className}`}
    >
      <Icon name="phone" size={16} className="shrink-0" />
      {display}
      {label ? <span className="visually-hidden"> {label}</span> : null}
    </a>
  );
}
