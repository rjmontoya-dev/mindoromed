"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { Icon } from "../Icon";

export type DeckProps = {
  /** Server-rendered elements (serializable props only). */
  items: ReactNode[];
  /** One name per item, used in each slide's label ("2 of 4: Name"). */
  itemLabels: string[];
  /** Carousel aria-label. */
  label: string;
  prevLabel: string;
  nextLabel: string;
  /** Word for the live announcement, e.g. "Story" / "Kuwento". */
  slideWord: string;
  fil: boolean;
  className?: string;
};

type Pos = "-1" | "0" | "1" | "far";

function position(i: number, active: number, n: number): Pos {
  let d = (i - active + n) % n;
  if (d > n / 2) d -= n;
  return d === 0 ? "0" : d === 1 ? "1" : d === -1 ? "-1" : "far";
}

const pad = (v: number) => String(v).padStart(2, "0");

/**
 * Manual 3D card deck (no autoplay). Without `.js` the cards are a plain 1/2-column
 * grid; with `.js` they are stacked from first paint. Controls sit under the deck,
 * left-aligned. Arrow keys / Home / End while focus is inside, swipe, or click a side card.
 * Inactive cards get `inert` + aria-hidden after mount (DOM writes, never on the server);
 * before that (`data-ready` missing) the CSS hides them. Without JS the controls are hidden.
 */
export function Deck({ items, itemLabels, label, prevLabel, nextLabel, slideWord, fil, className = "" }: DeckProps) {
  const n = items.length;
  const [active, setActive] = useState(0);
  const [announce, setAnnounce] = useState("");
  const rootRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const swipe = useRef<{ x: number; y: number; id: number } | null>(null);
  const swiped = useRef(false);
  const of = fil ? "sa" : "of";

  // Ready flag: until it is set the kit CSS keeps the side cards hidden (so they cannot be
  // focused or read before `inert` lands) and the controls invisible (they need React).
  // Visibility only, so nothing shifts when it flips.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    root.dataset.ready = "";
    return () => {
      delete root.dataset.ready;
    };
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    stage.querySelectorAll<HTMLElement>(":scope > .deck-card").forEach((card) => {
      const current = card.dataset.pos === "0";
      card.inert = !current;
      if (current) card.removeAttribute("aria-hidden");
      else card.setAttribute("aria-hidden", "true");
    });
  }, [active, n]);

  const goTo = (i: number) => {
    if (n < 2) return;
    const next = ((i % n) + n) % n;
    setActive(next);
    setAnnounce(`${slideWord} ${next + 1} ${of} ${n}`);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "ArrowLeft") goTo(active - 1);
    else if (e.key === "ArrowRight") goTo(active + 1);
    else if (e.key === "Home") goTo(0);
    else if (e.key === "End") goTo(n - 1);
    else return;
    e.preventDefault();
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    swiped.current = false;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    swipe.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s || s.id !== e.pointerId) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > 1.3 * Math.abs(dy)) {
      swiped.current = true;
      goTo(active + (dx < 0 ? 1 : -1));
    }
  };
  // Inert side cards are skipped by hit-testing, so clicks on them land on the stage:
  // compare the click with the active card's box.
  const onClick = (e: MouseEvent<HTMLDivElement>) => {
    if (swiped.current) {
      swiped.current = false;
      return;
    }
    const stage = stageRef.current;
    const current = stage?.querySelector<HTMLElement>(':scope > .deck-card[data-pos="0"]');
    if (!stage || !current || current.contains(e.target as Node)) return;
    const r = current.getBoundingClientRect();
    if (e.clientX < r.left) goTo(active - 1);
    else if (e.clientX > r.right) goTo(active + 1);
  };

  return (
    <section ref={rootRef} aria-roledescription="carousel" aria-label={label} className={`deck-root ${className}`} onKeyDown={onKeyDown}>
      <div className="deck">
        <div ref={stageRef} className="deck-stage" onPointerDown={onPointerDown} onPointerUp={onPointerUp} onPointerCancel={() => {
            swipe.current = null;
          }} onClick={onClick}>
          {items.map((item, i) => (
            <div key={i} className="deck-card" role="group" aria-roledescription="slide" aria-label={`${i + 1} ${of} ${n}: ${itemLabels[i] ?? ""}`} data-pos={position(i, active, n)}>
              {item}
            </div>
          ))}
        </div>
      </div>
      {n > 1 ? (
        <div className="deck-controls mt-6 flex items-center gap-3">
          <button type="button" className="btn btn-ghost !h-12 !min-h-12 !w-12 !p-0" aria-label={prevLabel} onClick={() => goTo(active - 1)}>
            <Icon name="arrow" size={20} className="rotate-180" />
          </button>
          <button type="button" className="btn btn-ghost !h-12 !min-h-12 !w-12 !p-0" aria-label={nextLabel} onClick={() => goTo(active + 1)}>
            <Icon name="arrow" size={20} />
          </button>
          <span aria-hidden="true" className="ml-2 text-base font-bold tabular-nums text-muted">
            {pad(active + 1)} / {pad(n)}
          </span>
          <p className="visually-hidden" aria-live="polite" aria-atomic="true">
            {announce}
          </p>
        </div>
      ) : null}
    </section>
  );
}
