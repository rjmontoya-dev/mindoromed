"use client";

import { useEffect, useRef, useState } from "react";
import { BuildingIllustration } from "./BuildingIllustration";
import type { BuildingScene } from "./scene";

/**
 * Right edge of the hero's text panel as a fraction of the canvas width, or null when the panel
 * does not sit over the canvas (phones: it is below the banner). The scene frames the building in
 * the space to its right.
 */
function measurePanelEdge(canvas: HTMLCanvasElement): number | null {
  const section = canvas.closest("section");
  const panel = section?.querySelector<HTMLElement>("[data-hero-panel]") ?? section?.querySelector<HTMLElement>(".container-page > div");
  if (!panel) return null;
  const cr = canvas.getBoundingClientRect();
  const pr = panel.getBoundingClientRect();
  if (cr.width <= 0 || pr.width <= 0) return null;
  if (pr.top >= cr.bottom || pr.bottom <= cr.top) return null;
  return (pr.right - cr.left) / cr.width;
}

/**
 * The home-banner 3D building. Purely decorative (aria-hidden): nothing on the page depends on it.
 * - Starts after first paint, when the browser is idle.
 * - Pauses when off-screen, when the tab is hidden and while the 3D tour is open.
 * - Shows a flat drawing until it is ready, and instead of it when WebGL is unavailable.
 */
export function BuildingCanvas({ className, textShare = 0.42 }: { className?: string; textShare?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<"pending" | "3d" | "flat">("pending");
  // The flat drawing stays under the canvas until the canvas has faded in (no blink between them).
  const [faded, setFaded] = useState(false);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let scene: BuildingScene | null = null;
    let cancelled = false;
    const cleanups: (() => void)[] = [];

    const start = async () => {
      const mod = await import("./scene");
      if (cancelled) return;
      if (!mod.canRunBuilding3D()) {
        setMode("flat");
        return;
      }
      try {
        scene = mod.createBuildingScene({
          mode: "hero",
          canvas,
          textShare,
          textEdge: () => measurePanelEdge(canvas),
          onContextLost: () => setMode("flat"),
        });
      } catch {
        setMode("flat");
        return;
      }
      setMode("3d");
      // In case the fade's transitionend never arrives (e.g. the tab was hidden).
      const fadeSafety = window.setTimeout(() => setFaded(true), 1000);
      cleanups.push(() => window.clearTimeout(fadeSafety));

      let onScreen = true;
      // The tour lives in the layout, so it can already be open when the hero starts.
      let tourOpen = document.documentElement.dataset.tour === "open";
      const sync = () => scene?.setActive(onScreen && !tourOpen);
      const ro = new ResizeObserver(() => scene?.resize());
      ro.observe(canvas);
      cleanups.push(() => ro.disconnect());
      const io = new IntersectionObserver(([e]) => {
        onScreen = e.isIntersecting;
        sync();
      });
      io.observe(canvas);
      cleanups.push(() => io.disconnect());
      // Pause the banner while the 3D tour is open.
      const onTour = (e: Event) => {
        tourOpen = !!(e as CustomEvent<boolean>).detail;
        sync();
      };
      window.addEventListener("mmcc:tour-state", onTour);
      cleanups.push(() => window.removeEventListener("mmcc:tour-state", onTour));
      sync();
    };

    // Initialise after first paint, when the main thread is idle.
    // (Safari has no requestIdleCallback: fall back to a short timeout.)
    const idle: Partial<Pick<Window, "requestIdleCallback" | "cancelIdleCallback">> = window;
    if (idle.requestIdleCallback && idle.cancelIdleCallback) {
      const cancel = idle.cancelIdleCallback.bind(window);
      const id = idle.requestIdleCallback.call(window, () => void start(), { timeout: 1500 });
      cleanups.push(() => cancel(id));
    } else {
      const id = window.setTimeout(() => void start(), 200);
      cleanups.push(() => window.clearTimeout(id));
    }

    return () => {
      cancelled = true;
      cleanups.forEach((fn) => fn());
      scene?.dispose();
      scene = null;
    };
  }, [textShare]);

  return (
    <div className={`relative ${className ?? ""}`}>
      {(mode !== "3d" || !faded) && (
        // Flat drawing: shown while the 3D loads and when the device can't show 3D. It comes first
        // in the DOM so the canvas fades in on top of it.
        <div className="absolute inset-0 overflow-hidden bg-gradient-to-b from-glass via-mist to-cloud" aria-hidden="true">
          <BuildingIllustration className="absolute bottom-[4%] left-1/2 w-[min(94%,720px)] -translate-x-1/2 lg:left-auto lg:right-[3%] lg:w-[min(50%,760px)] lg:translate-x-0" />
        </div>
      )}
      <canvas
        ref={ref}
        className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${mode === "3d" ? "opacity-100" : "opacity-0"}`}
        aria-hidden="true"
        onTransitionEnd={(e) => {
          if (e.propertyName === "opacity" && mode === "3d") setFaded(true);
        }}
      />
    </div>
  );
}
