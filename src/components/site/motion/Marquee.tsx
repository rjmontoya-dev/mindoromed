"use client";

import { useEffect, useRef } from "react";
import { Icon } from "../Icon";
import { useMotionLevel } from "./useMotion";

/** A ticker item: plain text, or text in another language than the page (SC 3.1.2). */
export type MarqueeItem = string | { text: string; lang?: string };

export type MarqueeProps = {
  items: MarqueeItem[];
  /** aria-label of the list. */
  label: string;
  className?: string;
  /** Icon name from ../Icon used between items (aria-hidden). */
  separatorIcon?: string;
};

const RANGE_START = 0.12;
const RANGE_END = 0.88;

/**
 * The facts ticker. It never moves on its own (no loop, no autoplay, so no Pause
 * button is needed under SC 2.2.2): one row that slides left only as the visitor
 * scrolls the band through the viewport, reaching its last item as it leaves.
 * - No JS, static level or reduced motion: a wrapped, centred static list (CSS).
 * - Animated (`.js` + guards): the row is `max-content`; this component measures how far
 *   it overflows (`--tk-shift`, ResizeObserver) and CSS translates it by
 *   `--tk-p × --tk-shift`. `--tk-p` comes from a CSS view() timeline where supported;
 *   elsewhere a passive scroll listener (attached only while the band is in view) writes
 *   it inside requestAnimationFrame. When the row fits, nothing moves.
 */
export function Marquee({ items, label, className = "", separatorIcon = "cross" }: MarqueeProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const level = useMotionLevel();

  useEffect(() => {
    const root = rootRef.current;
    const view = viewRef.current;
    const list = listRef.current;
    if (!root || !view || !list) return;
    const reset = () => {
      root.style.removeProperty("--tk-shift");
      root.style.removeProperty("--tk-p");
      delete root.dataset.overflow;
    };
    if (level === null || level === "static") {
      reset();
      return;
    }

    const measure = () => {
      const shift = Math.max(0, Math.ceil(list.scrollWidth - view.clientWidth));
      root.style.setProperty("--tk-shift", `${shift}px`);
      if (shift > 0) root.dataset.overflow = "";
      else delete root.dataset.overflow;
    };
    measure();
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
    ro?.observe(view);
    ro?.observe(list);

    const native = typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("animation-timeline: view()");
    let io: IntersectionObserver | null = null;
    let raf = 0;
    let listening = false;
    const frame = () => {
      raf = 0;
      const r = root.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const raw = (vh - r.top) / (vh + r.height);
      const p = Math.min(1, Math.max(0, (raw - RANGE_START) / (RANGE_END - RANGE_START)));
      root.style.setProperty("--tk-p", p.toFixed(4));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (listening) return;
      listening = true;
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll, { passive: true });
      onScroll();
    };
    const stop = () => {
      if (!listening) return;
      listening = false;
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };
    if (!native) {
      // Settle the right end state even before the first scroll (e.g. a reload mid-page).
      frame();
      if ("IntersectionObserver" in window) {
        io = new IntersectionObserver((entries) => {
          const last = entries[entries.length - 1];
          if (last?.isIntersecting) start();
          else {
            stop();
            frame();
          }
        });
        io.observe(root);
      } else start();
    }

    return () => {
      ro?.disconnect();
      io?.disconnect();
      stop();
      reset();
    };
  }, [level]);

  return (
    <div ref={rootRef} className={`marquee ${className}`}>
      <div ref={viewRef} className="marquee-view">
        <ul ref={listRef} className="marquee-list" aria-label={label}>
          {items.map((item, i) => {
            const { text, lang } = typeof item === "string" ? { text: item, lang: undefined } : item;
            return (
              <li key={i} className="marquee-item">
                <span lang={lang}>{text}</span>
                <Icon name={separatorIcon} size={18} className="marquee-sep" />
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
