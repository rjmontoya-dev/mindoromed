// Server-safe hero bits (no "use client"): CubeIcon and HeroInfoCard are plain markup.
// HeroGreeting (needs the client clock) lives in HeroGreeting.tsx; OPEN_TOUR_EVENT in motion/gate.ts.
import type { ReactNode } from "react";
import { Icon, IconTile } from "./Icon";

export function CubeIcon({ size = 18, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true" focusable="false">
      <path d="M12 2.5l8.5 4.75v9.5L12 21.5l-8.5-4.75v-9.5z" />
      <path d="M12 12l8.5-4.75M12 12v9.5M12 12L3.5 7.25" />
    </svg>
  );
}

/**
 * Small solid info card that floats over the hero photo's edge on large screens
 * (text is on the card, never on the photo). On phones the cards sit in a grid
 * below the photo; the layout classes come from the caller.
 * `tone="er"` tints the icon tile emergency red (the title says "Emergency" too).
 */
export function HeroInfoCard({ icon, title, line, tone = "teal", href }: { icon: string; title: ReactNode; line: ReactNode; tone?: "teal" | "er"; href?: string }) {
  const body = (
    <>
      <IconTile name={icon} size="md" tone={tone === "er" ? "er" : "teal"} />
      <span className="min-w-0">
        <span className="block text-base font-bold leading-snug text-ink">{title}</span>
        <span className="block text-base leading-snug text-muted">{line}</span>
      </span>
      {href ? <Icon name="arrow" size={18} className="arrow-nudge ml-auto shrink-0 text-blue" /> : null}
    </>
  );
  // Glass over the hero mesh (ink/muted/blue text pass on the glass composite; see scripts/contrast.mjs).
  const cls = "glass flex h-full min-h-11 items-center gap-3 rounded-2xl !bg-surface/95 px-4 py-3 !shadow-lift";
  return href ? (
    <a href={href} className={`group ${cls} transition-colors hover:!border-blue`}>
      {body}
    </a>
  ) : (
    <div className={cls}>{body}</div>
  );
}
