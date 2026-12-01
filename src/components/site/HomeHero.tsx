import Image from "next/image";
import Link from "next/link";
import { Icon } from "./Icon";
import { HeroGreeting, HeroInfoCard } from "./HeroBits";
import type { Dict, Lang } from "@/lib/i18n";
import { BUILDING } from "@/lib/media";
import type { Phone } from "@/lib/types";

/**
 * Home banner: the welcome on the left, a real photo of the hospital on the right with
 * a soft aqua shape behind it and three small info cards (verified facts only).
 *
 * Text always sits on the page colour or on a solid card, never on the photo. On large
 * screens the cards float over the photo's edges; on phones and tablets they sit in a
 * grid below it. The bottom padding leaves room for the "How can we help you?" card
 * on the home page, which overlaps this section.
 */
export function HomeHero({ lang, t, er }: { lang: Lang; t: Dict; er: Phone }) {
  const fil = lang === "fil";
  const photo = BUILDING.aerialFront;
  const trust = [
    { icon: "clock", copy: fil ? "Bukas 24 oras" : "Open 24 hours" },
    { icon: "shield", copy: t.trust.hmo[0] },
    { icon: "pin", copy: t.trust.location[1] },
  ];

  return (
    <section aria-labelledby="home-hero-title" className="relative isolate overflow-hidden bg-gradient-to-b from-mist to-cloud">
      {/* Static soft shapes (theme tokens, so they flip in dark mode) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <span className="absolute -right-56 -top-56 h-[44rem] w-[44rem] rounded-full bg-glass/40" />
        <span className="absolute -left-40 bottom-0 h-80 w-80 rounded-full bg-glass/25" />
      </div>

      <div className="container-page relative grid items-center gap-12 pb-28 pt-10 md:pt-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-16 lg:pb-40 lg:pt-16">
        {/* ---------- Welcome ---------- */}
        <div className="min-w-0">
          <p className="inline-flex min-h-9 items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-sm font-semibold text-ink shadow-soft">
            {/* Static "open" indicator (no decorative motion) */}
            <span aria-hidden="true" className="inline-flex h-2.5 w-2.5 rounded-full bg-mint" />
            <HeroGreeting lang={lang} />
          </p>

          <p className="eyebrow mt-6">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-blue" />
            {t.hero.kicker}
          </p>
          <h1 id="home-hero-title" className="mt-3 text-[clamp(2.4rem,5vw,4rem)] font-extrabold leading-[1.06] tracking-[-0.035em] text-ink">
            <span className="block">{t.hero.title1}</span>
            <span className="block text-blue">{t.hero.title2}</span>
            <span className="block">{t.hero.title3}</span>
          </h1>
          <p className="mt-5 max-w-[56ch] text-lg leading-relaxed text-muted">{t.hero.lead}</p>

          {/* One primary action, one secondary */}
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={`tel:${er.tel}`} className="btn btn-primary !min-h-13 !px-6 !text-base">
              <Icon name="phone" size={18} /> {t.callUs}
            </a>
            <Link href="/contact" className="btn btn-ghost !min-h-13 !px-6 !text-base">
              <Icon name="pin" size={18} /> {t.findUs}
            </Link>
          </div>

          {/* Trust row: verified facts only */}
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-3" aria-label={fil ? "Mabilis na impormasyon" : "At a glance"}>
            {trust.map((item) => (
              <li key={item.icon} className="flex items-center gap-2 text-base font-semibold text-ink">
                <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-surface text-blue shadow-soft ring-1 ring-line">
                  <Icon name={item.icon} size={16} />
                </span>
                {item.copy}
              </li>
            ))}
          </ul>
        </div>

        {/* ---------- Photo with floating info cards ---------- */}
        <div className="relative mx-auto w-full max-w-2xl lg:max-w-none">
          {/* Soft aqua circle and small accent dots behind the frame: decorative only */}
          <span aria-hidden="true" className="absolute -right-6 -top-10 aspect-square w-[72%] rounded-full bg-glass md:-right-12 md:-top-14" />
          <span aria-hidden="true" className="absolute -left-2 top-4 h-5 w-5 rounded-full bg-amber lg:-left-14 lg:top-2" />
          <span aria-hidden="true" className="absolute -right-1 bottom-[42%] hidden h-3.5 w-3.5 rounded-full bg-teal lg:block" />

          <div className="relative rounded-[2rem] border border-line bg-surface p-2 shadow-lift">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[1.5rem] lg:aspect-[4/3]">
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                preload
                sizes="(min-width: 1248px) 38rem, (min-width: 1024px) 48vw, (min-width: 736px) 42rem, 100vw"
                className="object-cover"
              />
            </div>
          </div>

          <ul className="relative mt-4 grid gap-3 sm:grid-cols-2 lg:pointer-events-none lg:absolute lg:inset-0 lg:mt-0 lg:block">
            <li className="lg:pointer-events-auto lg:absolute lg:-left-12 lg:top-10 lg:w-60 xl:w-64">
              <HeroInfoCard tone="er" icon="siren" title={t.hero.erTitle} line={fil ? "Bukas 24 oras, araw-araw" : "Open 24 hours, every day"} />
            </li>
            <li className="lg:pointer-events-auto lg:absolute lg:-right-4 lg:bottom-24 lg:w-60 xl:w-64">
              <HeroInfoCard icon="microscope" title={fil ? "Laboratoryo at botika" : "Laboratory and pharmacy"} line={fil ? "Bukas 24 oras" : "Open 24 hours"} />
            </li>
            <li className="sm:col-span-2 lg:pointer-events-auto lg:absolute lg:-bottom-8 lg:left-8 lg:w-64 xl:w-72">
              <HeroInfoCard
                icon="phone"
                href={`tel:${er.tel}`}
                title={
                  <>
                    <span className="visually-hidden">{fil ? "Tumawag sa " : "Call "}</span>
                    <span className="tabular-nums tracking-wide">{er.display}</span>
                  </>
                }
                line={fil ? "Emergency at main line" : er.label}
              />
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
