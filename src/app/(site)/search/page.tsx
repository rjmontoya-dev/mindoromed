import type { Metadata } from "next";
import { parseHeadline } from "@/lib/pageText";
import { getPageText } from "@/lib/pageTextServer";
import Image from "next/image";
import Link from "next/link";
import { Breadcrumb, Callout, ChipLink, EmptyState, HeroPanel, ListRow, PageHero } from "@/components/site/Blocks";
import { DotField } from "@/components/site/Decor";
import { Icon, IconTile } from "@/components/site/Icon";
import { Highlight } from "@/components/site/pages/forms-search/highlight";
import { readDb } from "@/lib/db";
import { getLang } from "@/lib/lang";
import { mainPhone } from "@/lib/phones";
import { popularSearches, searchSite, type SearchResult, type SearchType } from "@/lib/searchIndex";
import { LINK_HOVER } from "@/components/site/Links";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

function readParam(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] ?? "" : value ?? "").trim().slice(0, 100);
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const q = readParam((await searchParams).q);
  const label = (await getLang()) === "fil" ? "Maghanap" : "Search";
  return { title: q ? `${label}: ${q}` : label, robots: { index: false } };
}

/** Icon per result group (the group heading's tile). */
const TYPE_ICON: Record<SearchType, string> = {
  page: "layers",
  doctor: "stethoscope",
  condition: "heart-pulse",
  department: "building",
  service: "clipboard",
  news: "bell",
  job: "briefcase",
};
/** Rows per group in the "All" view; the type filter shows the rest. */
const PREVIEW = 6;

function ResultRow({ r, q }: { r: SearchResult; q: string }) {
  const er = r.icon === "siren";
  return (
    <li className="min-w-0">
      <ListRow
        href={r.href}
        title={<Highlight text={r.title} query={q} />}
        meta={r.subtitle ? <span className="line-clamp-2"><Highlight text={r.subtitle} query={q} /></span> : undefined}
        icon={r.image ? undefined : r.icon}
        iconTone={er ? "er" : "teal"}
        media={
          r.image ? (
            // Portrait beside the name: decorative here, so alt="".
            <Image src={r.image} alt="" width={48} height={48} className="h-12 w-12 shrink-0 rounded-full bg-mist object-cover ring-2 ring-sky/30" />
          ) : undefined
        }
        className="h-full"
      />
    </li>
  );
}

