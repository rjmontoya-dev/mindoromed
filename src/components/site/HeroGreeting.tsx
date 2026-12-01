"use client";

import { manilaHour, useClientValue } from "@/lib/useClientValue";

/** "Magandang umaga · Good morning" based on the time in the Philippines (the only client part of the hero bits). */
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
