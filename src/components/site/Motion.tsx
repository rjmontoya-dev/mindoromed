"use client";

import { useEffect } from "react";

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
              // Also settle anything already scrolled past (fast scroll, End key, jump links),
              // so it never sits hidden above the reader waiting to animate in backwards.
              if (e.isIntersecting || e.boundingClientRect.bottom < 0) {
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

    // Safety net for fast flings on slow phones: IntersectionObserver only reports threshold
    // crossings on rendered frames, so an element that passes through the viewport between two
    // frames never fires. Once scrolling settles, settle anything at or above the fold.
    let idle = 0;
    const sweep = () => {
      const fold = window.innerHeight;
      const edge = window.innerWidth;
      document.querySelectorAll(".reveal:not(.is-in)").forEach((el) => {
        const r = el.getBoundingClientRect();
        // Cards waiting off to the side in a swipe row keep their entrance for the swipe.
        if (r.top < fold && r.left < edge && r.right > 0) {
          el.classList.add("is-in");
          io?.unobserve(el);
        }
      });
    };
    const onScroll = () => {
      window.clearTimeout(idle);
      idle = window.setTimeout(sweep, 160);
    };
    if (io) window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      mo.disconnect();
      io?.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(idle);
    };
  }, []);
  return null;
}
