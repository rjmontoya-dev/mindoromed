"use client";

import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { Icon } from "@/components/site/Icon";

/** Page scroll position that shows panel i in the pinned layout. */
function scrollTopFor(el: HTMLElement, st: HTMLElement, n: number, i: number) {
  const top = parseFloat(getComputedStyle(st).top) || 0;
  const dist = el.offsetHeight - st.offsetHeight;
  return el.getBoundingClientRect().top + window.scrollY - top + (n > 1 ? (i / (n - 1)) * dist : 0) + 1;
}

/**
 * Pinned horizontal story (home section 3). On desktop (>= 1024 x 680, JS on, motion allowed)
 * the kit CSS (`.hs*` in globals.css) pins `.hs-sticky` under the header and lays the panels
 * out in one row; scrolling the page down slides that row sideways, one panel per 100vh of
 * scroll, with a slight depth tilt on the panels that are moving in or out.
 * Everywhere else (phones, tablets, reduced motion, no JS) the panels simply stack.
 *
 * The section heading sits at the top of the pinned stage, so heading, panel and tabs fit one
 * screen. The chapter tabs (yellow 01-04 numbers) sit centred at the bottom of the stage
 * (centred above the stack otherwise). Each panel has a coloured marquee band that loops on
 * its own (no pause control, at the client's request); reduced motion never starts them.
 *
 * Everything per frame is a DOM write inside one rAF (no React state on scroll).
 */
export function HorizontalStory({ items, fil, header, children }: { items: { id: string; label: string }[]; fil: boolean; header: ReactNode; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const sticky = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const n = items.length;

  useEffect(() => {
    const el = root.current;
    const st = sticky.current;
    const tr = track.current;
    if (!el || !st || !tr) return;
    const panels = Array.from(tr.children) as HTMLElement[];
    const links = Array.from(el.querySelectorAll<HTMLAnchorElement>("[data-hs-tab]"));
    const full = () => document.documentElement.getAttribute("data-motion") === "full";
    let raf = 0;
    let current = -1;

    const isPinned = () => getComputedStyle(st).position === "sticky";

    const setActive = (i: number) => {
      if (i === current) return;
      current = i;
      links.forEach((a, k) => (k === i ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
    };

    const update = () => {
      raf = 0;
      if (isPinned()) {
        const top = parseFloat(getComputedStyle(st).top) || 0;
        const dist = el.offsetHeight - st.offsetHeight;
        const p = dist > 0 ? Math.min(1, Math.max(0, (top - el.getBoundingClientRect().top) / dist)) : 0;
        const pos = p * (n - 1);
        tr.style.transform = `translate3d(${-pos * st.clientWidth}px,0,0)`;
        const tilt = full();
        panels.forEach((panel, i) => {
          const inner = panel.firstElementChild as HTMLElement | null;
          if (!inner) return;
          const d = Math.max(-1, Math.min(1, i - pos));
          inner.style.transform = tilt ? `perspective(1600px) rotateY(${d * -9}deg) scale(${1 - Math.abs(d) * 0.06})` : "";
          inner.style.opacity = tilt ? String(1 - Math.abs(d) * 0.35) : "";
        });
        setActive(Math.round(pos));
      } else {
        tr.style.transform = "";
        panels.forEach((panel) => {
          const inner = panel.firstElementChild as HTMLElement | null;
          if (inner) {
            inner.style.transform = "";
            inner.style.opacity = "";
          }
        });
        const mid = window.innerHeight * 0.5;
        let i = 0;
        panels.forEach((panel, k) => {
          if (panel.getBoundingClientRect().top <= mid) i = k;
        });
        setActive(i);
      }
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    // Tabbing into a panel that is off to the side: jump the page so that panel is in view
    // (and undo any sideways scroll the browser tried on the clipped stage).
    // The browser scrolls the focused element into view after focusin, so wait a frame.
    const onFocusIn = (e: FocusEvent) => {
      if (!isPinned()) return;
      const i = panels.findIndex((p) => p.contains(e.target as Node));
      requestAnimationFrame(() => {
        st.scrollLeft = 0;
        if (i >= 0 && i !== current) window.scrollTo({ top: scrollTopFor(el, st, n, i), behavior: "auto" });
      });
    };
    // The clipped stage itself must never scroll sideways (only the track moves).
    const onStageScroll = () => {
      if (st.scrollLeft !== 0) st.scrollLeft = 0;
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    st.addEventListener("focusin", onFocusIn);
    st.addEventListener("scroll", onStageScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      st.removeEventListener("focusin", onFocusIn);
      st.removeEventListener("scroll", onStageScroll);
    };
  }, [n]);

  const onTab = (e: MouseEvent<HTMLAnchorElement>, i: number) => {
    const el = root.current;
    const st = sticky.current;
    if (!el || !st || getComputedStyle(st).position !== "sticky") return; // stacked: plain in-page link
    e.preventDefault();
    window.scrollTo({ top: scrollTopFor(el, st, n, i), behavior: document.documentElement.getAttribute("data-motion") === "static" ? "auto" : "smooth" });
  };

  return (
    <div ref={root} className="hs" style={{ ["--hs-n" as string]: n }}>
      <div ref={sticky} className="hs-sticky">
        {/* Section heading: inside the pinned stage, so heading + panel + tabs fit one screen. */}
        <div className="hs-head">{header}</div>

        <div ref={track} className="hs-track">
          {children}
        </div>

        {/* Chapter tabs with yellow 01-04 numbers, centred (bottom of the pinned stage; above the stack otherwise). */}
        <div className="hs-dock">
          <nav aria-label={fil ? "Mga kabanata" : "Chapters"} className="story-dock">
            <ul className="grid grid-cols-2 gap-1.5 rounded-[1.75rem] bg-navy p-2 shadow-float ring-2 ring-amber/50 sm:grid-cols-4 sm:rounded-full">
              {items.map((it, i) => (
                <li key={it.id} className="flex">
                  <a
                    href={`#${it.id}`}
                    data-hs-tab={i}
                    onClick={(e) => onTab(e, i)}
                    aria-current={i === 0 ? "true" : undefined}
                    className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-5 text-center text-base font-bold whitespace-nowrap sm:min-w-36"
                  >
                    <span className="dock-num tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                    {it.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </div>
  );
}

/** Looping band of short facts along the bottom of a panel. Decorative: the panel text says it all. */
export function StoryBand({ items, tone }: { items: string[]; tone: "er" | "teal" | "aqua" | "amber" }) {
  // Repeat so one group is wider than a wide screen; two identical groups loop seamlessly.
  const group = [...items, ...items];
  const row = (hidden: boolean) => (
    <ul className="hs-band-group" aria-hidden={hidden || undefined}>
      {group.map((t, i) => (
        <li key={i} className="flex items-center gap-6 pr-6">
          <span>{t}</span>
          <Icon name="plus" size={18} className="shrink-0 opacity-80" />
        </li>
      ))}
    </ul>
  );
  return (
    <div aria-hidden="true" className="hs-band" data-tone={tone}>
      <div className="hs-band-row">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
