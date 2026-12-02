import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/site/Icon";
import { HeroInfoCard } from "@/components/site/HeroBits";
import { HeroRotator } from "@/components/site/motion/HeroRotator";
import { Magnetic } from "@/components/site/motion/Magnetic";
import { PointerTilt } from "@/components/site/motion/PointerTilt";
import { tightPunct } from "@/components/site/motion/punct";
import type { Dict, Lang } from "@/lib/i18n";
import { type Photo } from "@/lib/media";
import { ArrowLink } from "@/components/site/Links";
import type { Phone } from "@/lib/types";

/** Inline delay for the kit's hero intro classes (`--d`). */
const d = (ms: number) => ({ ["--d" as string]: `${ms}ms` }) as CSSProperties;

/**
 * Home hero (spec 7.0). Who and where at a glance, Call ER in the first viewport.
 *
 * Motion comes only from the motion kit: CSS intro classes that play from first paint
 * (finished by about 1.3 s, no preloader, interactive from frame 1), one rotator pass,
 * one sheen pass, the pointer tilt on the photo stage (mouse, ≥1024px) and a magnetic
 * "Find a doctor". Under reduced/static motion everything shows its final state.
 *
 * The Call ER button is never faded, delayed, magnetic or tilted (`intro-er` is a 6px
 * rise only). Text never sits on the photo: the info cards are solid and, on phones and
 * tablets, sit below the photo instead of over it.
 */
