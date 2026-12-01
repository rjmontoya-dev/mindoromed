"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "../Icon";

/**
 * Copies a phone number to the clipboard. Shows "Copied" for 2 s (with a small
 * check pop) and announces the result in a polite status region. If copying is
 * blocked, the status reads the number out instead.
 */
export function CopyNumber({ value, fil, className = "", tone = "light" }: { value: string; fil: boolean; className?: string; tone?: "light" | "dark" }) {
  const [state, setState] = useState<"idle" | "ok" | "fail">("idle");
  const timer = useRef(0);

  useEffect(() => {
    const t = timer;
    return () => window.clearTimeout(t.current);
  }, []);

  async function copy() {
    window.clearTimeout(timer.current);
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
        ok = true;
      }
    } catch {
      ok = false;
    }
    setState(ok ? "ok" : "fail");
    if (ok) timer.current = window.setTimeout(() => setState("idle"), 2000);
  }

  const copied = state === "ok";
  const status =
    state === "ok"
      ? fil
        ? "Nakopya ang numero."
        : "Number copied."
      : state === "fail"
        ? fil
          ? `Hindi nakopya. Ang numero ay ${value}.`
          : `Copy didn't work. The number is ${value}.`
        : "";

  return (
    <>
      <button type="button" onClick={copy} data-copied={copied ? "" : undefined} className={`btn ${tone === "dark" ? "btn-glass" : "btn-ghost"} copy-pop ${className}`}>
        {copied ? <Icon name="check" size={20} /> : <Icon name="copy" size={20} />}
        {/* Both labels share one grid cell so the button keeps its width. */}
        <span className="grid [&>*]:[grid-area:1/1]">
          <span className={copied ? "invisible" : undefined}>{fil ? "Kopyahin ang numero" : "Copy number"}</span>
          <span className={copied ? undefined : "invisible"}>{fil ? "Nakopya" : "Copied"}</span>
        </span>
      </button>
      <span role="status" className="visually-hidden">
        {status}
      </span>
    </>
  );
}
