"use client";

import { useEffect } from "react";
import { applyMotionLevel, MOTION_KEY } from "./gate";

/**
 * Keeps html[data-motion] current: re-applies the level when the OS
 * "reduce motion" setting changes, or when another tab changes the visitor's
 * choice (storage event). Mount once in the site layout. Renders nothing.
 */
export function MotionSync() {
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => {
      applyMotionLevel();
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === MOTION_KEY || e.key === null) applyMotionLevel();
    };
    mq.addEventListener("change", onChange);
    window.addEventListener("storage", onStorage);
    // The gate script normally sets this before paint; cover a page where it did not run.
    if (!document.documentElement.hasAttribute("data-motion")) applyMotionLevel();
    return () => {
      mq.removeEventListener("change", onChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);
  return null;
}
