import type { CSSProperties, ReactNode } from "react";
import { Callout } from "@/components/site/Blocks";
import { Icon, IconTile } from "@/components/site/Icon";
import { CopyNumber } from "@/components/site/motion/CopyNumber";

/* Side pieces for the `form` hero (appointment and feedback pages). Server components. */

/**
 * "Emergency? Don't use this form" notice with a Call ER button showing the number.
 * Never animated: render it outside PageHero's faded left-column extras (e.g. above the form card).
 */
export function ErNotice({ fil, tel, display, title }: { fil: boolean; tel: string; display: string; title: string }) {
  return (
    <Callout
      tone="er"
      size="sm"
      title={title}
      action={
        <a href={`tel:${tel}`} className="btn btn-er !min-h-11 w-full sm:w-auto">
          <Icon name="phone" size={18} />
          <span>{fil ? "Tumawag sa ER" : "Call ER"}</span>
          <span className="tabular-nums">{display}</span>
        </a>
      }
    >
      {fil ? "Tumawag o pumunta agad sa ER. Bukas 24 oras." : "Call or come straight to the ER. Open 24 hours."}
    </Callout>
  );
}

export type SideStep = { icon: string; title: string; text?: ReactNode };

/**
 * Compact numbered steps on a glass card: number disc on a static gradient rail, title and one line.
 * Heading is a real h2 (the page h1 comes first, the form card's h2 follows), so levels never skip.
 */
export function SideSteps({ id, title, items, className = "" }: { id: string; title: string; items: SideStep[]; className?: string }) {
  return (
    <div className={`glass rounded-feature p-5 sm:p-6 ${className}`}>
      <h2 id={id} className="text-[0.8125rem] font-bold uppercase tracking-[0.1em] text-muted">
        {title}
      </h2>
      <ol aria-labelledby={id} className="relative mt-4 grid gap-4">
        {/* Static rail between the discs (decorative, never animated). */}
        <span aria-hidden="true" className="absolute bottom-5 left-[1.1875rem] top-5 w-0.5 rounded-full bg-linear-to-b from-sky via-aqua to-line" />
        {items.map((s, i) => (
          <li key={s.title} className="intro-card relative flex items-start gap-3.5" style={{ "--d": `${260 + i * 70}ms` } as CSSProperties}>
            <span
              aria-hidden="true"
              className="relative z-[1] grid h-10 w-10 shrink-0 place-items-center rounded-full bg-surface text-[0.9375rem] font-extrabold tabular-nums text-blue shadow-soft ring-2 ring-sky/40"
            >
              <Icon name={s.icon} size={18} />
            </span>
            <div className="min-w-0 pt-1">
              <p className="font-bold leading-snug text-ink">
                <span className="mr-1.5 text-[0.8125rem] font-extrabold tabular-nums text-blue">{String(i + 1).padStart(2, "0")}</span>
                {s.title}
              </p>
              {s.text ? <p className="mt-0.5 text-[0.9375rem] leading-snug text-muted">{s.text}</p> : null}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

/**
 * "Prefer to call?" card: icon tile, label, the number as a tel link (44px) and a Copy button.
 * `className` lets the page show it beside the hero text on desktop and under the form on phones.
 */
export function CallCard({
  fil,
  label,
  tel,
  display,
  note,
  className = "",
}: {
  fil: boolean;
  label: string;
  tel: string;
  display: string;
  note?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`glass rounded-feature p-4 sm:p-5 ${className}`}>
      <div className="flex items-center gap-3.5">
        <IconTile name="phone" />
        <div className="min-w-0 flex-1">
          <p className="text-[0.8125rem] font-bold uppercase tracking-[0.08em] text-muted">{label}</p>
          <p className="text-xl font-extrabold tabular-nums text-ink">{display}</p>
        </div>
      </div>
      {note ? <p className="mt-2 text-[0.9375rem] leading-snug text-muted">{note}</p> : null}
      <div className="mt-3 flex flex-wrap gap-2.5">
        <a href={`tel:${tel}`} className="btn btn-primary !min-h-11 flex-1 sm:flex-none">
          <Icon name="phone" size={18} /> {fil ? "Tumawag" : "Call"}
          <span className="sr-only"> {display}</span>
        </a>
        <CopyNumber value={display} fil={fil} className="!min-h-11 flex-1 sm:flex-none" />
      </div>
    </div>
  );
}
