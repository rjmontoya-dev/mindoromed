"use client";

import { manilaHour, useClientValue } from "@/lib/useClientValue";

export const OPEN_TOUR_EVENT = "mmcc:open-tour";

export function openTour(stop?: number) {
  window.dispatchEvent(new CustomEvent(OPEN_TOUR_EVENT, { detail: stop }));
}

export function CubeIcon({ size = 18, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true" focusable="false">
      <path d="M12 2.5l8.5 4.75v9.5L12 21.5l-8.5-4.75v-9.5z" />
      <path d="M12 12l8.5-4.75M12 12v9.5M12 12L3.5 7.25" />
    </svg>
  );
}

/**
 * Opens the 3D tour. Defaults to the token-based ghost button (light and dark
 * surfaces); pass `btn btn-light` or `btn btn-glass` on deep blue bands.
 */
export function OpenTourButton({ label, stop, className = "btn btn-ghost !min-h-13 !px-6 !text-base" }: { label: string; stop?: number; className?: string }) {
  return (
    <button type="button" className={className} aria-haspopup="dialog" onClick={() => openTour(stop)}>
      <CubeIcon /> {label}
    </button>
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
