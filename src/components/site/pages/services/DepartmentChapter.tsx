import Link from "next/link";
import { ChipLink, DoctorPortrait, KeyFacts, MediaFrame, type FrameShape } from "@/components/site/Blocks";
import { DotField } from "@/components/site/Decor";
import { Icon, IconTile } from "@/components/site/Icon";
import { SectionTitle } from "@/components/site/motion/SectionTitle";
import type { Condition } from "@/lib/conditions";
import { itemPhoto } from "@/lib/pageImages";
import type { Department, Doctor, Phone } from "@/lib/types";
import { Checklist, MiniHeading } from "./bits";
import { tr } from "./fil";
import { LINK_HOVER } from "@/components/site/Links";

const SHAPES: FrameShape[] = ["notch", "arch", "squircle"];
const DECOR: ("dot" | "ring" | "grid")[][] = [["ring"], ["grid", "dot"], ["dot"]];

/**
 * One department = one chapter: a shaped photo and the text column, alternating sides on
 * desktop (photo first on phones, kept short). Emergency is the page's navy chapter and carries
 * the Call ER button, which sits outside every reveal (never faded). Tones alternate surface /
 * cloud for the rest. The section id is the department slug (jump chips and other pages link
 * to /departments#<slug>).
 */
export function DepartmentChapter({
  dept,
  index,
  fil,
  doctors,
  conds,
  er,
  tone,
}: {
  dept: Department;
  index: number;
  fil: boolean;
  doctors: Doctor[];
  conds: Condition[];
  er: Pick<Phone, "display" | "tel">;
  tone: "navy" | "surface" | "cloud";
}) {
  const dark = tone === "navy";
  const isEr = dept.id === "dep-er" || dept.slug === "emergency";
  const num = String(index + 1).padStart(2, "0");
  const name = tr(dept.name, fil);
  const titleId = `${dept.slug}-title`;
  const shape = SHAPES[index % SHAPES.length];
  const flip = index % 2 === 1;
  const words = name.split(/\s+/).length;
  const shownConds = conds.slice(0, 6);
  const stack = doctors.slice(0, 4);
  const more = doctors.length - stack.length;
  const docNames = doctors.slice(0, 2).map((d) => d.name);

  return (
    <section
      id={dept.slug}
      aria-labelledby={titleId}
      className={`relative isolate scroll-mt-28 overflow-x-clip section-pad lg:scroll-mt-40 ${
        dark ? "navy-band on-dark" : tone === "cloud" ? "border-y border-line bg-cloud" : "bg-surface"
      }`}
    >
      {/* Dots stay clear of the big number at the top. */}
      {dark ? null : <DotField layout={flip ? "b" : "a"} />}
      <span
        aria-hidden="true"
        className={`outline-word absolute top-6 -z-10 max-md:hidden ${dark ? "opacity-60" : ""} ${flip ? "right-[-0.04em]" : "left-[-0.04em]"}`}
      >
        {num}
      </span>

      {/* Photo aligned with the top of the text (no empty block above it); on tall enough desktop
          screens it stays in view beside the longer text column (sticky under header + bar). */}
      <div className="container-page relative grid items-center gap-10 lg:grid-cols-12 lg:items-start lg:gap-16">
        <div className={`min-w-0 lg:col-span-5 [@media(min-width:1024px)_and_(min-height:820px)]:sticky [@media(min-width:1024px)_and_(min-height:820px)]:top-[9.5rem] ${flip ? "lg:order-2" : ""}`}>
          <MediaFrame
            photo={itemPhoto(dept, fil)}
            shape={shape}
            decorative
            aspect={shape === "arch" ? "aspect-[4/3] lg:aspect-[4/5]" : "aspect-[16/10] sm:aspect-[4/3] lg:aspect-[4/5]"}
            sizes="(min-width: 1248px) 30rem, (min-width: 1024px) 38vw, 100vw"
            decor={DECOR[index % DECOR.length]}
            parallax
            className="max-lg:max-w-2xl"
          />
        </div>

        <div className="min-w-0 lg:col-span-7">
          <div className="flex items-center gap-4">
            <IconTile name={dept.icon} size="lg" tone={isEr ? "er" : dark ? "dark" : "solid"} />
            {isEr ? (
              <span className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-er px-3 py-1 text-[0.9375rem] font-bold text-white">
                <Icon name="clock" size={16} /> {fil ? "Bukas 24 oras" : "Open 24 hours"}
              </span>
            ) : null}
          </div>
          <SectionTitle
            id={titleId}
            index={num}
            kicker={fil ? "Departamento" : "Department"}
            title={name}
            accent={words > 1 ? 1 : 0}
            accentStyle="mark"
            lead={tr(dept.summary, fil)}
            dark={dark}
            className="mt-6"
          />

          <KeyFacts
            className="mt-8"
            items={[
              { icon: "clock", label: fil ? "Oras" : "Hours", value: tr(dept.hours, fil) },
              { icon: "pin", label: fil ? "Lokasyon" : "Where", value: tr(dept.location, fil) },
            ]}
          />

          <div className="mt-8">
            <MiniHeading dark={dark}>{fil ? "Saklaw" : "What we handle"}</MiniHeading>
            <Checklist items={dept.covers.map((c) => tr(c, fil))} dark={dark} cols={2} className="mt-4" />
          </div>

          {shownConds.length ? (
            <div className="mt-8">
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                <MiniHeading dark={dark}>{fil ? "Mga karaniwang kondisyon" : "Common conditions"}</MiniHeading>
                <Link
                  href={`/conditions?department=${dept.slug}#conditions-list`}
                  className={`-mx-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-base font-bold ${LINK_HOVER} ${dark ? "text-aqua" : "text-blue"}`}
                >
                  {fil ? `Lahat (${conds.length})` : `See all ${conds.length}`}
                  <Icon name="arrow" size={16} />
                  <span className="sr-only">
                    : {fil ? "mga kondisyon sa" : "conditions in"} {name}
                  </span>
                </Link>
              </div>
              <ul className="scroll-row mt-3">
                {shownConds.map((c) => (
                  <li key={c.slug}>
                    <ChipLink href={`/conditions/${c.slug}`}>{fil ? c.name.fil : c.name.en}</ChipLink>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {doctors.length ? (
            <div className={`mt-8 flex flex-col gap-4 rounded-2xl p-4 sm:flex-row sm:items-center sm:p-5 ${dark ? "glass-dark" : "border border-line bg-surface shadow-soft"}`}>
              <div className="flex min-w-0 flex-1 items-center gap-4">
                <div aria-hidden="true" className="flex shrink-0 -space-x-3">
                  {stack.map((d) => (
                    <DoctorPortrait key={d.id} doctor={d} shape="circle" size={48} className={`ring-[3px] ${dark ? "!ring-[#053f5c]" : "!ring-surface"}`} />
                  ))}
                  {more > 0 ? (
                    <span className={`grid h-12 w-12 place-items-center rounded-full text-sm font-extrabold ring-[3px] ${dark ? "bg-white text-[#053f5c] ring-[#053f5c]" : "bg-mist text-blue ring-surface"}`}>+{more}</span>
                  ) : null}
                </div>
                <p className={`min-w-0 text-base leading-snug ${dark ? "text-white" : "text-ink"}`}>
                  <strong className="block font-extrabold">
                    {fil ? `${doctors.length} doktor sa ${name}` : `${doctors.length} ${doctors.length === 1 ? "doctor" : "doctors"} in ${name}`}
                  </strong>
                  <span className={dark ? "text-[#bfe3ee]" : "text-muted"}>
                    {docNames.join(", ")}
                    {doctors.length > 2 ? (fil ? ` at ${doctors.length - 2} pa` : ` and ${doctors.length - 2} more`) : ""}
                  </span>
                </p>
              </div>
              <Link href={`/doctors?dept=${dept.id}`} className={`btn group shrink-0 ${dark ? "btn-light" : "btn-ghost"}`}>
                {fil ? "Tingnan ang mga doktor" : "See doctors"} <Icon name="arrow" size={18} className="arrow-nudge" />
                <span className="sr-only">: {name}</span>
              </Link>
            </div>
          ) : null}

          {isEr ? (
            <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-white/15 pt-8">
              <a href={`tel:${er.tel}`} className="btn btn-er">
                <Icon name="phone" size={18} /> {fil ? "Tumawag sa ER" : "Call ER"} <span className="tabular-nums">{er.display}</span>
              </a>
              <Link href="/contact" className="btn btn-glass group">
                <Icon name="route" size={18} /> {fil ? "Paano pumunta" : "How to get here"}
              </Link>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
