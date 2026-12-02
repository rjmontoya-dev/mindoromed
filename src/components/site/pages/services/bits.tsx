import type { ReactNode } from "react";
import { Icon } from "@/components/site/Icon";

/** Check-marked list (icons are decorative; the list itself carries the meaning). `dark` = on a navy band. */
export function Checklist({ items, dark = false, cols = 1, label, className = "" }: { items: string[]; dark?: boolean; cols?: 1 | 2; label?: string; className?: string }) {
  return (
    <ul aria-label={label} className={`grid gap-x-6 gap-y-2.5 ${cols === 2 ? "sm:grid-cols-2" : ""} ${className}`}>
      {items.map((t) => (
        <li key={t} className={`flex items-start gap-3 text-base font-medium leading-snug ${dark ? "text-white" : "text-ink"}`}>
          <span aria-hidden="true" className={`mt-px grid h-6 w-6 shrink-0 place-items-center rounded-full ${dark ? "bg-white/10 text-aqua ring-1 ring-white/20" : "bg-mist text-blue"}`}>
            <Icon name="check" size={14} strokeWidth={2.4} />
          </span>
          <span className="min-w-0">{t}</span>
        </li>
      ))}
    </ul>
  );
}

/** Small uppercase sub-heading used inside cards and chapters (a real h3/h4, styled like an eyebrow). */
export function MiniHeading({ children, as = "h3", dark = false, id, className = "" }: { children: ReactNode; as?: "h3" | "h4"; dark?: boolean; id?: string; className?: string }) {
  const H = as;
  return (
    <H id={id} className={`text-[0.8125rem] font-bold uppercase tracking-[0.1em] [word-spacing:0.15em] ${dark ? "text-aqua" : "text-blue"} ${className}`}>
      {children}
    </H>
  );
}