export function Hero({ lang, t, text, photo, er }: { lang: Lang; t: Dict; text: Record<string, string>; photo: Photo; er: Phone }) {
  const fil = lang === "fil";


  return (
    <section aria-labelledby="home-hero-title" className="bg-mesh grain relative isolate overflow-hidden">
      {/* Decorative background (static, theme tokens / kit dark variant): pegboard crosses on the
          right and a soft dot-grid patch at the left edge, behind the copy. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <span className="pegboard inset-y-0 right-0 hidden w-[45%] md:block" />
        <span className="dot-grid absolute -left-28 top-16 hidden h-96 w-96 lg:block" />
      </div>

      <div className="container-page grid items-center gap-[clamp(32px,4vw,56px)] pb-28 pt-10 md:pt-14 lg:min-h-[min(calc(100dvh-72px),860px)] lg:grid-cols-[minmax(0,10fr)_minmax(0,11fr)] lg:pb-40 lg:pt-12">
        {/* ---------- Welcome ---------- */}
        <div className="min-w-0">
          {/* flex-wrap so the long FIL line wraps at 360px instead of overflowing. Logo amber bar +
              gold-deep tagline (5.9:1 light, #f7c25a dark) is the hero's touch of the logo's yellow. */}
          <p className="eyebrow-num intro-type flex w-fit flex-wrap items-center gap-x-2 gap-y-0.5" style={d(0)}>
            <span aria-hidden="true" className="h-1 w-8 rounded-full bg-amber" />
            <span>
              <span lang="en" className="text-gold-deep">Delivering Valued Care</span>
              <span aria-hidden="true"> ·</span>
            </span>
            <span>{text.place}</span>
          </p>

          {/* H1 copy is new (built only from verified facts) and is pending client sign-off.
              It replaces the old tagline lines t.hero.title1–3, which stay unused in i18n. */}
          <h1 id="home-hero-title" className="mt-4 text-balance text-[clamp(2.25rem,1.4rem_+_4vw,5.25rem)] font-extrabold lg:text-[clamp(2.75rem,1rem_+_3.6vw,4.5rem)] leading-[.98] tracking-[-0.04em] text-ink">
            <span className="intro-rise block" style={d(60)}>
              {tightPunct(text.line1)}
            </span>{" "}
            <span className="intro-rise block" style={d(150)}>
              {tightPunct(text.line2)}
            </span>{" "}
            <span className="intro-rise accent-grad block" style={d(240)}>
              {/* Each "via" phrase is no wider than its line at any width (max 5.25rem type), so the
                  sizers never reserve an empty second line under the heading. */}
              {/* Words from Website content > Page text > Home (an empty alternate turns the typing off). */}
              <HeroRotator key={`${text.line3}|${text.line3alt}`} rest={text.line3} via={text.line3alt ? [text.line3alt] : []} />
            </span>
          </h1>

          {/* Actions come straight after the heading (DOM order = visual order) so Call ER sits in the
              first viewport on 640px-tall phones. Below sm the column keeps 68px clear on the right,
              where the fixed tour and chat buttons float, so they never cover Call ER or Find a doctor. */}
          <div className="mt-7 flex flex-col gap-3 max-sm:pr-[68px] sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center">
            {/* Never faded, delayed, magnetic or tilted: a 6px rise only. Phones: label and number on two clean lines. */}
            <a href={`tel:${er.tel}`} className="btn btn-er intro-er w-full !min-h-13 !whitespace-normal !px-5 text-center sm:w-auto sm:!px-6">
              <Icon name="phone" size={18} />
              <span>
                {t.callEr}{" "}
                <span aria-hidden="true" className="hidden sm:inline">
                  ·{" "}
                </span>
                <span className="block whitespace-nowrap tabular-nums sm:inline">{er.display}</span>
              </span>
            </a>
            <Magnetic className="intro-fade w-full [--d:360ms] sm:w-auto">
              <Link href="/doctors" className="btn btn-primary w-full !min-h-13 !px-6 sm:w-auto">
                <Icon name="stethoscope" size={18} />
                {t.findDoctor}
              </Link>
            </Magnetic>
            <span className="intro-fade self-start sm:self-auto" style={d(420)}>
              <ArrowLink href="/appointment">
                {t.requestAppointment}
              </ArrowLink>
            </span>
          </div>
        </div>

        {/* ---------- Photo stage with floating info cards ---------- */}
        <div className="relative mx-auto w-full max-w-3xl lg:max-w-none">
          <PointerTilt className="relative">
            <div className="intro-stage relative [transform-style:preserve-3d]">
              {/* Logo-amber frame edge: decorative only (non-text, so no contrast rule applies). */}
              <div className="sheen relative rounded-[28px] border-2 border-amber bg-surface p-2 shadow-lift">
                {/* 16:10 on phones/tablets, 4:3 beside the copy on desktop. object-cover keeps any
                    replacement photo (landscape or near-square) filling the frame. */}
                <div className="relative aspect-[16/10] overflow-hidden rounded-[22px] lg:aspect-[4/3]">
                  <Image
                    src={photo.src}
                    alt={photo.alt}
                    fill
                    preload
                    sizes="(min-width: 1248px) 44rem, (min-width: 1024px) 52vw, (min-width: 832px) 48rem, 100vw"
                    className="intro-photo object-cover"
                  />
                </div>
              </div>

              <ul className="relative mt-4 grid gap-3 sm:grid-cols-2 lg:pointer-events-none lg:absolute lg:inset-0 lg:mt-0 lg:block">
                <li className="stage-float lg:pointer-events-auto lg:absolute lg:-left-10 lg:top-8 lg:w-64">
                  <div className="intro-card h-full" style={d(700)}>
                    <HeroInfoCard
                      tone="er"
                      icon="siren"
                      title={t.hero.erTitle}
                      line={
                        <>
                          <span aria-hidden="true" className="pulse-dot mr-2 align-middle" />
                          {t.openNow} · 24/7
                        </>
                      }
                    />
                  </div>
                </li>
                {/* Inset 56px from the stage's right edge: clear of the floating tour/chat buttons (right 24px + 56px). */}
                <li className="stage-float lg:pointer-events-auto lg:absolute lg:-bottom-8 lg:right-14 lg:w-64">
                  <div className="intro-card h-full" style={d(780)}>
                    <HeroInfoCard icon="microscope" title={fil ? "Laboratoryo at botika" : "Laboratory and pharmacy"} line={fil ? "Bukas 24 oras" : "Open 24 hours"} />
                  </div>
                </li>
              </ul>
            </div>
          </PointerTilt>
        </div>
      </div>
    </section>
  );
}
