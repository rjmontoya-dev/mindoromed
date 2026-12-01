// Motion gate for the public site. Plain module (no "use client"): the server
// root layout imports MOTION_GATE_SCRIPT and inlines it before first paint.
//
// html[data-motion] = "full" | "lite" | "static"
//   static: prefers-reduced-motion: reduce, the visitor chose "Reduce motion"
//           (localStorage mmcc-motion = "static"), Save-Data, a 2g connection,
//           or deviceMemory <= 1.
//   lite:   deviceMemory < 4 or a 3g connection (Chromium-only hints).
//   full:   everything else.
// There is no timer fallback: if scripts never run there is no attribute, the
// CSS-only entrances still play (they end visible) and nothing JS-driven runs.

export type MotionLevel = "full" | "lite" | "static";

/** localStorage key: "static" when the visitor turned motion down, absent otherwise. */
export const MOTION_KEY = "mmcc-motion";
/** Window CustomEvent<MotionLevel> fired whenever applyMotionLevel() runs. */
export const MOTION_EVENT = "mmcc:motion";
/** Window CustomEvent<boolean> fired by the 3D tour (Tour.tsx) when it opens or closes. */
export const TOUR_STATE_EVENT = "mmcc:tour-state";
/** Window event that opens the 3D tour (listened for in Tour.tsx); detail = optional stop index. */
export const OPEN_TOUR_EVENT = "mmcc:open-tour";

const REDUCE_QUERY = "(prefers-reduced-motion: reduce)";

/**
 * Minified IIFE (no <script> tag) that sets html[data-motion] before first paint.
 * Starts and ends with ";" so it can be appended to another inline script as is.
 * Every storage and navigator access is inside try/catch.
 */
export const MOTION_GATE_SCRIPT =
  ';(function(){try{var d=document.documentElement,n=navigator,c=n.connection||{},e=String(c.effectiveType||""),m=n.deviceMemory,s=null,l="full";try{s=localStorage.getItem("' +
  MOTION_KEY +
  '")}catch(x){}if((window.matchMedia&&matchMedia("' +
  REDUCE_QUERY +
  '").matches)||s==="static"||c.saveData||e.indexOf("2g")>-1||(typeof m==="number"&&m<=1))l="static";else if((typeof m==="number"&&m<4)||e.indexOf("3g")>-1)l="lite";d.setAttribute("data-motion",l)}catch(x){}})();';

type NetworkInfo = { saveData?: boolean; effectiveType?: string };
type NavigatorHints = Navigator & { connection?: NetworkInfo; deviceMemory?: number };

/** Same rules as MOTION_GATE_SCRIPT, for client code. Returns "static" outside a browser. */
export function computeMotionLevel(): MotionLevel {
  if (typeof window === "undefined") return "static";
  try {
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(MOTION_KEY);
    } catch {
      stored = null;
    }
    const nav = navigator as NavigatorHints;
    const conn = nav.connection ?? {};
    const type = String(conn.effectiveType ?? "");
    const mem = nav.deviceMemory;
    const reduce = typeof window.matchMedia === "function" && window.matchMedia(REDUCE_QUERY).matches;
    if (reduce || stored === "static" || conn.saveData || type.includes("2g") || (typeof mem === "number" && mem <= 1)) return "static";
    if ((typeof mem === "number" && mem < 4) || type.includes("3g")) return "lite";
    return "full";
  } catch {
    return "static";
  }
}

/**
 * Why the level is static, or null when it is not:
 * - "os": prefers-reduced-motion (can never be overridden),
 * - "network": Save-Data or a 2g connection,
 * - "device": deviceMemory <= 1,
 * - "user": the visitor pressed "Reduce motion" (the only case the toggle can undo).
 * Same order of checks as computeMotionLevel(). Null outside a browser.
 */
export type StaticReason = "os" | "network" | "device" | "user";
export function staticReason(): StaticReason | null {
  if (typeof window === "undefined") return null;
  try {
    if (typeof window.matchMedia === "function" && window.matchMedia(REDUCE_QUERY).matches) return "os";
    const nav = navigator as NavigatorHints;
    const conn = nav.connection ?? {};
    if (conn.saveData || String(conn.effectiveType ?? "").includes("2g")) return "network";
    if (typeof nav.deviceMemory === "number" && nav.deviceMemory <= 1) return "device";
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(MOTION_KEY);
    } catch {
      stored = null;
    }
    return stored === "static" ? "user" : null;
  } catch {
    return null;
  }
}

/** Computes the level, writes html[data-motion] and dispatches MOTION_EVENT (detail = level). */
export function applyMotionLevel(): MotionLevel {
  const level = computeMotionLevel();
  if (typeof document === "undefined") return level;
  document.documentElement.setAttribute("data-motion", level);
  window.dispatchEvent(new CustomEvent<MotionLevel>(MOTION_EVENT, { detail: level }));
  return level;
}

/** "static" stores the visitor's choice; "auto" removes it. Then re-applies the level. */
export function setMotionPreference(pref: "static" | "auto"): void {
  try {
    if (pref === "static") window.localStorage.setItem(MOTION_KEY, "static");
    else window.localStorage.removeItem(MOTION_KEY);
  } catch {
    // Storage blocked (private mode, policy): the choice still applies for this page view.
    if (pref === "static" && typeof document !== "undefined") {
      document.documentElement.setAttribute("data-motion", "static");
      window.dispatchEvent(new CustomEvent<MotionLevel>(MOTION_EVENT, { detail: "static" }));
      return;
    }
  }
  applyMotionLevel();
}

/** True while the 3D tour dialog is open (Tour.tsx keeps html[data-tour="open"]). */
export function isTourOpen(): boolean {
  return typeof document !== "undefined" && document.documentElement.dataset.tour === "open";
}
