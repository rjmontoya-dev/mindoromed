"use client";

import { useEffect, useRef, useState } from "react";
import { LogoMark } from "./LogoMark";
import type { LogoScene, LogoSceneOptions } from "./logoScene";

type Props = LogoSceneOptions & {
  className?: string;
  /** Called with the scene once it is ready (used by the loader to play the intro). */
  onReady?: (scene: LogoScene) => void;
  /** Called when 3D is not available, so the caller can skip its intro. */
  onFallback?: () => void;
  fallbackSize?: number | string;
  /** Show the flat logo while the 3D scene loads. */
  placeholder?: boolean;
};

/** Mounts the Three.js logo, pauses it off-screen, and shows the SVG logo when 3D is off. */
export function LogoCanvas({ className, onReady, onFallback, fallbackSize = "70%", placeholder = false, ...options }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<"pending" | "3d" | "flat">("pending");
  const optionsRef = useRef(options);
  const callbacks = useRef({ onReady, onFallback });
  useEffect(() => {
    callbacks.current = { onReady, onFallback };
  });

  useEffect(() => {
    let scene: LogoScene | null = null;
    let cancelled = false;
    const canvas = ref.current;
    const cleanups: (() => void)[] = [];

    (async () => {
      const mod = await import("./logoScene");
      if (cancelled || !canvas) return;
      if (!mod.canRun3D()) {
        setMode("flat");
        callbacks.current.onFallback?.();
        return;
      }
      try {
        scene = mod.createLogoScene(canvas, optionsRef.current);
      } catch {
        setMode("flat");
        callbacks.current.onFallback?.();
        return;
      }
      setMode("3d");
      callbacks.current.onReady?.(scene);

      const ro = new ResizeObserver(() => scene?.resize());
      ro.observe(canvas);
      cleanups.push(() => ro.disconnect());

      const io = new IntersectionObserver(([entry]) => scene?.setActive(entry.isIntersecting && !document.hidden));
      io.observe(canvas);
      cleanups.push(() => io.disconnect());

      const onVisibility = () => scene?.setActive(!document.hidden);
      document.addEventListener("visibilitychange", onVisibility);
      cleanups.push(() => document.removeEventListener("visibilitychange", onVisibility));

      if (optionsRef.current.interactive !== false) {
        const onMove = (e: PointerEvent) => {
          scene?.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
        };
        window.addEventListener("pointermove", onMove, { passive: true });
        cleanups.push(() => window.removeEventListener("pointermove", onMove));
      }
    })();

    return () => {
      cancelled = true;
      cleanups.forEach((fn) => fn());
      scene?.dispose();
    };
  }, []);

  return (
    <div className={`relative ${className ?? ""}`}>
      <canvas ref={ref} className={`absolute inset-0 h-full w-full transition-opacity duration-500 ${mode === "3d" ? "opacity-100" : "opacity-0"}`} aria-hidden="true" />
      {mode === "flat" || (mode === "pending" && placeholder) ? (
        <div className={`absolute inset-0 grid place-items-center transition-opacity duration-500 ${mode === "pending" ? "opacity-60" : ""}`}>
          <LogoMark size={fallbackSize} animated className="drop-shadow-[0_20px_40px_rgba(13,90,163,0.45)] animate-float" />
        </div>
      ) : null}
    </div>
  );
}
