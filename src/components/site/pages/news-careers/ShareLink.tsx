"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Icon } from "@/components/site/Icon";

const noop = () => () => {};
/** Native share sheet support (phones). Server snapshot is false, so the first paint matches the server. */
function useCanShare() {
  return useSyncExternalStore(
    noop,
    () => typeof navigator !== "undefined" && typeof navigator.share === "function",
    () => false,
  );
}

/**
 * Share row for an article or a job page: "Copy link" always, plus "Share…" where the
 * browser has a native share sheet. The result is announced in a polite status line.
 * No auto-moving content: "Link copied" clears itself after a while; the fallback that shows the
 * link to copy by hand stays until the next action, so nobody loses it mid-selection.
 */
export function ShareLink({ title, fil, tone = "light", className = "" }: { title: string; fil: boolean; tone?: "light" | "dark"; className?: string }) {
  const [msg, setMsg] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const canShare = useCanShare();
  const btn = tone === "dark" ? "btn btn-glass" : "btn btn-ghost";

  const say = (text: string, autoClear: boolean) => {
    setMsg(text);
    if (timer.current) clearTimeout(timer.current);
    timer.current = autoClear ? setTimeout(() => setMsg(""), 6000) : null;
  };
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const url = () => window.location.href.split("#")[0];

  const copy = async () => {
    const link = url();
    try {
      await navigator.clipboard.writeText(link);
      say(fil ? "Nakopya ang link." : "Link copied.", true);
    } catch {
      say(fil ? `Hindi makopya. Ito ang link: ${link}` : `Could not copy. Here is the link: ${link}`, false);
    }
  };
  const share = async () => {
    try {
      await navigator.share({ title, url: url() });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      await copy();
    }
  };

  return (
    <div className={`flex flex-wrap items-center gap-3 ${className}`}>
      <button type="button" onClick={copy} className={`${btn} group`}>
        <Icon name="copy" size={18} /> {fil ? "Kopyahin ang link" : "Copy link"}
      </button>
      {canShare ? (
        <button type="button" onClick={share} className={`${btn} group`}>
          <Icon name="share" size={18} /> {fil ? "Ibahagi" : "Share"}
        </button>
      ) : null}
      <p role="status" className={`min-w-0 break-all text-base font-semibold ${tone === "dark" ? "text-white" : "text-ink"}`}>
        {msg}
      </p>
    </div>
  );
}
