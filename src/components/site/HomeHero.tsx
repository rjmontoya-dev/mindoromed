import Link from "next/link";
import { BuildingCanvas } from "../three/building/BuildingCanvas";
import { Icon } from "./Icon";
import { HeroGreeting, OpenTourButton } from "./HeroBits";
import type { Dict, Lang } from "@/lib/i18n";
import type { Phone } from "@/lib/types";

/**
 * Home banner: the hospital's own building, as a live 3D model, with the welcome and the
 * three things a visitor needs first (call, find us, ER status).
 *
 * The 3D is decoration only. All text sits on a solid (phones) or near-solid (desktop) panel,
 * never directly on the render, and every action works without WebGL.
 */
export function HomeHero({ lang, t, er }: { lang: Lang; t: Dict; er: Phone }) {
  const fil = lang === "fil";
  return (
    <section aria-labelledby="home-hero-title" className="relative isolate overflow-hidden bg-cloud">
      {/* Building: full-bleed behind the panel on large screens, a framed banner above the text on phones */}
      <div className="relative lg:absolute lg:inset-0">
        <BuildingCanvas className="h-[42vh] min-h-[260px] max-h-[460px] w-full lg:h-full lg:max-h-none" textShare={0.64} />
        {/* Phones: fade the banner into the page above the text */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-cloud to-transparent lg:hidden" />
      </div>

      {/* Large screens: soft wash so the panel edge blends into the scene */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 hidden w-[46%] bg-gradient-to-r from-cloud via-cloud/70 to-transparent lg:block" />
      {/* Bottom fade so the quick-link cards rise out of a calm surface */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-32 bg-gradient-to-t from-cloud to-transparent lg:block" />

      <div className="container-page relative pb-36 lg:flex lg:min-h-[calc(100svh-72px)] lg:items-center lg:pb-44 lg:pt-12">
        {/* Text panel: solid page colour on phones, a near-opaque surface card on large screens */}
        <div className="relative max-w-[40rem] bg-cloud pt-4 lg:rounded-[2rem] lg:border lg:border-line lg:bg-surface/95 lg:p-10 lg:shadow-lift lg:backdrop-blur-md xl:p-12">
          <p className="inline-flex min-h-9 items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-sm font-semibold text-ink">
            {/* Static "open" indicator (no decorative motion) */}
            <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-mint" />
            </span>
            <HeroGreeting lang={lang} />
          </p>

          <p className="eyebrow mt-6">{t.hero.kicker}</p>
          <h1 id="home-hero-title" className="mt-3 text-[clamp(2.4rem,5vw,4.2rem)] font-extrabold leading-[1.04] tracking-[-0.035em] text-ink">
            <span className="block">{t.hero.title1}</span>
            <span className="block text-blue">{t.hero.title2}</span>
            <span className="block">{t.hero.title3}</span>
          </h1>
          <p className="mt-5 max-w-[60ch] text-lg leading-relaxed text-muted">{t.hero.lead}</p>

          {/* One primary action; the rest are secondary */}
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={`tel:${er.tel}`} className="btn btn-primary !min-h-13 !px-6 !text-base">
              <Icon name="phone" size={18} /> {t.callUs}
            </a>
            <Link href="/contact" className="btn btn-ghost !min-h-13 !px-6 !text-base">
              <Icon name="pin" size={18} /> {t.findUs}
            </Link>
            <OpenTourButton label={fil ? "3D tour ng ospital" : "Take the 3D tour"} className="btn btn-ghost !min-h-13 !px-6 !text-base" />
          </div>

          {/* ER status card: status in words and icon, number large, one tap to call */}
          <a
            href={`tel:${er.tel}`}
            className="group mt-8 flex max-w-md items-center gap-4 rounded-3xl border border-line bg-surface p-4 pr-5 shadow-soft transition hover:border-er-text hover:shadow-lift"
          >
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-er text-white">
              <Icon name="siren" size={26} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-base font-bold text-ink">
                {t.hero.erTitle}
                <span className="inline-flex items-center gap-1.5 rounded-full bg-mint-soft px-2.5 py-0.5 text-sm font-bold text-ok">
                  <Icon name="check" size={14} /> {t.openNow} · 24/7
                </span>
              </span>
              <span className="mt-1 block text-base leading-relaxed text-muted">{t.hero.erBody}</span>
              <span className="mt-1.5 block text-xl font-extrabold tabular-nums tracking-wide text-er-text">{er.display}</span>
            </span>
            <Icon name="arrow" size={20} className="shrink-0 text-subtle transition group-hover:translate-x-1 group-hover:text-er-text" />
          </a>
        </div>
      </div>
    </section>
  );
}
