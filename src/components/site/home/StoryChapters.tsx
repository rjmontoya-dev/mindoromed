import type { Photo } from "@/lib/media";
import Link from "next/link";
import { sectionText } from "@/lib/pageText";
import type { ReactNode } from "react";
import { CubeIcon } from "@/components/site/HeroBits";
import { Icon } from "@/components/site/Icon";
import { EyebrowNum, SplitWords } from "@/components/site/motion/SectionTitle";
import { TourButton } from "@/components/site/motion/TourButton";
import type { Dict } from "@/lib/i18n";
import type { Accreditation, Department, HmoPartner, Phone, VerifiedFact } from "@/lib/types";
import { ArrowLink, PhonePill } from "@/components/site/Links";
import { ChapterPlate } from "./ChapterPlates";
import { HorizontalStory, StoryBand } from "./HorizontalStory";
import { deptName } from "@/lib/deptNames";

/**
 * Home section 3: "What happens when you come to MMCC". Four chapters (Emergency, Doctors,
 * Tests, HMO) as full-width panels. On desktop the section pins and scrolling down slides the
 * panels sideways (HorizontalStory); the chapter tabs float centred at the bottom and each
 * panel ends in a coloured marquee band that loops on its own. Phones and tablets get the
 * same panels stacked as cards. Words on the left, picture on the right.
 */

export type StoryChaptersProps = {
  fil: boolean;
  t: Dict;
  er: Phone;
  clinic: Phone;
  departments: Department[];
  cacFact?: VerifiedFact;
  accreditations: Accreditation[];
  plateLogos: HmoPartner[];
  /** Editable heading words (Website content > Page text > Home). */
  pt: Record<string, string>;
  /** Page photos (Website content > Pages > Home > Images). */
  photos: Record<string, Photo>;
};

type N = 1 | 2 | 3 | 4;
const CHAPTERS: N[] = [1, 2, 3, 4];

/** Buttons wrap instead of overflowing a 360px phone (`.btn` is nowrap by default). */
const BTN_WRAP = "whitespace-normal text-center";
const ACTIONS = "mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center";
const BODY = "mt-4 text-lg leading-relaxed text-white/85";
/** Outline buttons on navy, made easier to see: brighter aqua edge and fill, bolder hover. */
const GLASS_PLUS = "!border-2 !border-aqua !bg-aqua/15 shadow-lift hover:!bg-aqua/30";

function Chapter({ n, label, title, accent, children }: { n: N; label: ReactNode; title: string; accent: number; children: ReactNode }) {
  return (
    <div className="hs-copy min-w-0">
      <EyebrowNum dark>{label}</EyebrowNum>
      <h3 id={`chapter-${n}-title`} className="mt-3 text-[clamp(1.75rem,1.05rem_+_2.2vw,3rem)] font-extrabold leading-[1.04] tracking-[-0.035em] text-balance text-white">
        <SplitWords text={title} accent={accent} accentStyle="mark" />
      </h3>
      {children}
    </div>
  );
}

