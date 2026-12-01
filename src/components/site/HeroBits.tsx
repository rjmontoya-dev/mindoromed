"use client";

import type { ReactNode } from "react";
import { Icon } from "./Icon";
import { manilaHour, useClientValue } from "@/lib/useClientValue";

/** Window event that opens the 3D tour (listened for in Tour.tsx); detail = optional stop index. */
export const OPEN_TOUR_EVENT = "mmcc:open-tour";

export function CubeIcon({ size = 18, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true" focusable="false">
      <path d="M12 2.5l8.5 4.75v9.5L12 21.5l-8.5-4.75v-9.5z" />
      <path d="M12 12l8.5-4.75M12 12v9.5M12 12L3.5 7.25" />
    </svg>
  );
}

/** "Magandang umaga · Good morning" based on the time in the Philippines. */
export function HeroGreeting({ lang }: { lang: "en" | "fil" }) {
  const hour = useClientValue(manilaHour);
  const h = hour ?? 9;
  const fil = h < 12 ? "Magandang umaga" : h < 18 ? "Magandang hapon" : "Magandang gabi";
  const en = h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  return (
    // Hidden until the client knows the local hour, so the greeting never flips after hydration.
    <span className={`transition-opacity duration-300 ${hour === null ? "opacity-0" : "opacity-100"}`}>
      <span lang="fil">{fil}</span>
      {lang === "en" ? <span className="text-muted"> · {en}, we&apos;re open 24/7</span> : <span className="text-muted"> · bukas 24/7</span>}
    </span>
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
      <span aria-hidden="true" className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${tone === "er" ? "bg-er-soft text-er-text" : "bg-mist text-blue"}`}>
        <Icon name={icon} size={22} />
      </span>
      <span className="min-w-0">
        <span className="block text-base font-bold leading-snug text-ink">{title}</span>
        <span className="block text-base leading-snug text-muted">{line}</span>
      </span>
    </>
  );
  const cls = "flex h-full min-h-11 items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 shadow-lift";
  return href ? (
    <a href={href} className={`${cls} transition hover:border-blue`}>
      {body}
    </a>
  ) : (
    <div className={cls}>{body}</div>
  );
}
