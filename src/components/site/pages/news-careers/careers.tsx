import type { CSSProperties } from "react";
import { IconTile } from "@/components/site/Icon";

/** Host name shown on "Source:" links, e.g. "jobstreet.com.ph". */
export function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** Check-mark tiles for duties, qualifications and benefits (2 columns from sm). */
export function CheckGrid({ items, label, icon = "check", cols = 2 }: { items: string[]; label: string; icon?: string; cols?: 1 | 2 }) {
  return (
    <ul aria-label={label} className={`grid gap-3 ${cols === 2 ? "sm:grid-cols-2" : ""}`}>
      {items.map((x, i) => (
        <li
          key={x}
          className="reveal pop flex min-w-0 items-start gap-3 rounded-2xl border border-line bg-surface p-4 shadow-soft"
          style={{ "--reveal-delay": `${Math.min(i * 50, 250)}ms` } as CSSProperties}
        >
          <IconTile name={icon} size="sm" tone="ok" />
          <span className="min-w-0 pt-1.5 text-[1.0625rem] leading-snug text-ink [overflow-wrap:anywhere]">{x}</span>
        </li>
      ))}
    </ul>
  );
}