/** Full search results page. Server-rendered, so it works without JavaScript (the dialog's fallback). */
export default async function SearchPage({ searchParams }: Props) {
  const lang = await getLang();
  const fil = lang === "fil";
  // Banner words: CMS edit (Website content > Page text) or the default.
  const pt = getPageText("search", fil ? "fil" : "en");
  const head = parseHeadline(pt.title);
  const sp = await searchParams;
  const q = readParam(sp.q);
  const db = readDb();
  const result = q ? searchSite(q, lang, { limit: 60, perGroup: 30 }) : null;
  const popular = popularSearches(lang, db);
  const er = mainPhone(db.settings.phones);

  const requested = readParam(sp.type) as SearchType;
  const type = result?.groups.some((g) => g.type === requested) ? requested : null;
  const groups = result ? (type ? result.groups.filter((g) => g.type === type) : result.groups) : [];
  const enc = encodeURIComponent(q);
  const shownLabel = type ? result?.groups.find((g) => g.type === type)?.label : undefined;

  const summary = !result
    ? ""
    : result.total === 0
      ? fil
        ? `Walang resulta para sa “${q}”.`
        : `No results for “${q}”.`
      : fil
        ? `${result.total} resulta para sa “${q}”${shownLabel ? ` · ${shownLabel} lang` : ""}`
        : `${result.total} ${result.total === 1 ? "result" : "results"} for “${q}”${shownLabel ? ` · showing ${shownLabel}` : ""}`;

  return (
    <>
      <PageHero
        variant="directory"
        fil={fil}
        kicker={pt.kicker}
        titleText={head.text}
        accent={head.accent}
        lead={pt.lead}
        breadcrumb={<Breadcrumb fil={fil} items={[{ label: fil ? "Paghahanap" : "Search" }]} />}
      />

      <HeroPanel label={fil ? "Paghahanap sa site" : "Site search"}>
        <form action="/search" method="get" role="search" aria-label={fil ? "Maghanap sa site" : "Search the site"}>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <div className="min-w-0 flex-1">
              <div className="float-field" data-icon="">
                <input
                  id="site-search-q"
                  name="q"
                  type="search"
                  defaultValue={q}
                  placeholder=" "
                  maxLength={100}
                  autoComplete="off"
                  enterKeyHint="search"
                  aria-describedby="site-search-hint"
                  className="field !text-[1.0625rem]"
                />
                <label htmlFor="site-search-q">{fil ? "Ano ang hinahanap ninyo?" : "What are you looking for?"}</label>
                <Icon name="search" size={20} className="float-icon" />
              </div>
              <p id="site-search-hint" className="mt-1.5 text-[0.9375rem] text-muted">
                {fil ? "Hal. dengue, pediatrician, HMO, oras ng dalaw" : "For example dengue, pediatrician, HMO or visiting hours"}
              </p>
            </div>
            <button type="submit" className="btn btn-primary group !min-h-14 shrink-0 !px-7">
              <Icon name="search" size={18} /> {fil ? "Maghanap" : "Search"}
            </button>
          </div>
        </form>

        {result && result.total > 0 && result.groups.length > 1 ? (
          <nav aria-label={fil ? "Salain ayon sa uri" : "Filter by type"} className="mt-5 border-t border-line pt-4">
            <div className="scroll-row scroll-row-inset">
              <ChipLink href={`/search?q=${enc}`} active={!type} count={result.total}>
                {fil ? "Lahat" : "All"}
              </ChipLink>
              {result.groups.map((g) => (
                <ChipLink key={g.type} href={`/search?q=${enc}&type=${g.type}`} active={type === g.type} count={g.results.length} icon={TYPE_ICON[g.type]}>
                  {g.label}
                </ChipLink>
              ))}
            </div>
          </nav>
        ) : null}
      </HeroPanel>

      <div className="relative isolate">
        <DotField />
        <div className="container-page pb-[clamp(3rem,6vw,5rem)] pt-10 md:pt-14">
          {result ? (
            <p role="status" className="text-[1.0625rem] font-bold text-ink">
              {summary}
            </p>
          ) : null}

          {result && result.total === 0 ? (
            <EmptyState
              className="mt-8"
              icon="search"
              title={fil ? "Subukan ang ibang salita" : "Try different words"}
              body={
                <ul className="grid gap-2 text-left">
                  <li className="flex items-start gap-2"><Icon name="check" size={18} className="mt-1 shrink-0 text-blue" />{fil ? "Pangalan ng doktor o espesyalidad, hal. “pediatrician”." : "A doctor's name or specialty, such as “pediatrician”."}</li>
                  <li className="flex items-start gap-2"><Icon name="check" size={18} className="mt-1 shrink-0 text-blue" />{fil ? "Isang sakit o sintomas, hal. “lagnat” o “dengue”." : "A condition or symptom, such as “fever” or “dengue”."}</li>
                  <li className="flex items-start gap-2"><Icon name="check" size={18} className="mt-1 shrink-0 text-blue" />{fil ? "Isang serbisyo, hal. “laboratoryo” o “HMO”." : "A service, such as “laboratory” or “HMO”."}</li>
                </ul>
              }
              actions={
                <>
                  <Link href="/doctors" className="btn btn-primary group">
                    {fil ? "Tingnan ang mga doktor" : "Browse doctors"} <Icon name="arrow" size={18} className="arrow-nudge" />
                  </Link>
                  <Link href="/conditions" className="btn btn-ghost">{fil ? "Mga sakit A–Z" : "Conditions A–Z"}</Link>
                </>
              }
              chips={popular.map((p) => (
                <ChipLink key={p.id} href={p.href} icon={p.icon}>
                  {p.title}
                </ChipLink>
              ))}
            />
          ) : null}

          {groups.length ? (
            <div className="mt-8 grid gap-12 md:mt-10 md:gap-14">
              {groups.map((g) => {
                const rows = type ? g.results : g.results.slice(0, PREVIEW);
                const more = g.results.length - rows.length;
                return (
                  <section key={g.type} aria-labelledby={`results-${g.type}`} className="scroll-mt-28">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                      <IconTile name={TYPE_ICON[g.type]} size="sm" tone="solid" />
                      <h2 id={`results-${g.type}`} className="text-[1.5rem] font-extrabold leading-tight tracking-[-0.02em] text-ink md:text-[1.75rem]">
                        {g.label}
                      </h2>
                      <span className="rounded-full bg-mist px-2.5 py-0.5 text-sm font-bold tabular-nums text-blue ring-1 ring-inset ring-line">
                        {g.results.length}
                        <span className="sr-only"> {fil ? "resulta" : g.results.length === 1 ? "result" : "results"}</span>
                      </span>
                      {more > 0 ? (
                        <Link
                          href={`/search?q=${enc}&type=${g.type}`}
                          className={`group ml-auto inline-flex min-h-11 items-center gap-1.5 font-bold text-blue ${LINK_HOVER}`}
                        >
                          {fil ? `Tingnan lahat (${g.results.length})` : `See all ${g.results.length}`}
                          <span className="sr-only"> {g.label}</span>
                          <Icon name="arrow" size={16} className="arrow-nudge" />
                        </Link>
                      ) : null}
                    </div>
                    {/* One discreet line per group when its records are still placeholders. */}
                    {g.note ? <Callout tone="sample" className="mt-2">{g.note}</Callout> : null}
                    <ul className="mt-5 grid gap-3 md:grid-cols-2">
                      {rows.map((r) => (
                        <ResultRow key={r.id} r={r} q={q} />
                      ))}
                    </ul>
                  </section>
                );
              })}
            </div>
          ) : null}

          {!result ? (
            <section aria-labelledby="popular-searches">
              <h2 id="popular-searches" className="eyebrow-num">
                <span>{fil ? "Madalas hanapin" : "Popular searches"}</span>
              </h2>
              <ul className="mt-5 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {popular.map((p) => (
                  <ResultRow key={p.id} r={p} q="" />
                ))}
              </ul>
            </section>
          ) : null}

          <Callout
            tone="er"
            size="sm"
            className="mt-14"
            title={fil ? "Emergency? Huwag nang maghanap." : "Emergency? Don't search."}
            action={
              <a href={`tel:${er.tel}`} className="btn btn-er !min-h-11 w-full sm:w-auto">
                <Icon name="phone" size={18} />
                <span>{fil ? "Tumawag sa ER" : "Call ER"}</span>
                <span className="tabular-nums">{er.display}</span>
              </a>
            }
          >
            {fil ? "Tumawag sa ER o pumunta agad. Bukas 24 oras." : "Call the ER or come straight in. Open 24 hours."}
          </Callout>
        </div>
      </div>
    </>
  );
}
