import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { DoctorPortrait, SampleNote } from "@/components/site/Blocks";
import { CubeIcon } from "@/components/site/HeroBits";
import { Icon } from "@/components/site/Icon";
import { Magnetic } from "@/components/site/motion/Magnetic";
import { EyebrowNum, SectionTitle, SplitWords } from "@/components/site/motion/SectionTitle";
import { TourButton } from "@/components/site/motion/TourButton";
import { doctorSlug } from "@/lib/doctors";
import { scheduleLines } from "@/lib/format";
import type { Dict } from "@/lib/i18n";
import { DOCTOR_PHOTO_NOTE } from "@/lib/media";
import type { Accreditation, Day, Department, Doctor, HmoPartner, Phone, VerifiedFact } from "@/lib/types";
import { ArrowLink, PhonePill } from "@/components/site/Links";
import { ChapterPlate } from "./ChapterPlates";
import { StoryScroller } from "./StoryScroller";
import { deptName } from "@/lib/deptNames";

/**
 * Home section 3: "What happens when you come to MMCC". Four numbered chapters scroll past a
 * sticky visual stage (pinned layout: >= 1024px wide and >= 680px tall). Ordinary vertical
 * scroll only. The articles carry every piece of information; the stage is aria-hidden and
 * the chapter dock is a real nav outside it. Below the pinned layout each chapter is a card
 * with its own inline plate.
 */

export type StoryChaptersProps = {
  fil: boolean;
  t: Dict;
  er: Phone;
  clinic: Phone;
  onToday: Doctor[];
  today: Day;
  departments: Department[];
  cacFact?: VerifiedFact;
  accreditations: Accreditation[];
  plateLogos: HmoPartner[];
};

type N = 1 | 2 | 3 | 4;
const CHAPTERS: N[] = [1, 2, 3, 4];

const GLOW: Record<N, string> = {
  1: "rgb(196 43 52 / .55)",
  2: "rgb(66 158 189 / .5)",
  3: "rgb(159 231 245 / .35)",
  4: "rgb(247 173 25 / .4)",
};

const pad = (n: number) => String(n).padStart(2, "0");

/** Buttons wrap instead of overflowing a 360px phone (`.btn` is nowrap by default). */
const BTN_WRAP = "whitespace-normal text-center";
const ACTIONS = "mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center";
const BODY = "mt-4 text-lg leading-relaxed text-white/85";

/** Dock links: equal-width pills with the label centred (pinned stage dock and the phone/tablet row). */
const DOCK_LINK = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 text-center text-sm font-bold whitespace-nowrap";

/**
 * Only the eyebrow and heading reveal on scroll. The chapter body (ER number, Call ER,
 * links, buttons) is outside `.reveal`, so it is never hidden or faded, and a keyboard
 * user who tabs into it always sees the focus ring.
 */
function Chapter({ n, label, title, accent, children }: { n: N; label: ReactNode; title: string; accent: number; children: ReactNode }) {
  return (
    <div className="mt-5 md:mt-0">
      <div className="reveal">
        <EyebrowNum dark index={pad(n)}>
          {label}
        </EyebrowNum>
        <h3
          id={`chapter-${n}-title`}
          className="mask-lines mt-3 text-[clamp(1.75rem,1.05rem_+_2.52vw,3.25rem)] font-extrabold leading-[1.02] tracking-[-0.035em] text-balance text-white"
        >
          <SplitWords text={title} accent={accent} accentStyle="mark" />
        </h3>
      </div>
      {children}
    </div>
  );
}

