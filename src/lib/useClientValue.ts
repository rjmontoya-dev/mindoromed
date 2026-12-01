"use client";

import { useSyncExternalStore } from "react";

const subscribeNever = () => () => {};

/**
 * Reads a browser-only value (time of day, storage, media queries) without a
 * hydration mismatch: `null` while hydrating, then the real value.
 * `get` must return a primitive so repeated reads compare equal.
 */
export function useClientValue<T extends string | number | boolean>(get: () => T): T | null {
  return useSyncExternalStore<T | null>(subscribeNever, get, () => null);
}

export function manilaHour() {
  return Number(new Intl.DateTimeFormat("en-PH", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Manila" }).format(new Date()));
}
