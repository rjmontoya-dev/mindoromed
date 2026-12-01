"use client";

import { useSyncExternalStore } from "react";
import { computeMotionLevel, MOTION_EVENT, type MotionLevel } from "./gate";

const REDUCE_QUERY = "(prefers-reduced-motion: reduce)";
const FINE_QUERY = "(hover: hover) and (pointer: fine)";

/* ---------- motion level ---------- */

function readLevel(): MotionLevel {
  const v = document.documentElement.getAttribute("data-motion");
  // No attribute means the gate script has not run (not wired yet): compute it the same way.
  return v === "full" || v === "lite" || v === "static" ? v : computeMotionLevel();
}

function subscribeLevel(onChange: () => void) {
  window.addEventListener(MOTION_EVENT, onChange);
  const mo = new MutationObserver(onChange);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
  const mq = window.matchMedia(REDUCE_QUERY);
  mq.addEventListener("change", onChange);
  return () => {
    window.removeEventListener(MOTION_EVENT, onChange);
    mo.disconnect();
    mq.removeEventListener("change", onChange);
  };
}

const serverNull = () => null;

/** html[data-motion] as React state. `null` on the server and while hydrating. */
export function useMotionLevel(): MotionLevel | null {
  return useSyncExternalStore<MotionLevel | null>(subscribeLevel, readLevel, serverNull);
}

/* ---------- media queries ---------- */

type MediaStore = { subscribe: (cb: () => void) => () => void; get: () => boolean };
const mediaStores = new Map<string, MediaStore>();

function mediaStore(query: string): MediaStore {
  let store = mediaStores.get(query);
  if (!store) {
    store = {
      subscribe: (cb) => {
        const mq = window.matchMedia(query);
        mq.addEventListener("change", cb);
        return () => mq.removeEventListener("change", cb);
      },
      get: () => window.matchMedia(query).matches,
    };
    mediaStores.set(query, store);
  }
  return store;
}

/** matchMedia as React state. `null` on the server and while hydrating. */
export function useMediaQuery(query: string): boolean | null {
  const store = mediaStore(query);
  return useSyncExternalStore<boolean | null>(store.subscribe, store.get, serverNull);
}

/** "(hover: hover) and (pointer: fine)": a mouse or trackpad. `null` while hydrating. */
export function useFinePointer(): boolean | null {
  return useMediaQuery(FINE_QUERY);
}

/** The OS-level "reduce motion" setting. `null` while hydrating. */
export function usePrefersReducedMotion(): boolean | null {
  return useMediaQuery(REDUCE_QUERY);
}

