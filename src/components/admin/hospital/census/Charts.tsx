"use client";

// Census charts: admissions vs discharges per day, and money collected per day.
// Colours validated with the dataviz palette checker (light surface): blue #2f6fc0, amber #c97a00.

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { peso } from "@/lib/hospital/billing";

const BLUE = "#2f6fc0";
const AMBER = "#c97a00";

type Day = { date: string; admissions: number; discharges: number; collected: number };

/** Bar anchored to the baseline with rounded top corners (radius shrinks for short bars). */
function bar(x: number, w: number, h: number, base: number) {
  const r = Math.max(0, Math.min(4, h / 2, w / 2));
  return `M${x},${base} v${-(h - r)} q0,${-r} ${r},${-r} h${w - 2 * r} q${r},0 ${r},${r} v${h - r} z`;
}

const dayLabel = (d: string) => new Date(`${d}T12:00:00+08:00`).toLocaleDateString("en-PH", { weekday: "short", day: "numeric", timeZone: "Asia/Manila" });

function Tooltip({ x, lines }: { x: number; lines: string[] }) {
  return (
    <div className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-lg border border-line bg-white px-3 py-2 text-xs shadow-lift" style={{ left: `${x}%` }}>
      {lines.map((l, i) => <p key={i} className={i === 0 ? "font-semibold text-ink" : "text-muted"}>{l}</p>)}
    </div>
  );
}

/** Grouped bars: admissions (blue) and discharges (amber) per day. */
export function FlowChart({ days }: { days: Day[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...days.flatMap((d) => [d.admissions, d.discharges]));
  const H = 160;
  const W = 100 / days.length;
  return (
    <figure>
      <div className="mb-3 flex items-center gap-4 text-xs text-muted" aria-hidden="true">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: BLUE }} /> Admissions</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: AMBER }} /> Discharges</span>
      </div>
      <div className="relative" onMouseLeave={() => setHover(null)}>
        {hover !== null && <Tooltip x={hover * W + W / 2} lines={[dayLabel(days[hover].date), `${days[hover].admissions} admitted`, `${days[hover].discharges} discharged`]} />}
        <svg viewBox={`0 0 700 ${H + 24}`} className="h-auto w-full" role="img" aria-label="Admissions and discharges over the last 7 days">
          {[0.5, 1].map((g) => (
            <line key={g} x1="0" x2="700" y1={H - g * H} y2={H - g * H} stroke="#e8edf3" strokeWidth="1" />
          ))}
          <line x1="0" x2="700" y1={H} y2={H} stroke="#c9d3df" strokeWidth="1" />
          {days.map((d, i) => {
            const slot = 700 / days.length;
            const bw = Math.min(26, slot / 4);
            const cx = i * slot + slot / 2;
            const ha = (d.admissions / max) * (H - 22);
            const hd = (d.discharges / max) * (H - 22);
            return (
              <g key={d.date} onMouseEnter={() => setHover(i)}>
                <rect x={i * slot} y="0" width={slot} height={H} fill={hover === i ? "#f2f6fb" : "transparent"} />
                {ha > 0 && <path d={bar(cx - bw - 1, bw, ha, H)} fill={BLUE} />}
                {hd > 0 && <path d={bar(cx + 1, bw, hd, H)} fill={AMBER} />}
                {ha > 0 && <text x={cx - bw / 2 - 1} y={H - ha - 5} textAnchor="middle" fontSize="11" fill="#5a6788">{d.admissions}</text>}
                {hd > 0 && <text x={cx + bw / 2 + 1} y={H - hd - 5} textAnchor="middle" fontSize="11" fill="#5a6788">{d.discharges}</text>}
                <text x={cx} y={H + 17} textAnchor="middle" fontSize="11" fill="#5a6788">{dayLabel(d.date)}</text>
              </g>
            );
          })}
        </svg>
      </div>
    </figure>
  );
}

/** Single series: pesos collected per day. */
export function CollectionsChart({ days }: { days: Day[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...days.map((d) => d.collected));
  const H = 140;
  const W = 100 / days.length;
  return (
    <div className="relative" onMouseLeave={() => setHover(null)}>
      {hover !== null && <Tooltip x={hover * W + W / 2} lines={[dayLabel(days[hover].date), peso(days[hover].collected)]} />}
      <svg viewBox={`0 0 700 ${H + 24}`} className="h-auto w-full" role="img" aria-label="Payments collected per day, last 7 days">
        <line x1="0" x2="700" y1={H} y2={H} stroke="#c9d3df" strokeWidth="1" />
        {days.map((d, i) => {
          const slot = 700 / days.length;
          const bw = Math.min(40, slot / 2.4);
          const x = i * slot + (slot - bw) / 2;
          const h = (d.collected / max) * (H - 22);
          const isMax = d.collected === max && d.collected > 0;
          return (
            <g key={d.date} onMouseEnter={() => setHover(i)}>
              <rect x={i * slot} y="0" width={slot} height={H} fill={hover === i ? "#f2f6fb" : "transparent"} />
              {h > 0 && <path d={bar(x, bw, h, H)} fill={BLUE} />}
              {(isMax || i === days.length - 1) && h > 0 && (
                <text x={x + bw / 2} y={H - h - 5} textAnchor="middle" fontSize="11" fill="#5a6788">{peso(d.collected).replace(/\.\d\d$/, "")}</text>
              )}
              <text x={i * slot + slot / 2} y={H + 17} textAnchor="middle" fontSize="11" fill="#5a6788">{dayLabel(d.date)}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function DaysTable({ days }: { days: Day[] }) {
  return (
    <details className="mt-4 text-sm">
      <summary className="cursor-pointer font-semibold text-blue">Show as a table</summary>
      <table className="mt-2 w-full text-left">
        <thead className="text-xs uppercase tracking-wider text-muted">
          <tr><th className="py-1.5">Day</th><th className="py-1.5 text-right">Admitted</th><th className="py-1.5 text-right">Discharged</th><th className="py-1.5 text-right">Collected</th></tr>
        </thead>
        <tbody className="divide-y divide-line">
          {days.map((d) => (
            <tr key={d.date}><td className="py-1.5">{dayLabel(d.date)}</td><td className="py-1.5 text-right tabular-nums">{d.admissions}</td><td className="py-1.5 text-right tabular-nums">{d.discharges}</td><td className="py-1.5 text-right tabular-nums">{peso(d.collected)}</td></tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

/** Re-renders the server page every minute so the census stays current. */
export function AutoRefresh({ seconds = 60 }: { seconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = window.setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, seconds * 1000);
    return () => window.clearInterval(t);
  }, [router, seconds]);
  return null;
}
