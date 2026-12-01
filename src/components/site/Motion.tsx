"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { manilaHour, useClientValue } from "@/lib/useClientValue";

const prefersReducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Watches every `.reveal` element and adds `.is-in` when it scrolls into view.
 * A MutationObserver on <main> also picks up elements added later: a new page,
 * or lists re-rendered after the language switch (router.refresh keeps the
 * pathname, so nothing else would notice them).
 */
export function RevealObserver() {
  useEffect(() => {
    const instant = !("IntersectionObserver" in window) || prefersReducedMotion();
    const io: IntersectionObserver | null = instant
      ? null
      : new IntersectionObserver(
          (entries) => {
            for (const e of entries) {
              if (e.isIntersecting) {
                e.target.classList.add("is-in");
                io?.unobserve(e.target);
              }
            }
          },
          { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
        );
    const watch = (el: Element) => {
      if (io) io.observe(el);
      else el.classList.add("is-in");
    };
    const scan = (root: Element | Document) => {
      if (root instanceof Element && root.matches(".reveal:not(.is-in)")) watch(root);
      root.querySelectorAll(".reveal:not(.is-in)").forEach(watch);
    };
    scan(document);

    const main = document.getElementById("main") ?? document.body;
    const mo = new MutationObserver((records) => {
      for (const r of records) {
        if (r.type === "childList") {
          r.addedNodes.forEach((n) => {
            if (n instanceof Element) scan(n);
          });
        } else if (r.target instanceof Element && r.target.matches(".reveal:not(.is-in)")) {
          // React rewrote the class list and dropped `is-in`.
          watch(r.target);
        }
      }
    });
    mo.observe(main, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
    return () => {
      mo.disconnect();
      io?.disconnect();
    };
  }, []);
  return null;
}

/**
 * Counts up from zero the first time it scrolls into view. Screen readers get
 * the final number only; with reduced motion the final number shows at once.
 */
export function CountUp({ to, suffix = "", duration = 1200 }: { to: number; suffix?: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [value, setValue] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      if (prefersReducedMotion()) {
        setValue(to);
        return;
      }
      const start = performance.now();
      const step = (now: number) => {
        const p = Math.min(1, (now - start) / duration);
        setValue(Math.round(to * (1 - Math.pow(1 - p, 3))));
        if (p < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [to, duration]);
  return (
    <span ref={ref} className="tabular-nums">
      <span aria-hidden="true">
        {value}
        {suffix}
      </span>
      <span className="visually-hidden">
        {to}
        {suffix}
      </span>
    </span>
  );
}

const TILT_LIMIT = 3;

/**
 * Card that leans slightly toward a mouse pointer (3° at most) with a soft
 * highlight. Off for touch, pen and reduced motion.
 */
export function Tilt({ children, className = "", max = TILT_LIMIT }: { children: ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const deg = Math.min(Math.abs(max), TILT_LIMIT);
  function onMove(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse" || prefersReducedMotion()) return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(1000px) rotateX(${(-y * deg).toFixed(2)}deg) rotateY(${(x * deg).toFixed(2)}deg) translateY(-2px)`;
    el.style.setProperty("--mx", `${((x + 0.5) * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${((y + 0.5) * 100).toFixed(1)}%`);
  }
  function onLeave() {
    const el = ref.current;
    if (el) el.style.transform = "";
  }
  return (
    <div ref={ref} onPointerMove={onMove} onPointerLeave={onLeave} className={`tilt group relative ${className}`}>
      {children}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 motion-reduce:hidden group-hover:opacity-100"
        style={{ background: "radial-gradient(24rem circle at var(--mx, 50%) var(--my, 50%), rgb(75 163 217 / 0.1), transparent 45%)" }}
      />
    </div>
  );
}

/**
 * "Magandang umaga" style greeting based on the time in the Philippines.
 * The English half uses the muted text token; pass `subClassName="text-white/85"`
 * when it sits on a deep blue band.
 */
export function TimeGreeting({ lang, subClassName = "text-muted" }: { lang: "en" | "fil"; subClassName?: string }) {
  const hour = useClientValue(manilaHour);
  const h = hour ?? 9;
  const fil = h < 12 ? "Magandang umaga" : h < 18 ? "Magandang hapon" : "Magandang gabi";
  const en = h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  return (
    <span className={`transition-opacity duration-300 ${hour === null ? "opacity-0" : "opacity-100"}`}>
      <span lang="fil">{fil}</span>
      {lang === "en" ? <span className={subClassName}> · {en}</span> : null}
    </span>
  );
}
