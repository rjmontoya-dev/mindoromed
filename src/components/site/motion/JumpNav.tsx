"use client";

import { useEffect, useRef } from "react";
import { Icon } from "../Icon";
import { headerBottom, watchScrollSpy } from "./scrollSpy";
import { useMotionLevel } from "./useMotion";

export type JumpLink = { href: `#${string}`; label: string; icon?: string };

/**
 * "On this page" chip bar. Real `#id` anchors in a scroll-row (phones) that wraps on large
 * screens; from 1024px it is a centred glass pill that sticks flush under the 73px header
 * (`sticky`, default true).
 * Scroll-spy (the visitor's own scrolling, one passive listener): the last section whose top has
 * reached the line under the header and the bar is the active one, so the chip matches what
 * fills the screen; aria-current="true" is written to the DOM (no React state). Once the last
 * section has scrolled away (closing CTA, footer), the sticky bar steps aside (data-past) so it
 * never sits over the closing card. On phones the active chip is kept in view by scrolling the
 * row itself sideways (never the page). Target sections need `scroll-mt-28 lg:scroll-mt-40`.
 * Render it as a direct child of the page (not inside the hero section) so it can stay sticky.
 */
export function JumpNav({ links, label, sticky = true, className = "" }: { links: JumpLink[]; label: string; sticky?: boolean; className?: string }) {
  const navRef = useRef<HTMLElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const level = useMotionLevel();

  useEffect(() => {
    const nav = navRef.current;
    const row = rowRef.current;
    if (!nav || !row) return;
    const anchors = Array.from(row.querySelectorAll<HTMLAnchorElement>("a[href^='#']"));
    const pairs = anchors
      .map((a) => ({ a, el: document.getElementById(decodeURIComponent(a.hash.slice(1))) }))
      .filter((p): p is { a: HTMLAnchorElement; el: HTMLElement } => Boolean(p.el))
      // Page order, so "the last one above the line" is well defined.
      .sort((x, y) => (x.el.compareDocumentPosition(y.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    if (!pairs.length) return;
    const targets = pairs.map((p) => p.el);
    const wide = window.matchMedia("(min-width: 1024px)");

    // Where a clicked chip lands (scroll padding + the section's scroll margin), plus a little air,
    // and never above the bottom of the header (+ the sticky bar on large screens).
    const line = () => {
      const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      const margin = parseFloat(getComputedStyle(targets[0]).scrollMarginTop) || 0;
      const floor = headerBottom() + (sticky && wide.matches ? nav.getBoundingClientRect().height : 0);
      return Math.max(floor, pad + margin) + 12;
    };

    return watchScrollSpy(targets, line, (index, past) => {
      if (sticky) {
        if (past) nav.setAttribute("data-past", "true");
        else nav.removeAttribute("data-past");
      }
      const active = index === null ? null : pairs[index].a;
      for (const a of anchors) {
        if (a === active) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
      }
      // Keep the active chip in view by scrolling the row sideways (phones / tablets only).
      if (active && row.scrollWidth > row.clientWidth + 1) {
        const left = active.offsetLeft - row.clientWidth / 2 + active.offsetWidth / 2;
        row.scrollTo({ left: Math.max(0, left), behavior: level === "full" ? "smooth" : "auto" });
      }
    });
  }, [level, links, sticky]);

  if (!links.length) return null;

  return (
    <nav
      ref={navRef}
      aria-label={label}
      className={`relative z-40 ${sticky ? "jump-nav-sticky lg:sticky lg:top-[73px]" : ""} ${className}`}
    >
      <div className="container-page">
        <div className={`lg:glass lg:mx-auto lg:w-fit lg:max-w-full lg:rounded-full lg:!bg-surface/90 lg:px-2 lg:py-1.5 ${sticky ? "lg:shadow-soft" : ""}`}>
          <div ref={rowRef} className="scroll-row lg:!gap-1.5 lg:justify-center">
            {links.map((l) => (
              <a key={l.href} href={l.href} className="group chip chip-link shadow-soft hover:border-blue hover:text-blue lg:!min-h-11 lg:!shadow-none">
                {/* The active chip shows the check instead of its icon (one mark, not two). */}
                {l.icon ? <Icon name={l.icon} size={18} className="shrink-0 group-aria-[current=true]:hidden" /> : null}
                <Icon name="check" size={16} className="chip-check shrink-0" />
                <span>{l.label}</span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </nav>
  );
}