export function StoryChapters({ fil, t, er, clinic, departments, cacFact, accreditations, plateLogos, pt, photos }: StoryChaptersProps) {
  const story = sectionText(pt, "story");
  const ch = (n: N) => sectionText(pt, `chapter${n}`);
  const labels: Record<N, string> = fil
    ? { 1: "Emergency", 2: "Doktor", 3: "Test", 4: "HMO" }
    : { 1: "Emergency", 2: "Doctors", 3: "Tests", 4: "HMO" };

  // Chapter 04: three short facts as icon chips, no paragraphs.
  const payChips = [
    accreditations.length > 0 ? { icon: "shield", text: fil ? "Accredited ng PhilHealth" : "PhilHealth accredited" } : null,
    { icon: "card", text: fil ? "HMO desk sa ospital" : "HMO desk on site" },
    { icon: "wallet", text: fil ? "Cashier 24 oras" : "24-hour cashier" },
  ].filter((c): c is { icon: string; text: string } => c !== null);

  const content: Record<N, ReactNode> = {
    1: (
      <Chapter n={1} label={ch(1).kicker} title={ch(1).title} accent={ch(1).accent}>
        <p className={BODY}>{t.hero.erBody}</p>
        <p className="mt-4 text-[clamp(2rem,1.2rem_+_2.4vw,3rem)] font-extrabold leading-none tabular-nums text-white">{er.display}</p>
        <div className={ACTIONS}>
          {/* Call ER: never magnetic, never animated. White ring gives the red edge contrast on navy. */}
          <a href={`tel:${er.tel}`} className={`btn btn-er ring-2 ring-white ${BTN_WRAP}`}>
            <Icon name="phone" size={18} /> {t.callEr}
          </a>
          <TourButton stop={1} className={`btn btn-glass ${GLASS_PLUS} ${BTN_WRAP}`}>
            <CubeIcon size={18} /> {fil ? "Tingnan ang pasukan ng ER sa 3D tour" : "See the ER entrance in the 3D tour"}
          </TourButton>
        </div>
      </Chapter>
    ),
    2: (
      <Chapter n={2} label={ch(2).kicker} title={ch(2).title} accent={ch(2).accent}>
        <p className={BODY}>
          {fil
            ? "Mga espesyalista sa iisang ospital dito sa Calapan. Tumawag muna at tutulungan kayo ng aming klinika na magpa-appointment."
            : "Specialists under one roof, here in Calapan. Call ahead and our clinic staff will help you book a visit."}
        </p>
        <p className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-white/85">
          <span>{fil ? "Appointment sa klinika" : "Clinic appointments"}</span>
          <PhonePill tel={clinic.tel} display={clinic.display} dark />
        </p>
        <div className={ACTIONS}>
          <Link href="/doctors" className={`btn btn-light ${BTN_WRAP}`}>
            {t.findDoctor}
          </Link>
          <Link href="/appointment" className={`btn btn-glass ${GLASS_PLUS} ${BTN_WRAP}`}>
            {t.requestAppointment}
          </Link>
        </div>
      </Chapter>
    ),
    3: (
      <Chapter n={3} label={ch(3).kicker} title={ch(3).title} accent={ch(3).accent}>
        <p className={BODY}>{fil ? "Bukas 24 oras ang laboratoryo at botika." : "Laboratory and pharmacy are open 24 hours."}</p>
        {cacFact ? (
          <div className="mt-3 text-white/85">
            <p>{fil ? cacFact.text.fil : cacFact.text.en}</p>
            <ArrowLink href={cacFact.sourceUrl} external fil={fil} dark className="font-semibold">
              {fil ? `Pinagmulan: ${cacFact.sourceName}` : `Source: ${cacFact.sourceName}`}
            </ArrowLink>
          </div>
        ) : null}
        {departments.length > 0 ? (
          <ul className="mt-5 flex flex-wrap gap-2">
            {departments.map((d) => (
              <li key={d.id}>
                <Link href={`/departments#${d.slug}`} className="chip !border-white/50 !bg-transparent !text-white hover:!border-aqua">
                  {deptName(d.name, fil)}
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
        <div className={ACTIONS}>
          <Link href="/services" className={`btn btn-light ${BTN_WRAP}`}>
            {fil ? "Lahat ng serbisyo" : "All services"}
          </Link>
        </div>
      </Chapter>
    ),
    4: (
      <Chapter n={4} label={ch(4).kicker} title={ch(4).title} accent={ch(4).accent}>
        <p className={BODY}>
          {fil ? "Tinatanggap namin ang PhilHealth at ang mga pangunahing HMO." : "We accept PhilHealth and the major HMOs."}
        </p>
        <ul className="mt-5 flex flex-wrap gap-2">
          {payChips.map((c) => (
            <li key={c.icon} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 font-semibold text-white ring-1 ring-white/20">
              <Icon name={c.icon} size={18} className="shrink-0 text-amber" />
              {c.text}
            </li>
          ))}
        </ul>
        <div className={ACTIONS}>
          <a href="#hmo-partners" className={`btn btn-light ${BTN_WRAP}`}>
            {fil ? "Tingnan ang mga tinatanggap na HMO" : "See accepted HMOs"}
          </a>
        </div>
      </Chapter>
    ),
  };

  // Looping band along the bottom of each panel: short facts already said in the panel.
  const bands: Record<N, { tone: "er" | "teal" | "aqua" | "amber"; items: string[] }> = {
    1: {
      tone: "er",
      items: fil
        ? ["Bukas ang ER 24/7", "May doktor at triage nurse ngayon", `Tumawag: ${er.display}`, "Pumasok kahit anong oras"]
        : ["Emergency room open 24/7", "A doctor and triage nurse on duty", `Call ${er.display}`, "Walk in any hour"],
    },
    2: {
      tone: "teal",
      items: fil
        ? ["Mga espesyalista sa iisang ospital", `Appointment: ${clinic.display}`, "Magpa-appointment online", "Hindi na kailangang tumawid ng dagat"]
        : ["Specialists under one roof", `Clinic appointments ${clinic.display}`, "Request an appointment online", "No need to cross the sea"],
    },
    3: {
      tone: "aqua",
      items: [fil ? "Laboratoryo 24/7" : "Laboratory open 24/7", fil ? "Botika 24/7" : "Pharmacy open 24/7", ...departments.slice(0, 5).map((d) => deptName(d.name, fil))],
    },
    4: {
      tone: "amber",
      items: [...payChips.map((c) => c.text), ...plateLogos.map((h) => h.name)],
    },
  };

  return (
    <section aria-labelledby="home-story" className="story hs-section surface-deep on-dark mt-14 border-y border-white/10 py-16 md:mt-20 md:py-20">
      <div>
        <HorizontalStory
          items={CHAPTERS.map((n) => ({ id: `chapter-${n}`, label: labels[n] }))}
          fil={fil}
          header={
            // Compact heading (one line on desktop) so the pinned stage fits one screen.
            <div className="container-page text-center">
              <EyebrowNum dark className="justify-center">
                {story.kicker}
              </EyebrowNum>
              <h2 id="home-story" className="mt-2 text-[clamp(1.75rem,1.1rem_+_1.6vw,2.5rem)] font-extrabold leading-[1.1] tracking-[-0.03em] text-balance text-white">
                <SplitWords text={story.title} accent={story.accent} accentStyle="mark" />
              </h2>
            </div>
          }
        >
          {CHAPTERS.map((n) => (
            <article key={n} id={`chapter-${n}`} aria-labelledby={`chapter-${n}-title`} className="hs-panel">
              <div className="hs-inner">
                <div className="hs-body">
                  <div className="relative mx-auto grid w-full max-w-[78rem] items-center gap-8 px-5 py-6 md:grid-cols-2 md:gap-12 md:px-8 md:py-6">
                    {content[n]}
                    <div className="relative aspect-[4/3] max-h-[min(28rem,calc(100dvh-23rem))] w-full overflow-hidden rounded-[22px] shadow-lift">
                      <ChapterPlate n={n} t={t} plateLogos={plateLogos} photos={photos} />
                    </div>
                  </div>
                </div>
                <StoryBand tone={bands[n].tone} items={bands[n].items} />
              </div>
            </article>
          ))}
        </HorizontalStory>
      </div>
    </section>
  );
}