export function StoryChapters({ fil, t, er, clinic, onToday, today, departments, cacFact, accreditations, plateLogos }: StoryChaptersProps) {
  const plateProps = { fil, t, onToday, today, accreditations, plateLogos };
  const shown = onToday.slice(0, 3);
  const anySample = onToday.some((d) => d.sample);
  const dateFmt = new Intl.DateTimeFormat(fil ? "fil-PH" : "en-PH", { day: "numeric", month: "long", year: "numeric" });

  const dockLabels: Record<N, string> = fil
    ? { 1: "Emergency", 2: "Doktor", 3: "Test", 4: "HMO" }
    : { 1: "Emergency", 2: "Doctors", 3: "Tests", 4: "HMO" };

  const payPoints = [
    { icon: "shield", title: fil ? "HMO department" : "HMO department", body: fil ? "Tutulungan kayo sa letter of authorization at coverage." : "We request your letter of authorization and keep your HMO updated." },
    { icon: "wallet", title: fil ? "Cashier 24 oras" : "24-hour cashier", body: fil ? "Cash, card at e-wallet." : "Cash, debit and credit cards, and e-wallets." },
    { icon: "receipt", title: fil ? "Malinaw na bill" : "Itemised bills", body: fil ? "Ipapaliwanag ang bawat singil bago umuwi." : "Every charge explained before you go home." },
    { icon: "percent", title: fil ? "Senior at PWD" : "Senior and PWD discounts", body: fil ? "Ipakita lang ang inyong ID." : "Applied when you show your ID." },
  ];

  const content: Record<N, ReactNode> = {
    1: (
      <Chapter n={1} label={fil ? "Emergency, bukas 24/7" : "Emergency, 24/7"} title={fil ? "Dumiretso, kahit anong oras." : "Come straight in, any hour."} accent={2}>
        <p className={BODY}>{t.hero.erBody}</p>
        <p className="mt-4 text-[clamp(2rem,1.2rem_+_2.4vw,3rem)] font-extrabold leading-none tabular-nums text-white">{er.display}</p>
        <div className={ACTIONS}>
          {/* Call ER: never magnetic, never animated. White ring gives the red edge contrast on navy. */}
          <a href={`tel:${er.tel}`} className={`btn btn-er ring-2 ring-white ${BTN_WRAP}`}>
            <Icon name="phone" size={18} /> {t.callEr}
          </a>
          <TourButton stop={1} className={`btn btn-glass ${BTN_WRAP}`}>
            <CubeIcon size={18} /> {fil ? "Tingnan ang pasukan ng ER sa 3D tour" : "See the ER entrance in the 3D tour"}
          </TourButton>
        </div>
      </Chapter>
    ),
    2: (
      <Chapter n={2} label={fil ? "Mga doktor at klinika" : "Doctors and clinics"} title={fil ? "Magpatingin sa espesyalista nang hindi tumatawid ng dagat." : "See a specialist without crossing the sea."} accent={3}>
        <p className="mt-5 font-bold text-aqua">{fil ? "May clinic ngayon" : "In clinic today"}</p>
        {/* Pinned desktop (with JS): the stage card beside this text already shows these doctors, so
            the list is left out here and one summary line plus the "see everyone" link stand in for
            it. Everywhere else (phones, tablets, no JS) the list shows as usual. */}
        {shown.length > 0 ? (
          <p className={`${BODY} hidden pinned:[.js_&]:block`}>
            {fil
              ? `${onToday.length} doktor ang may clinic ngayon.`
              : `${onToday.length} ${onToday.length === 1 ? "doctor is" : "doctors are"} in clinic today.`}
          </p>
        ) : null}
        {shown.length > 0 ? (
          <ul className="mt-3 space-y-3 pinned:[.js_&]:hidden">
            {shown.map((d) => {
              const hours = scheduleLines(d.schedule.filter((x) => x.day === today))[0]?.hours;
              return (
                <li key={d.id} className="flex items-center gap-3">
                  <DoctorPortrait doctor={d} shape="circle" size={48} className="ring-white/25" />
                  <div className="min-w-0">
                    <Link href={`/doctors/${doctorSlug(d)}`} className="relative inline-block py-0.5 font-bold text-white after:absolute after:inset-x-0 after:-inset-y-2 underline-offset-4 hover:text-aqua hover:underline">
                      {d.name}
                    </Link>
                    <p className="text-[0.9375rem] leading-snug text-white/85">
                      {fil && d.specialtyFil ? d.specialtyFil : d.specialty}
                      {hours ? (
                        <>
                          {" · "}
                          <span className="whitespace-nowrap tabular-nums">{hours}</span>
                        </>
                      ) : null}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className={BODY}>{t.home.noneToday}</p>
        )}
        {onToday.length > 3 || shown.length > 0 ? (
          <p className={onToday.length > 3 ? "mt-3" : "mt-3 hidden pinned:[.js_&]:block"}>
            {/* /doctors opens with today's day filter applied (?day=). */}
            <ArrowLink href={`/doctors?day=${today}`} dark>
              {fil ? "Tingnan lahat ng may clinic ngayon" : "See everyone in clinic today"}
            </ArrowLink>
          </p>
        ) : null}
        <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-white/85">
          <span>{fil ? "Appointment sa klinika" : "Clinic appointments"}</span>
          <PhonePill tel={clinic.tel} display={clinic.display} dark />
        </p>
        <div className={ACTIONS}>
          <Magnetic className="w-full sm:w-auto">
            <Link href="/doctors" className={`btn btn-light w-full sm:w-auto ${BTN_WRAP}`}>
              {t.findDoctor}
            </Link>
          </Magnetic>
          <Magnetic className="w-full sm:w-auto">
            <Link href="/appointment" className={`btn btn-glass w-full sm:w-auto ${BTN_WRAP}`}>
              {t.requestAppointment}
            </Link>
          </Magnetic>
        </div>
        {anySample ? (
          <p className="mt-4 flex items-start gap-2 text-base text-white/80">
            <Icon name="info" size={18} className="mt-0.5 shrink-0" />
            <span>{fil ? DOCTOR_PHOTO_NOTE.fil : DOCTOR_PHOTO_NOTE.en}</span>
          </p>
        ) : null}
      </Chapter>
    ),
    3: (
      <Chapter n={3} label={fil ? "Mga test at departamento" : "Tests and departments"} title={fil ? "Ang inyong mga test, sa iisang gusali." : "Your tests, in the same building."} accent={fil ? 2 : 3}>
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
        <p className="mt-4">
          <SampleNote>{fil ? "Halimbawang nilalaman ang detalye ng mga departamento" : "Department details are sample content for this preview"}</SampleNote>
        </p>
        <div className={ACTIONS}>
          <Link href="/services" className={`btn btn-light ${BTN_WRAP}`}>
            {fil ? "Lahat ng serbisyo" : "All services"}
          </Link>
        </div>
      </Chapter>
    ),
    4: (
      <Chapter n={4} label={fil ? "HMO at PhilHealth" : "HMO and PhilHealth"} title={fil ? "Dalhin ang inyong card. Ang HMO department na ang bahala sa papeles." : "Bring your card. Our HMO department does the paperwork."} accent={fil ? 3 : 4}>
        {accreditations.length > 0 ? (
          <ul className="mt-5 flex flex-wrap gap-2">
            {accreditations.map((a) => (
              <li key={a.id} className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-2xl bg-white/10 px-3 py-1.5 text-white ring-1 ring-white/25">
                <Icon name="shield" size={18} className="shrink-0 text-aqua" />
                <span>
                  {fil ? a.name.fil : a.name.en}
                  {a.validUntil ? (
                    <span className="text-white/85">
                      {" "}
                      {fil ? "· may bisa hanggang" : "· valid until"} {dateFmt.format(new Date(`${a.validUntil}T00:00:00+08:00`))}
                    </span>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        ) : null}
        <ul className="mt-5 grid gap-3 sm:grid-cols-2 md:grid-cols-1 xl:grid-cols-2 pinned:grid-cols-1">
          {payPoints.map((p) => (
            <li key={p.icon} className="flex gap-3 rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10">
              <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/10 text-aqua">
                <Icon name={p.icon} size={20} />
              </span>
              <div className="min-w-0">
                <p className="font-bold text-white">{p.title}</p>
                <p className="mt-0.5 text-[0.9375rem] leading-snug text-white/85">{p.body}</p>
              </div>
            </li>
          ))}
        </ul>
        {/* Cashier hours, ways to pay, itemised bills and discounts come from sample seed content. */}
        <p className="mt-4">
          <SampleNote>{fil ? "Halimbawang nilalaman ang detalye ng pagbabayad" : "Payment details are sample content for this preview"}</SampleNote>
        </p>
        <div className={ACTIONS}>
          <a href="#hmo-partners" className={`btn btn-light ${BTN_WRAP}`}>
            {fil ? "Tingnan ang mga tinatanggap na HMO" : "See accepted HMOs"}
          </a>
        </div>
      </Chapter>
    ),
  };

  return (
    <section aria-labelledby="home-story" className="story surface-deep on-dark border-y border-white/10 py-20 md:py-28">
      <div className="container-page">
        <SectionTitle
          id="home-story"
          dark
          size="lg"
          kicker={fil ? "Ang inyong pagbisita, hakbang-hakbang" : "Your visit, step by step"}
          title={fil ? "Ano ang aasahan pagpunta ninyo sa MMCC" : "What happens when you come to MMCC"}
          accent={1}
          accentStyle="mark"
          lead={fil ? "Mula emergency room hanggang sa bayarin, ito ang maaasahan ninyo." : "From the emergency room to your bill, here is what to expect."}
        />

        {/* `story-grid`: without JS the kit CSS drops the two-column layout, and every `js-only`
            piece (rail, stage, dock) is hidden, so no-JS visitors get the stacked cards with inline plates. */}
        <StoryScroller className="story-grid mt-10 md:mt-14 pinned:mt-16 pinned:grid pinned:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] pinned:gap-16">
          {/* Phones and tablets (below the pinned layout): the same four chapter links as one centred
              row of equal pills, so visitors can jump straight to Emergency, Doctors, Tests or HMO.
              StoryScroller marks the current one (data-dock), exactly like the pinned dock. */}
          <nav aria-label={fil ? "Mga kabanata" : "Chapters"} className="story-dock mb-6 flex justify-center pinned:hidden">
            <ul className="grid w-full max-w-xl grid-cols-2 gap-1 rounded-[1.75rem] bg-white/[0.06] p-1.5 ring-1 ring-white/15 sm:grid-cols-4 sm:rounded-full">
              {CHAPTERS.map((n) => (
                <li key={n} className="flex">
                  <a href={`#chapter-${n}`} data-dock={n} aria-current={n === 1 ? "true" : undefined} className={`${DOCK_LINK} w-full`}>
                    <span className="dock-num tabular-nums">{pad(n)}</span>
                    {dockLabels[n]}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {/* Chapter dock, first in the DOM so keyboard and screen-reader users reach the jump links
              before the chapters. Grid-placed in the stage column with its own sticky box, which
              tracks the stage's sticky box exactly (same cell, same top and height). */}
          <div className="js-only pointer-events-none relative z-10 hidden pinned:col-start-2 pinned:row-start-1 pinned:block">
            <div className="sticky top-24 h-[min(calc(100dvh-120px),760px)]">
              {/* Centred under the plate (the plate spans left-10 to the right edge of this column):
                  four equal-width pills, labels centred in each. No play/pause control: nothing here
                  moves on its own, the plates only change as the visitor scrolls.
                  The current chapter is a filled aqua pill, never an underline. */}
              <div className="absolute right-0 bottom-4 left-10 flex justify-center">
                <nav
                  aria-label={fil ? "Mga kabanata" : "Chapters"}
                  className="story-dock pointer-events-auto rounded-full bg-navy/85 p-1.5 shadow-lift ring-1 ring-white/15 backdrop-blur-md"
                >
                  <ul className="grid auto-cols-fr grid-flow-col gap-1">
                    {CHAPTERS.map((n) => (
                      <li key={n} className="flex">
                        <a href={`#chapter-${n}`} data-dock={n} aria-current={n === 1 ? "true" : undefined} className={`${DOCK_LINK} w-full`}>
                          <span className="dock-num tabular-nums">{pad(n)}</span>
                          {dockLabels[n]}
                        </a>
                      </li>
                    ))}
                  </ul>
                </nav>
              </div>
            </div>
          </div>

          {/* Chapters (left column when pinned; stacked cards below). */}
          <div className="relative pinned:col-start-1 pinned:row-start-1 pinned:pl-8">
            <div className="js-only story-rail absolute top-0 bottom-0 left-0 hidden w-0.5 bg-white/15 pinned:block" aria-hidden="true">
              <div className="story-rail-fill h-full w-full" />
            </div>
            <div className="space-y-6 pinned:space-y-0">
              {CHAPTERS.map((n) => (
                <article
                  key={n}
                  id={`chapter-${n}`}
                  data-chapter={n}
                  aria-labelledby={`chapter-${n}-title`}
                  // Chapter 01 holds Call ER: no scroll-linked depth fade on it, ever.
                  className={`${n === 1 ? "" : "depth-in "}scroll-mt-28 rounded-[28px] border border-white/10 bg-white/[0.04] p-5 md:grid md:grid-cols-2 md:items-center md:gap-8 md:p-8 pinned:flex pinned:min-h-[max(32rem,72vh)] pinned:flex-col pinned:justify-center pinned:rounded-none pinned:border-0 pinned:bg-transparent pinned:px-0 pinned:py-12`}
                >
                  {/* Hidden at the pinned layout by the kit CSS, only when JS runs (the stage replaces it). */}
                  <div className={`chapter-plate relative aspect-[4/3] overflow-hidden rounded-[22px] md:self-start ${n % 2 === 0 ? "md:order-2" : ""}`}>
                    <ChapterPlate n={n} variant="inline" {...plateProps} />
                  </div>
                  {content[n]}
                </article>
              ))}
            </div>
          </div>

          {/* Sticky stage (pinned layout with JS only). */}
          <div className="js-only hidden pinned:col-start-2 pinned:row-start-1 pinned:block">
            <div className="sticky top-24 h-[min(calc(100dvh-120px),760px)]">
              <div className="story-stage relative h-full" aria-hidden="true">
                {CHAPTERS.map((n) => (
                  <span key={`num-${n}`} className="story-num outline-num absolute -top-4 -left-6 text-[clamp(8rem,16vw,15rem)]" data-num={n} data-state={n === 1 ? "current" : "future"}>
                    {pad(n)}
                  </span>
                ))}
                {CHAPTERS.map((n) => (
                  <div key={`plate-${n}`} className="story-plate top-14 bottom-20 left-10 bg-navy-soft" data-plate={n} data-state={n === 1 ? "current" : "future"}>
                    <div className="story-glow" style={{ "--glow": GLOW[n] } as CSSProperties} />
                    <ChapterPlate n={n} variant="stage" {...plateProps} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </StoryScroller>
      </div>
    </section>
  );
}
