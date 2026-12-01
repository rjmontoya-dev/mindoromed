import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { CubeIcon } from "@/components/site/HeroBits";
import { Icon } from "@/components/site/Icon";
import { SectionTitle } from "@/components/site/motion/SectionTitle";
import { TourButton } from "@/components/site/motion/TourButton";
import { ArrowLink } from "@/components/site/Links";
import { formatDate } from "@/lib/format";
import type { Dict } from "@/lib/i18n";
import { BUILDING } from "@/lib/media";
import { newsPhoto } from "@/lib/newsPhoto";
import type { NewsPost, VerifiedFact } from "@/lib/types";

const delay = (i: number) => ({ "--reveal-delay": `${i * 70}ms` }) as CSSProperties;
const num = (i: number) => String(i + 1).padStart(2, "0");

/** Phones: a horizontal snap row (next card peeks in); md and up: the grid. */
const ROW = "-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-5 px-5 pb-2 md:mx-0 md:grid md:snap-none md:gap-5 md:overflow-visible md:px-0 md:pb-0";
const ROW_ITEM = "w-[85%] shrink-0 snap-start md:w-auto";

/**
 * 10 · Who we are, on the record: the real building photo, the verified opening line,
 * then the newest real (non-sample) news post plus sourced facts. Everything here is
 * verified, so the section carries no sample note. The news post's stored date is only
 * the seed's publish stamp, not a sourced date, so it is not shown; its card links to the
 * source (the hospital's Facebook page) like every other card.
 */
