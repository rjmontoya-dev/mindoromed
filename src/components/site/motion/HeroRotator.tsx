"use client";

import { useEffect, useRef } from "react";
import { isTourOpen, TOUR_STATE_EVENT } from "./gate";
import { PUNCT_PULL, splitPunct, tightPunct } from "./punct";
import { useMotionLevel } from "./useMotion";

const DELETE_MS = 30;
const TYPE_MS = 55;
const HOLD_MS = 1100;
const BUDGET_MS = 4800;

type Step = { delay: number; text: string };

/** delete `rest` → (type phrase → hold → delete phrase) for each phrase → type `rest`. */
function buildSteps(rest: string, phrases: string[]): Step[] {
  const steps: Step[] = [];
  let hold = 0;
  const del = (s: string) => {
    for (let k = s.length - 1; k >= 0; k--) {
      steps.push({ delay: DELETE_MS + hold, text: s.slice(0, k) });
      hold = 0;
    }
  };
  const type = (s: string) => {
    for (let k = 1; k <= s.length; k++) {
      steps.push({ delay: TYPE_MS + hold, text: s.slice(0, k) });
      hold = 0;
    }
  };
  del(rest);
  for (const p of phrases) {
    type(p);
    hold = HOLD_MS;
    del(p);
  }
  type(rest);
  return steps;
}

/**
 * Types through `via` once and settles on `rest` for good. Plays only at the
 * "full" motion level with the tour closed and the tab visible; aborts to
 * `rest` if the tour opens, the tab is hidden or the level drops. Screen
 * readers only ever get `rest` (the visual rotator is aria-hidden). Invisible
 * sizers for every phrase reserve the wrapped height, so nothing shifts.
 */
export function HeroRotator({ rest, via, startDelayMs = 1200, className = "" }: { rest: string; via: string[]; startDelayMs?: number; className?: string }) {
  const rootRef = useRef<HTMLSpanElement>(null);
  const liveRef = useRef<HTMLSpanElement>(null);
  const markRef = useRef<HTMLSpanElement>(null);
  const doneRef = useRef(false);
  const level = useMotionLevel();
  const viaKey = via.join("\n");

  useEffect(() => {
    const root = rootRef.current;
    const live = liveRef.current;
    const mark = markRef.current;
    if (!root || !live || !mark) return;
    // Trailing "," / "." goes in its own span, pulled in by 0.07em (see ./punct).
    const paint = (text: string) => {
      const [body, punct] = splitPunct(text);
      if (live.textContent !== body) live.textContent = body;
      if (mark.textContent !== punct) mark.textContent = punct;
    };
    const showRest = () => {
      paint(rest);
      delete root.dataset.typing;
    };
    if (doneRef.current) {
      showRest();
      return;
    }
    if (level === null) return; // still hydrating
    const phrases = viaKey ? viaKey.split("\n").filter(Boolean) : [];
    if (level !== "full" || phrases.length === 0) {
      doneRef.current = true;
      showRest();
      return;
    }

    const steps = buildSteps(rest, phrases);
    if (process.env.NODE_ENV !== "production") {
      const total = steps.reduce((sum, s) => sum + s.delay, 0);
      if (total > BUDGET_MS) console.warn(`HeroRotator: ${total} ms of motion exceeds the ${BUDGET_MS} ms budget. Use fewer or shorter "via" phrases.`);
    }

    let timer = 0;
    let started = false;
    const finish = () => {
      window.clearTimeout(timer);
      timer = 0;
      doneRef.current = true;
      showRest();
      detach();
    };
    const run = (i: number) => {
      if (i >= steps.length) {
        finish();
        return;
      }
      paint(steps[i].text);
      const next = steps[i + 1];
      timer = next ? window.setTimeout(() => run(i + 1), next.delay) : 0;
      if (!next) finish();
    };
    const begin = () => {
      if (document.hidden || isTourOpen()) {
        finish();
        return;
      }
      started = true;
      root.dataset.typing = "";
      timer = window.setTimeout(() => run(0), steps[0]?.delay ?? 0);
    };
    const onVisibility = () => {
      if (document.hidden) finish();
    };
    const onTour = (e: Event) => {
      if ((e as CustomEvent<boolean>).detail) finish();
    };
    const detach = () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener(TOUR_STATE_EVENT, onTour);
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener(TOUR_STATE_EVENT, onTour);
    timer = window.setTimeout(begin, Math.max(0, startDelayMs));

    return () => {
      window.clearTimeout(timer);
      detach();
      // A cleanup before the first keystroke (React dev double-mount, prop change)
      // may start again; once typing has begun the rotator never replays.
      if (started) doneRef.current = true;
      showRest();
    };
  }, [level, rest, viaKey, startDelayMs]);

  return (
    <>
      <span className="visually-hidden">{rest}</span>
      <span ref={rootRef} aria-hidden="true" className={`rotator ${className}`}>
        <span className="rot-sizer">{tightPunct(rest)}</span>
        {via.map((p, i) => (
          <span key={i} className="rot-sizer">
            {tightPunct(p)}
          </span>
        ))}
        <span className="rot-line">
          <span ref={liveRef}>{splitPunct(rest)[0]}</span>
          <span ref={markRef} className={PUNCT_PULL}>
            {splitPunct(rest)[1]}
          </span>
          <span className="rot-caret" />
        </span>
      </span>
    </>
  );
}
