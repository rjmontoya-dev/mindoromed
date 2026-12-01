import type { CSSProperties } from "react";
import Link from "next/link";
import { Icon, IconTile } from "@/components/site/Icon";
import { CONDITION_CATEGORY_FIL, getCondition, type Condition } from "@/lib/conditions";
import { CATEGORY_ICON } from "@/components/site/pages/conditions/shared";

/** Common questions at a provincial hospital; any slug missing from the library is skipped. */
const POPULAR = ["hypertension", "dengue", "pneumonia", "type-2-diabetes", "urinary-tract-infection", "fever-in-children"];

/**
 * 02 · Health conditions: one gradient-bordered panel. Left: the library size (count of the
 * bilingual condition guides, which is site content, not a hospital claim), a short lead and the
 * main button. Right: six popular guides as 44px+ link tiles straight to their pages.
 */
export function ConditionsPromo({ fil, total }: { fil: boolean; total: number }) {
  const picks = POPULAR.map((slug) => getCondition(slug)).filter((c): c is Condition => Boolean(c));
  return (
    <div className="ring-grad relative isolate overflow-hidden rounded-panel shadow-float">
      {/* No outline watermark here: every part of this panel carries copy or buttons. */}
      <span aria-hidden="true" className="dot-grid absolute -right-10 -top-10 -z-10 h-64 w-64" />
      <div className="grid gap-8 p-6 sm:p-8 md:p-10 lg:grid-cols-12 lg:gap-12 lg:p-12">
        <div className="min-w-0 lg:col-span-5">
          <div className="flex items-center gap-4">
            <IconTile name="book" size="xl" tone="solid" />
            <p className="leading-none">
              <span className="stat-value block text-ink">{total}</span>
              <span className="mt-2 block text-base font-bold text-muted">{fil ? "gabay sa mga kondisyon" : "condition guides"}</span>
            </p>
          </div>
          <p className="mt-6 max-w-[46ch] text-[1.0625rem] leading-relaxed text-muted">
            {fil
              ? "Mga sintomas, kailan dapat pumunta agad sa ER, mga test at gamutan, at kung aling departamento ang tumitingin dito. Sa simpleng salita, sa Ingles at Filipino."
              : "Symptoms, when to go to the ER right away, common tests and treatment, and which department sees it. In plain words, in English and Filipino."}
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/conditions" className="btn btn-primary group">
              {fil ? "Tingnan ang lahat ng kondisyon" : "Browse all conditions"} <Icon name="arrow" size={18} className="arrow-nudge" />
            </Link>
          </div>
        </div>

        <div className="min-w-0 lg:col-span-7">
          <h3 className="text-[0.8125rem] font-bold uppercase tracking-[0.1em] text-blue">{fil ? "Madalas tingnan" : "Often looked up"}</h3>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {picks.map((c, i) => (
              <li key={c.slug} className="reveal pop min-w-0" style={{ "--reveal-delay": `${Math.min(i * 60, 300)}ms` } as CSSProperties}>
                <Link
                  href={`/conditions/${c.slug}`}
                  className="ds-card lift group flex min-h-[4.5rem] items-center gap-3 rounded-2xl border border-line bg-surface p-3 pr-4 shadow-soft"
                >
                  <IconTile name={CATEGORY_ICON[c.category] ?? "info"} size="sm" />
                  <span className="min-w-0 flex-1 leading-snug">
                    <span className="block font-extrabold text-ink [overflow-wrap:anywhere] group-hover:text-blue">{fil ? c.name.fil : c.name.en}</span>
                    <span className="block text-[0.9375rem] text-muted">{fil ? CONDITION_CATEGORY_FIL[c.category] : c.category}</span>
                  </span>
                  <Icon name="arrow" size={18} className="arrow-nudge shrink-0 text-blue" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