export function OnTheRecord({ fil, t, facts, realPost, facebook }: { fil: boolean; t: Dict; facts: VerifiedFact[]; realPost?: NewsPost; facebook?: string }) {
  const offset = realPost ? 1 : 0;
  const hasRecord = Boolean(realPost) || facts.length > 0;
  const locale = fil ? "fil-PH" : "en-PH";
  const longDate = (iso: string) => formatDate(iso, { day: "numeric", month: "long", year: "numeric" }, locale);
  // Facebook posts link to the hospital's verified page (settings.facebook).
  const postSource = realPost?.source === "facebook" ? facebook : undefined;
  const count = (realPost ? 1 : 0) + facts.length;

  return (
    <section aria-labelledby="home-record" className="container-page py-20 md:py-28">
      <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
        {/* Real building photo (2:1 box = the photo's own ratio, so the sign is never cropped);
            the caption is a solid card overlapping its lower edge, never text on the photo. */}
        <figure className="reveal flex flex-col">
          <div className="rounded-[28px] border border-line bg-surface p-2 shadow-lift">
            <div className="relative aspect-[2/1] overflow-hidden rounded-[22px] bg-mist">
              <Image src={BUILDING.facade.src} alt={BUILDING.facade.alt} fill loading="lazy" sizes="(min-width: 1248px) 36rem, (min-width: 1024px) 45vw, 100vw" className="object-cover" />
            </div>
          </div>
          <figcaption className="relative z-10 mx-4 -mt-10 flex items-center gap-3 rounded-2xl bg-action p-4 text-white shadow-lift sm:mx-6 sm:p-5">
            <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/15 ring-1 ring-white/30">
              <Icon name="pin" size={22} />
            </span>
            <span className="min-w-0">
              <span className="block font-bold leading-snug">{t.trust.location[0]}</span>
              <span className="block text-base leading-snug">{t.trust.location[1]}</span>
            </span>
          </figcaption>
        </figure>

        <div>
          <SectionTitle
            id="home-record"
            index="10"
            kicker={t.home.aboutKicker}
            title={t.home.aboutTitle}
            accent={fil ? 1 : 2}
            accentStyle="mark"
            lead={
              fil
                ? "Binasbasan at binuksan noong Marso 2024, ang Mindoro Medical Center-Calapan ay itinayo para hindi na kailangang tumawid ng dagat ang mga taga-Mindoro para sa maayos na ospital."
                : "Blessed and opened in March 2024, Mindoro Medical Center-Calapan was built so families in Mindoro don't have to cross the sea for hospital care they can trust."
            }
          />
          <div className="reveal mt-8 flex flex-wrap gap-3" style={delay(2)}>
            <Link href="/about" className="btn btn-ghost">
              {fil ? "Kilalanin kami" : "Get to know us"} <Icon name="arrow" size={16} />
            </Link>
            <TourButton stop={0} className="btn btn-primary">
              <CubeIcon size={18} /> {fil ? "Mag-3D tour" : "Take the 3D tour"}
            </TourButton>
          </div>
        </div>
      </div>

      {hasRecord ? (
        <>
          <h3 className="reveal mt-16 text-2xl font-extrabold tracking-tight text-ink">
            {fil ? "Nakatala: mga nasuring impormasyon, may pinagmulan" : "On the record: checked facts, with sources"}
          </h3>
          {count > 1 ? (
            <p aria-hidden="true" className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-muted md:hidden">
              {fil ? "I-swipe para sa iba pa" : "Swipe for more"} <Icon name="arrow" size={14} />
            </p>
          ) : null}
          <ol className={`mt-6 ${ROW} md:grid-cols-2 lg:grid-cols-4`}>
            {realPost ? (
              <li className={`reveal pop card ds-card lift relative flex flex-col overflow-hidden !rounded-feature p-6 ${ROW_ITEM}`} style={delay(0)}>
                <div className="relative -mx-6 -mt-6 mb-5 h-36 overflow-hidden bg-mist">
                  <Image src={newsPhoto(realPost).src} alt="" fill loading="lazy" sizes="(min-width: 1024px) 18rem, 85vw" className="object-cover" />
                </div>
                {/* Outline number sits on the solid card body, below the thumbnail (never on the photo). */}
                <span aria-hidden="true" className="outline-num pointer-events-none absolute right-4 top-[9.75rem] text-[5rem]">
                  {num(0)}
                </span>
                <div className="relative flex flex-1 flex-col">
                  {/* Header row keeps the text clear of the outline number. */}
                  <p className="min-h-14 pr-24 text-base text-subtle">{fil ? "Balita mula sa MMCC" : "News from MMCC"}</p>
                  <Link href={`/news/${realPost.slug}`} className="text-lg font-bold leading-snug text-ink underline-offset-4 hover:text-blue hover:underline">
                    {fil && realPost.titleFil ? realPost.titleFil : realPost.title}
                  </Link>
                  {postSource ? (
                    <p className="mt-auto pt-4">
                      <ArrowLink href={postSource} external fil={fil} className="relative z-[1]">
                        {fil ? "Pinagmulan: Facebook page ng MMCC" : "Source: MMCC's Facebook page"}
                      </ArrowLink>
                    </p>
                  ) : null}
                </div>
              </li>
            ) : null}
            {facts.map((fact, k) => {
              const i = k + offset;
              return (
                <li key={fact.id} className={`reveal pop card ds-card lift relative flex flex-col overflow-hidden !rounded-feature p-6 ${ROW_ITEM}`} style={delay(i)}>
                  <span aria-hidden="true" className="outline-num pointer-events-none absolute right-4 top-2 text-[5rem]">
                    {num(i)}
                  </span>
                  <div className="relative flex flex-1 flex-col">
                    {/* Header row keeps the text clear of the outline number. */}
                    <p className="min-h-14 pr-24 text-base text-subtle">{fact.date ? <time dateTime={fact.date}>{longDate(fact.date)}</time> : null}</p>
                    <p className="text-base leading-relaxed text-ink">{fact.text[fil ? "fil" : "en"]}</p>
                    <p className="mt-auto pt-4">
                      <ArrowLink href={fact.sourceUrl} external fil={fil}>
                        {fil ? `Pinagmulan: ${fact.sourceName}` : `Source: ${fact.sourceName}`}
                      </ArrowLink>
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </>
      ) : null}

      <Link href="/news" className="btn btn-ghost mt-8">
        {fil ? "Tingnan lahat ng balita" : "See all news"} <Icon name="arrow" size={16} />
      </Link>
    </section>
  );
}
