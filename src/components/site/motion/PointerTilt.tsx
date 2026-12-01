"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useFinePointer, useMotionLevel } from "./useMotion";

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * `.kit-tilt` wrapper. CSS gives it a resting 3D pose at ≥1024px with a fine
 * pointer (flat everywhere else). At the "full" motion level, while in view, a
 * mouse over it leans the pose by up to ±`max` degrees (rAF-throttled, written
 * to --tx / --ty). Leaving resets it. Never wrap an ER control.
 */
export function PointerTilt({
  children,
  className = "",
  max = 4,
  rest = true,
}: {
  children: ReactNode;
  className?: string;
  max?: number;
  /** false: no resting 3D pose (`.kit-tilt-flat`), only the live lean. Use for cards and inner-page frames. */
  rest?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const level = useMotionLevel();
  const fine = useFinePointer();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reset = () => {
      el.style.setProperty("--tx", "0deg");
      el.style.setProperty("--ty", "0deg");
    };
    if (level !== "full" || !fine) {
      el.style.removeProperty("--tx");
      el.style.removeProperty("--ty");
      return;
    }
    const wide = window.matchMedia("(min-width: 1024px)");
    const lim = clamp(Math.abs(max), 0, 12);
    let raf = 0;
    let x = 0;
    let y = 0;
    let attached = false;

    const frame = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const px = clamp((x - r.left) / r.width - 0.5, -0.5, 0.5);
      const py = clamp((y - r.top) / r.height - 0.5, -0.5, 0.5);
      el.style.setProperty("--tx", `${(-py * 2 * lim).toFixed(2)}deg`);
      el.style.setProperty("--ty", `${(px * 2 * lim).toFixed(2)}deg`);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !wide.matches) return;
      x = e.clientX;
      y = e.clientY;
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const onLeave = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      reset();
    };
    const attach = () => {
      if (attached) return;
      attached = true;
      el.addEventListener("pointermove", onMove, { passive: true });
      el.addEventListener("pointerleave", onLeave, { passive: true });
    };
    const detach = () => {
      if (!attached) return;
      attached = false;
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      onLeave();
    };
    const io = new IntersectionObserver((entries) => {
      const last = entries[entries.length - 1];
      if (last?.isIntersecting) attach();
      else detach();
    });
    io.observe(el);
    return () => {
      io.disconnect();
      detach();
      el.style.removeProperty("--tx");
      el.style.removeProperty("--ty");
    };
  }, [level, fine, max]);

  return (
    <div ref={ref} className={`${rest ? "kit-tilt" : "kit-tilt-flat"} ${className}`}>
      {children}
    </div>
  );
}
