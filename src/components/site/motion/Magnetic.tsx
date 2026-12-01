"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useFinePointer, useMotionLevel } from "./useMotion";

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * `<span class="magnetic inline-flex">`: the child drifts a few px toward a
 * mouse pointer (full motion level + fine pointer only), and springs back on
 * leave. Keyboard focus never moves it. NEVER wrap an ER / Call control.
 * For a full-width child on phones pass `className="w-full sm:w-auto"`.
 */
export function Magnetic({ children, strength = 0.2, max = 6, className = "" }: { children: ReactNode; strength?: number; max?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const level = useMotionLevel();
  const fine = useFinePointer();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (level !== "full" || !fine) {
      el.style.removeProperty("--mx");
      el.style.removeProperty("--my");
      return;
    }
    const lim = clamp(Math.abs(max), 0, 12);
    let raf = 0;
    let x = 0;
    let y = 0;
    let mx = 0;
    let my = 0;
    const frame = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      // Measure from the resting centre (the rect includes the current offset).
      const cx = r.left - mx + r.width / 2;
      const cy = r.top - my + r.height / 2;
      mx = clamp((x - cx) * strength, -lim, lim);
      my = clamp((y - cy) * strength, -lim, lim);
      el.style.setProperty("--mx", `${mx.toFixed(2)}px`);
      el.style.setProperty("--my", `${my.toFixed(2)}px`);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      x = e.clientX;
      y = e.clientY;
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const onLeave = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      mx = 0;
      my = 0;
      el.style.setProperty("--mx", "0px");
      el.style.setProperty("--my", "0px");
    };
    el.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerleave", onLeave, { passive: true });
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      if (raf) cancelAnimationFrame(raf);
      el.style.removeProperty("--mx");
      el.style.removeProperty("--my");
    };
  }, [level, fine, strength, max]);

  return (
    <span ref={ref} className={`magnetic inline-flex ${className}`}>
      {children}
    </span>
  );
}
