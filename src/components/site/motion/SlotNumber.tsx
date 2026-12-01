import type { CSSProperties } from "react";

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

/**
 * Slot-machine number (server component). Each digit is a column of 0–9 that
 * rolls to its digit when the nearest `.reveal` ancestor gets `.is-in`.
 * Screen readers get the plain number; the reel is aria-hidden. The reel is
 * exactly 1em tall (no layout shift); font size comes from the parent.
 * Static / reduced motion / no JS: the digits simply sit at their value.
 */
export function SlotNumber({ value, suffix = "", delayMs = 0, className = "" }: { value: number; suffix?: string; delayMs?: number; className?: string }) {
  const digits = String(Math.abs(Math.round(value))).split("");
  return (
    <span className={`reel-num ${className}`}>
      <span className="visually-hidden">
        {value}
        {suffix}
      </span>
      <span aria-hidden="true" className="reel">
        {digits.map((d, j) => (
          <span key={j} className="reel-col" style={{ "--d": Number(d), "--j": j, "--reel-delay": `${delayMs}ms` } as CSSProperties}>
            {DIGITS.map((n) => (
              <span key={n}>{n}</span>
            ))}
          </span>
        ))}
      </span>
      {suffix ? (
        <span aria-hidden="true" className="reel-suffix">
          {suffix}
        </span>
      ) : null}
    </span>
  );
}
