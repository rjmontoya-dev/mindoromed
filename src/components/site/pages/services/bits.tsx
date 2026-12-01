import type { ReactNode } from "react";
import { Icon } from "@/components/site/Icon";
import { CopyNumber } from "@/components/site/motion/CopyNumber";
import type { Phone } from "@/lib/types";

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

/**
 * Phone card for the navy closing slab: label, the number as a 44px tel link, and Copy.
 * Text on glass-dark is white / #bfe3ee only (both checked on the navy band).
 */
export function SlabPhone({ phone, label, hint, fil }: { phone: Pick<Phone, "display" | "tel">; label: string; hint?: string; fil: boolean }) {
  return (
    <div className="glass-dark rounded-panel p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/10 text-aqua ring-1 ring-white/15">
          <Icon name="phone" size={22} />
        </span>
        <p className="text-[0.8125rem] font-bold uppercase tracking-[0.1em] text-[#bfe3ee]">{label}</p>
      </div>
      <a
        href={`tel:${phone.tel}`}
        className="mt-4 inline-flex min-h-11 items-center text-[clamp(1.625rem,0.975rem_+_1.8vw,2.25rem)] font-extrabold tabular-nums tracking-[-0.02em] text-white hover:text-aqua"
      >
        {phone.display}
      </a>
      {hint ? <p className="mt-1 text-base text-[#bfe3ee]">{hint}</p> : null}
      <div className="mt-4">
        <CopyNumber value={phone.display} fil={fil} tone="dark" />
      </div>
    </div>
  );
}
