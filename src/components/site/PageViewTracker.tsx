"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

// The last page sent, so React's double effect run in development (and quick re-renders) do not
// count the same page twice.
let last = { path: "", at: 0 };

/** Tells the server about each page shown (Website > Analytics). Sends only the page path. */
export function PageViewTracker() {
  const pathname = usePathname();
  useEffect(() => {
    const now = Date.now();
    if (!pathname || (last.path === pathname && now - last.at < 2000)) return;
    last = { path: pathname, at: now };
    const body = JSON.stringify({ path: pathname });
    try {
      if (!navigator.sendBeacon?.("/api/public/view", new Blob([body], { type: "application/json" }))) {
        void fetch("/api/public/view", { method: "POST", body, keepalive: true, headers: { "Content-Type": "application/json" } });
      }
    } catch {
      // Counting must never get in the visitor's way.
    }
  }, [pathname]);
  return null;
}
