// Scroll-spy shared by JumpNav and the conditions A–Z rail. Plain module (no "use client"):
// call it from a client effect. Driven only by the visitor's own scrolling: one passive
// scroll/resize listener, at most one measurement per animation frame, nothing animates.

/** Bottom edge of the sticky site header (73px: 72px row + 1px border), measured live. */
export function headerBottom(): number {
  const header = document.querySelector<HTMLElement>("header.sticky");
  const b = header?.getBoundingClientRect().bottom;
  return b && b > 0 ? b : 73;
}

/**
 * Marks the last target whose top has reached the `line()` (header + sticky bar + a little air),
 * so the active item always matches what fills the top of the viewport, never the next section.
 * `onChange(index, past)`: index is null before the first target; `past` is true once the end
 * of the last target has scrolled above the line (index is then null too).
 */
export function watchScrollSpy(targets: HTMLElement[], line: () => number, onChange: (index: number | null, past: boolean) => void): () => void {
  let frame = 0;
  let prev = "";
  const run = () => {
    frame = 0;
    const y = line();
    let idx: number | null = null;
    for (let i = 0; i < targets.length; i++) {
      if (targets[i].getBoundingClientRect().top <= y + 1) idx = i;
      else break;
    }
    const lastEl = targets[targets.length - 1];
    const past = idx === targets.length - 1 && lastEl.getBoundingClientRect().bottom <= y;
    const key = `${idx}|${past}`;
    if (key === prev) return;
    prev = key;
    onChange(past ? null : idx, past);
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(run);
  };
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule, { passive: true });
  run();
  return () => {
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", schedule);
    if (frame) cancelAnimationFrame(frame);
  };
}
