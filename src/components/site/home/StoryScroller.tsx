"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Wraps the story chapters and the sticky stage. Two IntersectionObservers only tell us
 * *when* to look: one watches the `[data-chapter]` articles through a thin band across the
 * middle of the viewport, the other watches the whole wrapper entering or leaving the
 * viewport. Whenever either fires, the active chapter is worked out from all chapters at
 * once (4 rect reads inside the IO callback, never in a scroll listener): the last chapter
 * whose top is above the middle of the viewport, or 1 when none is. So the state is right
 * after a jump from below, a direction change while the band straddles two chapters, or a
 * hash jump into the middle of the story.
 * Everything is a DOM attribute write (no React state, no scroll listener):
 * - root `data-active` = n (drives the stepped rail fill in the kit CSS),
 * - `[data-plate]` and `[data-num]` get `data-state` past / current / future,
 * - `[data-dock]` links get `aria-current="true"` on n only.
 * The kit CSS animates the swaps (instant under reduced / static motion).
 */
export function StoryScroller({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root || typeof IntersectionObserver === "undefined") return;
    const chapters = Array.from(root.querySelectorAll<HTMLElement>("[data-chapter]"));
    if (chapters.length === 0) return;
    const plates = Array.from(root.querySelectorAll<HTMLElement>("[data-plate]"));
    const nums = Array.from(root.querySelectorAll<HTMLElement>("[data-num]"));
    const docks = Array.from(root.querySelectorAll<HTMLElement>("[data-dock]"));
    let active = Number(root.dataset.active) || 1;

    const stateFor = (i: number, n: number) => (i < n ? "past" : i === n ? "current" : "future");

    const activate = (n: number) => {
      active = n;
      root.dataset.active = String(n);
      for (const el of plates) el.dataset.state = stateFor(Number(el.dataset.plate), n);
      for (const el of nums) el.dataset.state = stateFor(Number(el.dataset.num), n);
      for (const el of docks) {
        if (Number(el.dataset.dock) === n) el.setAttribute("aria-current", "true");
        else el.removeAttribute("aria-current");
      }
    };

    const sync = () => {
      const mid = window.innerHeight * 0.5;
      let next = 1;
      for (const c of chapters) {
        if (c.getBoundingClientRect().top <= mid) next = Number(c.dataset.chapter) || next;
      }
      if (next !== active) activate(next);
    };

    const band = new IntersectionObserver(sync, { rootMargin: "-45% 0px -45% 0px" });
    for (const c of chapters) band.observe(c);
    // Entering or leaving the viewport as a whole (e.g. after Home / back-to-top) resets too.
    const whole = new IntersectionObserver(sync);
    whole.observe(root);
    return () => {
      band.disconnect();
      whole.disconnect();
    };
  }, []);

  return (
    <div ref={ref} data-active="1" className={className}>
      {children}
    </div>
  );
}
