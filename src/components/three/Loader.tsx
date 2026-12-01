"use client";

import { useEffect, useRef, useState } from "react";
import { LogoCanvas } from "./LogoCanvas";
import type { LogoScene } from "./logoScene";
import { manilaHour, useClientValue } from "@/lib/useClientValue";

const SEEN_KEY = "mmcc-loader-seen";

function greetingFor(hour: number) {
  if (hour < 12) return { fil: "Magandang umaga", en: "Good morning" };
  if (hour < 18) return { fil: "Magandang hapon", en: "Good afternoon" };
  return { fil: "Magandang gabi", en: "Good evening" };
}

// Read once per page load, so finishing the loader doesn't change the answer mid-animation.
let seenAtLoad: boolean | undefined;
function wasSeen() {
  if (seenAtLoad === undefined) {
    try {
      seenAtLoad = sessionStorage.getItem(SEEN_KEY) === "1";
    } catch {
      seenAtLoad = false;
    }
  }
  return seenAtLoad;
}

/**
 * Opening loader, shown once per browser session: the 3D logo assembles itself,
 * a greeting fades in, then the whole layer lifts away to reveal the page.
 */
export function Loader() {
  const seen = useClientValue(wasSeen);
  const hour = useClientValue(manilaHour);
  const [phase, setPhase] = useState<"show" | "leaving" | "gone">("show");
  const done = useRef(false);
  const visible = seen === false && phase !== "gone";

  function finish() {
    if (done.current) return;
    done.current = true;
    try {
      sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      /* ignore */
    }
    setPhase("leaving");
    window.setTimeout(() => setPhase("gone"), 900);
  }

  useEffect(() => {
    if (seen !== false) return;
    // Never trap a visitor behind the loader.
    const safety = window.setTimeout(finish, 5200);
    return () => window.clearTimeout(safety);
  }, [seen]);

  useEffect(() => {
    document.documentElement.style.overflow = visible && phase === "show" ? "hidden" : "";
  }, [visible, phase]);

  async function onReady(scene: LogoScene) {
    await scene.playIntro();
    window.setTimeout(finish, 650);
  }

  if (!visible) return null;
  const greeting = greetingFor(hour ?? 9);

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center hero-bg transition-[opacity,transform] duration-[900ms] ease-[cubic-bezier(0.7,0,0.2,1)] ${
        phase === "leaving" ? "pointer-events-none -translate-y-full opacity-0" : ""
      }`}
      aria-live="polite"
      aria-label="Loading Mindoro Medical Center-Calapan"
    >
      <div className="petal-pattern absolute inset-0 opacity-40" />
      <LogoCanvas intro interactive={false} padding={1.05} className="h-[min(56vw,320px)] w-[min(56vw,320px)]" onReady={onReady} onFallback={() => window.setTimeout(finish, 1500)} />
      <div className="relative mt-6 text-center text-white" style={{ animation: "rise 0.8s var(--ease-out-soft) 1.4s both" }}>
        <p className="font-serif text-3xl italic md:text-4xl">{greeting.fil}.</p>
        <p className="mt-1 text-sm tracking-wide text-white/70">{greeting.en}, and welcome to Mindoro Medical Center-Calapan</p>
      </div>
      <button
        type="button"
        onClick={finish}
        className="absolute bottom-6 right-6 rounded-full px-4 py-2 text-xs font-semibold text-white/60 transition hover:bg-white/10 hover:text-white"
      >
        Skip
      </button>
    </div>
  );
}
