"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/admin/client";

/** Load a JSON endpoint, with reload() and an optional refresh interval. */
export function useData<T>(url: string, intervalMs = 0) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const alive = useRef(true);

  const reload = useCallback(async () => {
    // An empty URL means "nothing to load" (for data a role may not see).
    if (!url) {
      if (alive.current) setLoading(false);
      return;
    }
    try {
      const result = await api<T>(url);
      if (!alive.current) return;
      setData(result);
      setError("");
    } catch (err) {
      if (alive.current) setError(err instanceof Error ? err.message : "Could not load.");
    } finally {
      if (alive.current) setLoading(false);
    }
  }, [url]);

  useEffect(() => {
    alive.current = true;
    const first = window.setTimeout(() => void reload(), 0);
    const timer = intervalMs
      ? window.setInterval(() => {
          if (document.visibilityState === "visible") void reload();
        }, intervalMs)
      : 0;
    return () => {
      alive.current = false;
      window.clearTimeout(first);
      if (timer) window.clearInterval(timer);
    };
  }, [reload, intervalMs]);

  return { data, setData, error, loading, reload };
}

/** A clock that ticks so "updated 3 min ago" labels stay fresh. */
export function useNow(everyMs = 30_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), everyMs);
    return () => window.clearInterval(timer);
  }, [everyMs]);
  return now;
}

/** Close a panel with the Escape key. */
export function useEscape(onClose: () => void, active = true) {
  useEffect(() => {
    if (!active) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose, active]);
}
