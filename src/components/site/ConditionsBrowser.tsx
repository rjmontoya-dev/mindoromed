"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { Icon, IconTile } from "./Icon";
import { DotField } from "./Decor";
import { EyebrowNum } from "./motion/SectionTitle";
import { ConditionCard } from "./pages/conditions/ConditionCard";
import { CATEGORY_ICON, LETTERS, letterOf, norm, type ConditionDept } from "./pages/conditions/shared";
import { headerBottom, watchScrollSpy } from "./motion/scrollSpy";
// Only the slim card data reaches the browser (the long-form guides stay on the server).
import { CONDITION_CATEGORIES, type ConditionCategory, type ConditionSummary } from "@/lib/conditionCategories";

export type { ConditionDept } from "./pages/conditions/shared";

type Condition = ConditionSummary;

/** Quick searches offered when nothing matches (real entries, so each one always finds a guide). */
const POPULAR = ["dengue", "hypertension", "pneumonia", "urinary-tract-infection"];

/**
 * Conditions finder: glass search panel (overlapping the directory hero), the ER strip,
 * a sticky A–Z rail and the letter groups.
 * - Search and the body-system chips filter instantly on the client.
 * - The department filter comes from the URL (?department=<slug>), so filtered views can be
 *   shared; the page renders its links (`deptNav`) and remounts this component when it changes.
 * - `erStrip` is server-rendered and sits right under the panel (never animated).
 * Nothing moves on its own: the rail highlights the letter group the visitor has scrolled to.
 */
