import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { Icon, IconTile } from "@/components/site/Icon";
import { CONDITION_CATEGORIES, type ConditionSummary } from "@/lib/conditionCategories";
import { CATEGORY_ICON, conditionIcon, firstSentence, otherNames, type ConditionDept } from "./shared";

/**
 * Compact condition card (index letter groups, "More in …" rows, home teaser if wanted).
 * No hooks, no "use client": it renders on the server pages and inside the client browser.
 * Takes the slim ConditionSummary (a full Condition fits too), so the client browser never
 * ships the long-form guide text.
 * Each card leads with the condition's 3D icon (falls back to the category line icon).
 * The title link stretches over the whole card (one tab stop); hover/focus lift the card,
 * fill the category tile and nudge the arrow. Department names are text, never colour alone.
 * The footer is always one line: the first department, a "+N" count, and the arrow pinned right.
 */
export function ConditionCard({
  c,
  fil,
  depts,
  headingLevel = 3,
  revealIndex,
  className = "",
}: {
  c: ConditionSummary;
  fil: boolean;
  depts: ConditionDept[];
  headingLevel?: 2 | 3 | 4;
  revealIndex?: number;
  className?: string;
}) {
  const H = `h${headingLevel}` as "h2" | "h3" | "h4";
  const name = fil ? c.name.fil : c.name.en;
  const aka = otherNames(c, fil, 2);
  const cat = CONDITION_CATEGORIES.find((x) => x.id === c.category);
  const myDepts = c.departmentIds.map((id) => depts.find((d) => d.id === id)).filter((d): d is ConditionDept => Boolean(d));
  const first = myDepts[0];
  const more = myDepts.length - (first ? 1 : 0);
  const icon3d = conditionIcon(c.slug);
  const reveal = revealIndex === undefined ? "" : "reveal pop";
  const style = revealIndex === undefined ? undefined : ({ "--reveal-delay": `${Math.min(revealIndex * 60, 300)}ms` } as CSSProperties);

  return (
    <article
      className={`ds-card lift group relative flex h-full w-full min-w-0 flex-col rounded-feature border border-line bg-surface p-5 shadow-soft md:p-6 ${reveal} ${className}`}
      style={style}
    >
      <div className="flex items-center gap-3">
        {icon3d ? (
          <span aria-hidden="true" className="grid h-[4.5rem] w-[4.5rem] shrink-0 place-items-center rounded-[1.25rem] bg-gradient-to-br from-cloud to-mist ring-1 ring-inset ring-line transition-transform duration-300 motion-safe:group-hover:-rotate-6 motion-safe:group-hover:scale-105">
            <Image src={icon3d} alt="" width={192} height={192} sizes="3.5rem" className="h-14 w-14 drop-shadow-[0_6px_8px_rgba(5,63,92,0.18)]" />
          </span>
        ) : (
          <IconTile name={CATEGORY_ICON[c.category]} size="sm" />
        )}
        <span className="min-w-0 text-[0.8125rem] font-bold uppercase leading-tight tracking-[0.08em] text-muted">{cat ? (fil ? cat.fil : cat.en) : c.category}</span>
      </div>

      <H className="title-sm mt-4 text-ink [overflow-wrap:anywhere] group-hover:text-blue">
        <Link href={`/conditions/${c.slug}`} className="stretched-link focus-visible:outline-offset-4">
          {name}
        </Link>
      </H>
      {aka.length ? (
        <p className="mt-1.5 text-[0.9375rem] leading-snug text-muted">
          <span className="font-semibold text-ink">{fil ? "Kilala rin bilang" : "Also called"}:</span> {aka.join(", ")}
        </p>
      ) : null}
      <p className="mt-3 flex-1 text-base leading-relaxed text-muted">{firstSentence(fil ? c.summary.fil : c.summary.en)}</p>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
        {first ? (
          <p className="flex min-w-0 flex-nowrap items-center gap-1.5 text-[0.9375rem] font-semibold text-muted">
            <span className="sr-only">{fil ? "Saan magpapatingin:" : "Where to get care:"} </span>
            <span className="inline-flex min-w-0 items-center gap-1 rounded-full bg-cloud px-2.5 py-1 ring-1 ring-inset ring-line">
              <Icon name={first.icon} size={14} className="shrink-0 text-blue" />
              <span className="truncate">{first.label}</span>
              {more > 0 ? <span className="sr-only">,</span> : null}
            </span>
            {more > 0 ? (
              <span className="inline-flex shrink-0 items-center rounded-full px-1.5 py-1 tabular-nums">
                +{more}
                <span className="sr-only"> {fil ? "pa" : "more"}</span>
              </span>
            ) : null}
          </p>
        ) : (
          <span />
        )}
        <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-mist text-blue transition-colors group-hover:bg-action group-hover:text-white">
          <Icon name="arrow" size={18} className="arrow-nudge" />
        </span>
      </div>
    </article>
  );
}
