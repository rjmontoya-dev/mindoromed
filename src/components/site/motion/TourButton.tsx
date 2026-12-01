"use client";

import type { ReactNode } from "react";
import { OPEN_TOUR_EVENT } from "./gate";

/**
 * Opens the 3D tour (Tour.tsx listens for OPEN_TOUR_EVENT) at a given stop:
 * 0 arrive, 1 ER, 2 entrance …
 * `js-only`: hidden without JavaScript (the tour needs scripts), so it is never a dead button.
 */
export function TourButton({ stop = 0, className, children }: { stop?: number; className: string; children: ReactNode }) {
  return (
    <button type="button" aria-haspopup="dialog" className={`js-only ${className}`} onClick={() => window.dispatchEvent(new CustomEvent<number>(OPEN_TOUR_EVENT, { detail: stop }))}>
      {children}
    </button>
  );
}