export function ConditionsBrowser({
  items: conditions,
  fil,
  depts,
  departmentId,
  initialQuery = "",
  initialCategory,
  deptNav,
  erStrip,
}: {
  /** Slim card data built on the server (see toConditionSummary). */
  items: ConditionSummary[];
  fil: boolean;
  depts: ConditionDept[];
  departmentId?: string;
  initialQuery?: string;
  /** Category chip to start on (from ?category=, e.g. the banner tiles). */
  initialCategory?: ConditionCategory;
  deptNav?: ReactNode;
  erStrip?: ReactNode;
}) {
  const uid = useId();
  const railRef = useRef<HTMLUListElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState(initialQuery);
  const [cat, setCat] = useState<ConditionCategory | "all">(initialCategory ?? "all");

  const inDept = useMemo(() => (departmentId ? conditions.filter((c) => c.departmentIds.includes(departmentId)) : conditions), [conditions, departmentId]);

  const list = useMemo(() => {
    const needle = norm(q);
    const name = (c: Condition) => (fil ? c.name.fil : c.name.en);
    return inDept
      .filter((c) => cat === "all" || c.category === cat)
      .filter((c) => {
        if (!needle) return true;
        const hay = [c.name.en, c.name.fil, ...(c.aka?.en ?? []), ...(c.aka?.fil ?? [])].map(norm);
        return hay.some((h) => h.includes(needle));
      })
      .sort((a, b) => name(a).localeCompare(name(b), fil ? "fil" : "en"));
  }, [inDept, cat, q, fil]);

  const groups = useMemo(() => {
    const map = new Map<string, Condition[]>();
    for (const c of list) {
      const l = letterOf(fil ? c.name.fil : c.name.en);
      map.set(l, [...(map.get(l) ?? []), c]);
    }
    return [...map.entries()];
  }, [list, fil]);

  const presentKey = groups.map(([l]) => l).join("");
  const present = new Set(groups.map(([l]) => l));
  const searching = q.trim() !== "";
  const filtered = searching || cat !== "all";
  const countIn = (id: ConditionCategory) => inDept.filter((c) => c.category === id).length;
  const categories = CONDITION_CATEGORIES.filter((c) => countIn(c.id) > 0);
  const dept = depts.find((d) => d.id === departmentId);
  const popular = POPULAR.map((slug) => conditions.find((c) => c.slug === slug)).filter((c): c is Condition => Boolean(c));
  // The clear buttons disappear once nothing is filtered, so focus moves to the search field.
  const clear = () => {
    setQ("");
    setCat("all");
    inputRef.current?.focus();
  };

  // Scroll-spy for the A–Z rail: the last letter tile that has reached the line under the header
  // and the sticky rail gets aria-current="true" (written to the DOM, no state). On narrow screens
  // the rail row is scrolled sideways to keep that letter in view (the row only, never the page).
  useEffect(() => {
    const row = railRef.current;
    const nav = navRef.current;
    if (!row || !nav) return;
    const anchors = Array.from(row.querySelectorAll<HTMLAnchorElement>("a[data-letter]"));
    const targets = anchors.map((a) => document.getElementById(`letter-${(a.dataset.letter ?? "").toLowerCase()}`)).filter((el): el is HTMLElement => Boolean(el));
    if (!targets.length) return;
    const wide = window.matchMedia("(min-width: 1024px)");
    // Where a clicked letter lands (scroll padding + the tile's scroll margin), plus a little air.
    const line = () => {
      const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      const margin = parseFloat(getComputedStyle(targets[0]).scrollMarginTop) || 0;
      const floor = headerBottom() + (wide.matches ? nav.getBoundingClientRect().height : 0);
      return Math.max(floor, pad + margin) + 12;
    };
    return watchScrollSpy(targets, line, (index) => {
      const current = index === null ? undefined : targets[index];
      let active: HTMLAnchorElement | null = null;
      for (const a of anchors) {
        const on = current !== undefined && current.id === `letter-${(a.dataset.letter ?? "").toLowerCase()}`;
        if (on) {
          a.setAttribute("aria-current", "true");
          active = a;
        } else a.removeAttribute("aria-current");
      }
      if (active && row.scrollWidth > row.clientWidth + 1) {
        row.scrollTo({ left: Math.max(0, active.offsetLeft - row.clientWidth / 2 + active.offsetWidth / 2), behavior: "auto" });
      }
    });
  }, [presentKey]);

  const countText = (n: number) => (fil ? `${n} kondisyon` : `${n} ${n === 1 ? "condition" : "conditions"}`);

  return (
    <section id="conditions-list" aria-labelledby={`${uid}-title`} className="relative isolate flow-root scroll-mt-28 pb-[clamp(3.5rem,7vw,6rem)] lg:scroll-mt-32">
      <DotField />
      {/* Search panel: glass card overlapping the bottom of the hero. */}
      <div className="container-page relative z-10 -mt-16 md:-mt-20">
        <form
          role="search"
          aria-label={fil ? "Hanapin at salain ang mga kondisyon" : "Search and filter conditions"}
          onSubmit={(e) => e.preventDefault()}
          className="glass rounded-panel !shadow-float p-4 sm:p-6 md:p-7"
        >
          <div className="float-field" data-icon="">
            <Icon name="search" size={22} className="float-icon" />
            <input
              ref={inputRef}
              id={`${uid}-q`}
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder=" "
              className="field !text-lg"
              autoComplete="off"
              enterKeyHint="search"
              aria-describedby={`${uid}-hint`}
            />
            <label htmlFor={`${uid}-q`}>{fil ? "Maghanap ng sakit o kondisyon" : "Search conditions"}</label>
          </div>
          <p id={`${uid}-hint`} className="mt-2 text-[0.9375rem] leading-snug text-muted">
            {fil
              ? "Hal. high blood, pulmonya, dengue. Puwedeng Ingles, Filipino o karaniwang tawag."
              : "For example high blood, pneumonia, dengue. English, Filipino or everyday names all work."}
          </p>

          <div className="mt-5 grid gap-4 border-t border-line pt-5">
            <div role="group" aria-labelledby={`${uid}-cat`} className="grid min-w-0 gap-2 lg:grid-cols-[10.5rem_minmax(0,1fr)] lg:items-start">
              <p id={`${uid}-cat`} className="eyebrow-num lg:pt-3">
                {fil ? "Bahagi ng katawan" : "Body system"}
              </p>
              <ul className="scroll-row scroll-row-inset min-w-0">
                {[{ id: "all" as const, en: "All", fil: "Lahat" }, ...categories].map((c) => {
                  const on = cat === c.id;
                  return (
                    <li key={c.id}>
                      <button
                        type="button"
                        onClick={() => setCat(c.id)}
                        aria-pressed={on}
                        className={`chip shadow-soft ${on ? "!border-action !bg-action !text-white" : "hover:!border-blue hover:!text-blue"}`}
                      >
                        {on ? (
                          <Icon name="check" size={16} className="-ml-1 shrink-0" />
                        ) : c.id !== "all" ? (
                          <Icon name={CATEGORY_ICON[c.id]} size={17} className="shrink-0 text-blue" />
                        ) : null}
                        <span>{fil ? c.fil : c.en}</span>
                        {c.id !== "all" ? (
                          <span className={`rounded-full px-2 py-0.5 text-sm font-bold tabular-nums ${on ? "bg-white text-[#176685]" : "bg-mist text-blue"}`}>{countIn(c.id)}</span>
                        ) : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
            {deptNav}
          </div>
        </form>
      </div>

      {erStrip ? <div className="container-page mt-6">{erStrip}</div> : null}

      {/* Results head: what is listed, how many, and how to reset. */}
      <div className="container-page mt-[clamp(2.5rem,5vw,4rem)]">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
          <div className="min-w-0">
            <EyebrowNum index="01">{fil ? "A hanggang Z" : "A to Z"}</EyebrowNum>
            <h2 id={`${uid}-title`} className="mt-2 text-[clamp(1.75rem,1.3rem_+_1.6vw,2.5rem)] font-extrabold leading-[1.08] tracking-[-0.03em] text-ink text-balance [overflow-wrap:anywhere]">
              {dept ? `${fil ? "Mga kondisyon" : "Conditions"}: ${dept.label}` : fil ? "Lahat ng kondisyon" : "All conditions"}
            </h2>
            <p className="mt-2 text-base font-semibold text-muted" role="status" aria-live="polite" aria-atomic="true">
              {countText(list.length)}
              {filtered ? <span className="sr-only"> {fil ? "ang tugma sa paghahanap" : list.length === 1 ? "matches your search" : "match your search"}</span> : null}
            </p>
          </div>
          {filtered || dept ? (
            <div className="flex flex-wrap gap-2">
              {filtered ? (
                <button type="button" onClick={clear} className="chip shadow-soft hover:!border-blue hover:!text-blue">
                  <Icon name="x" size={16} /> {fil ? "I-clear ang paghahanap" : "Clear search"}
                </button>
              ) : null}
              {dept ? (
                <Link href="/conditions#conditions-list" className="chip shadow-soft hover:!border-blue hover:!text-blue">
                  <Icon name="x" size={16} /> {fil ? `Alisin ang filter: ${dept.label}` : `Remove filter: ${dept.label}`}
                </Link>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      {/* A–Z rail: sticky glass bar from 1024px. Letters with no entries are plain text, not links. */}
      <nav ref={navRef} aria-label={fil ? "Tumalon sa titik" : "Jump to letter"} className="jump-nav-sticky relative z-40 mt-6 lg:sticky lg:top-[73px]">
        <div className="container-page">
          <div className="glass rounded-[1.375rem] p-1 lg:mx-auto lg:w-fit lg:max-w-full lg:!bg-surface/90">
            <ul ref={railRef} className="relative flex gap-0.5 overflow-x-auto overscroll-x-contain [scrollbar-width:thin]">
              {LETTERS.map((l) =>
                present.has(l) ? (
                  <li key={l} className="shrink-0">
                    <a
                      href={`#letter-${l.toLowerCase()}`}
                      data-letter={l}
                      className="grid h-11 w-11 place-items-center rounded-full text-base font-extrabold text-ink transition-colors hover:bg-mist hover:text-blue aria-[current=true]:bg-action aria-[current=true]:text-white"
                    >
                      {l}
                    </a>
                  </li>
                ) : (
                  <li key={l} className="shrink-0">
                    <span className="grid h-11 w-6 place-items-center text-[0.9375rem] font-medium text-subtle">
                      <span aria-hidden="true">{l}</span>
                      <span className="sr-only">{fil ? `${l}, walang kondisyon` : `${l}, no conditions`}</span>
                    </span>
                  </li>
                ),
              )}
            </ul>
          </div>
        </div>
      </nav>

      {groups.length ? (
        // One continuous card grid: each letter is a tile in the flow (not a row of its own), so
        // letters with one or three guides never leave half-empty rows. The letter <section>s and
        // their lists use display:contents, so their tiles and cards sit in the same grid while the
        // headings and lists keep their meaning (role="list" restores list semantics in Safari).
        <div className="container-page mt-8 md:mt-10">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
            {groups.map(([letter, items], gi) => (
              <section key={letter} aria-labelledby={`cond-letter-${letter}`} className="contents">
                <div
                  id={`letter-${letter.toLowerCase()}`}
                  className={`relative isolate flex min-w-0 scroll-mt-28 items-center gap-4 overflow-hidden ${gi > 0 ? "max-sm:mt-4" : ""} sm:flex-col sm:items-start sm:justify-between sm:rounded-feature sm:border sm:border-line sm:bg-mist sm:p-6 lg:scroll-mt-40`}
                >
                  <span aria-hidden="true" className="outline-word absolute -bottom-6 -right-2 -z-10 hidden !text-[10rem] sm:block">
                    {letter}
                  </span>
                  <h3 id={`cond-letter-${letter}`} tabIndex={-1}>
                    <span aria-hidden="true" className="accent-grad block text-[clamp(3rem,2.4rem_+_2.4vw,4.5rem)] font-extrabold leading-[0.9] tracking-[-0.04em]">
                      {letter}
                    </span>
                    <span className="sr-only">{fil ? `Titik ${letter}` : `Letter ${letter}`}</span>
                  </h3>
                  <p className="text-[0.9375rem] font-semibold text-muted">{countText(items.length)}</p>
                  <span aria-hidden="true" className="h-px flex-1 bg-line sm:hidden" />
                </div>
                <ul role="list" className="contents">
                  {items.map((c, i) => (
                    <li key={c.slug} className="flex min-w-0">
                      <ConditionCard c={c} fil={fil} depts={depts} headingLevel={4} revealIndex={i} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      ) : (
        <div className="container-page mt-8">
          <div className="glass mx-auto flex max-w-2xl flex-col items-center rounded-panel px-6 py-10 text-center md:px-10 md:py-12">
            <div className="relative">
              <span aria-hidden="true" className="dot-grid absolute -inset-10 -z-[1]" />
              <IconTile name="search" size="xl" />
            </div>
            <h3 className="title-card mt-6 text-ink">{fil ? "Walang tugma" : "No matches"}</h3>
            <p className="mt-3 max-w-[52ch] text-base leading-relaxed text-muted">
              {fil
                ? "Subukan ang ibang salita o ibang kategorya. Kung hindi sigurado, magtanong sa aming doktor."
                : "Try another word or category. If you are not sure, ask one of our doctors."}
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              {filtered ? (
                <button
                  type="button"
                  onClick={clear}
                  className="btn btn-primary"
                >
                  <Icon name="x" size={18} /> {fil ? "I-clear ang paghahanap" : "Clear search"}
                </button>
              ) : null}
              <Link href="/appointment" className="btn btn-ghost group">
                {fil ? "Magpa-appointment" : "Request an appointment"} <Icon name="arrow" size={16} className="arrow-nudge" />
              </Link>
            </div>
            {popular.length && !dept ? (
              <div className="mt-7 w-full border-t border-line pt-6">
                <p className="eyebrow-num">{fil ? "Madalas hanapin" : "Often searched"}</p>
                <ul className="mt-3 flex flex-wrap justify-center gap-2">
                  {popular.map((c) => {
                    const label = fil ? c.name.fil : c.name.en;
                    return (
                      <li key={c.slug}>
                        <button
                          type="button"
                          onClick={() => {
                            setCat("all");
                            setQ(label);
                            // The chip goes away with the empty state: keep focus on the search field.
                            inputRef.current?.focus();
                          }}
                          className="chip shadow-soft hover:!border-blue hover:!text-blue"
                        >
                          <Icon name="search" size={16} className="shrink-0 text-blue" />
                          {label}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </section>
  );
}
