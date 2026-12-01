import type { CSSProperties } from "react";
import Link from "next/link";
import { Icon } from "@/components/site/Icon";
import { SectionTitle } from "@/components/site/motion/SectionTitle";
import { conditions, getCondition, type Condition } from "@/lib/conditions";
import type { Department, Phone } from "@/lib/types";
import { deptName } from "@/lib/deptNames";

// Section 07: Conditions A–Z teaser (server component, navy band).
// Motion comes only from the kit CSS: `.reveal.morph-row` plays the word-morph once
// when the row scrolls in (aka label shrinks into place, name wipes in, "=" fades).
// Under reduce / static / no JS the final layout shows: aka label above the name.

const MORPH_SLUGS = ["hypertension", "pneumonia", "type-2-diabetes"] as const;

type MorphRow = { c: Condition; aka: string };

/** First local/common name that is not already part of the display name. */
function pickAka(c: Condition, lang: "en" | "fil"): string | undefined {
  const name = c.name[lang].toLowerCase();
  return c.aka?.[lang].find((a) => !name.includes(a.toLowerCase()));
}

export function ConditionsTeaser({ fil, er, departments }: { fil: boolean; er: Phone; departments: Department[] }) {
  const lang = fil ? "fil" : "en";
  const rows: MorphRow[] = MORPH_SLUGS.flatMap((slug) => {
    const c = getCondition(slug);
    if (!c) return [];
    const aka = pickAka(c, lang);
    return aka ? [{ c, aka }] : [];
  });
  const deps = departments.filter((d) => conditions.some((c) => c.departmentIds.includes(d.id)));

  return (
    <section aria-labelledby="home-conditions" className="surface-deep on-dark border-y border-white/10 py-20 md:py-28">
      <div className="container-page grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center">
        {/* Left: title, search, department chips, ER line */}
        <div className="min-w-0">
          <SectionTitle
            id="home-conditions"
            dark
            index="07"
            kicker={fil ? "Mga sakit A–Z" : "Conditions A–Z"}
            title={fil ? "Alam ang tawag dito sa atin? Doon magsimula." : "Know another name for it? Start there."}
            accent={2}
            accentStyle="mark"
          />

          <form action="/search" method="get" role="search" className="mt-8">
            <label htmlFor="home-cond-q" className="label !text-white">
              {fil ? "Maghanap ng sakit o sintomas" : "Search a condition or symptom"}
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input id="home-cond-q" name="q" type="search" autoComplete="off" className="field min-w-0 focus:!shadow-[0_0_0_3px_#9fe7f5]" />
              <button type="submit" className="btn btn-light shrink-0">
                <Icon name="search" size={18} />
                {fil ? "Maghanap" : "Search"}
              </button>
            </div>
          </form>

          {deps.length > 0 ? (
            <nav aria-label={fil ? "Mga sakit ayon sa departamento" : "Conditions by department"} className="mt-6">
              <ul className="-mx-1.5 flex snap-x gap-2 overflow-x-auto p-1.5 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible [&::-webkit-scrollbar]:hidden">
                {deps.map((d) => (
                  <li key={d.id} className="shrink-0 snap-start">
                    <Link href={`/conditions?department=${d.slug}`} className="chip whitespace-nowrap !border-white/50 !bg-transparent !text-white hover:!border-aqua focus-visible:!border-aqua">
                      {deptName(d.name, fil)}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}

          <div className="mt-8 rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/15">
            <p className="flex items-start gap-3 font-semibold text-white">
              <Icon name="siren" size={22} className="mt-0.5 shrink-0 text-aqua" />
              <span>{fil ? "May senyales ng emergency? Huwag nang maghanap, tawagan agad ang ER." : "Signs of an emergency? Don't search, call the ER now."}</span>
            </p>
            <a href={`tel:${er.tel}`} className="btn btn-er mt-3 ring-2 ring-white">
              <Icon name="phone" size={18} />
              {fil ? "Tawagan ang ER" : "Call ER"}
              <span className="visually-hidden">: {er.display}</span>
            </a>
          </div>

          <p className="mt-4 text-sm text-white/80">{fil ? "Pangkalahatang impormasyon sa kalusugan, hindi payong medikal." : "General health information, not medical advice."}</p>
        </div>

        {/* Right: the morph stage */}
        {rows.length > 0 ? (
          <ul className="grid min-w-0 gap-6" aria-label={fil ? "Halimbawa ng karaniwang tawag" : "Examples of common names"}>
            {rows.map(({ c, aka }, k) => (
              <li key={c.slug} className="reveal morph-row" style={{ "--i": k } as CSSProperties}>
                <Link href={`/conditions/${c.slug}`} aria-label={`${c.name[lang]} (${aka})`} className="group -m-2 block rounded-2xl p-2">
                  <span aria-hidden="true" className="block">
                    <span className="morph-aka text-[1.125rem] font-bold text-aqua">{aka}</span>
                    <span className="morph-eq text-[1.125rem] font-bold text-aqua">=</span>
                  </span>
                  <span aria-hidden="true" className="mt-1 flex items-end gap-3">
                    <span className="morph-name block min-w-0 text-[clamp(2.25rem,1.35rem_+_3.6vw,5rem)] leading-none font-extrabold tracking-[-0.04em] text-white [overflow-wrap:anywhere] group-hover:text-aqua group-focus-visible:text-aqua">
                      {c.name[lang]}
                    </span>
                    <span className="morph-eq !ml-0 mb-1 grid h-11 w-11 shrink-0 place-items-center rounded-full text-aqua ring-1 ring-white/30 group-hover:ring-aqua group-focus-visible:ring-aqua">
                      <Icon name="arrow" size={20} className="transition-transform duration-200 group-hover:translate-x-0.5" />
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
