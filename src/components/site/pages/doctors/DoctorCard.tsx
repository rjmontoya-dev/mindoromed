import Link from "next/link";
import type { CSSProperties } from "react";
import { DoctorPortrait } from "@/components/site/Blocks";
import { Icon } from "@/components/site/Icon";
import { DAY_LABELS, doctorSlug } from "@/lib/doctors";
import type { Doctor } from "@/lib/types";
import { HmoLogoRow, type HmoLogo } from "./HmoLogoRow";

export type { HmoLogo };

/** How many logos fit the card strip before "+N". */
const MAX_LOGOS = 4;

/**
 * Portrait card for one doctor (directory grid and "other doctors" rows). No hooks, so it renders
 * in server pages and inside the client directory alike.
 * - layout "auto": compact row on phones (96px thumbnail beside the text), portrait card from 640px.
 * - layout "stack": always a portrait card (horizontal scroll rows).
 * The name is the card's one link (stretched over the card); the portrait is decorative (alt="").
 * Clinic days only (no "today" and no room: both change too often to keep current). Doctors who
 * accept HMO show the accepted payers' logos instead of a text badge.
 */
export function DoctorCard({
  doctor: d,
  fil,
  department,
  hmoLogos = [],
  headingLevel = 3,
  layout = "auto",
  revealIndex,
  sizes,
}: {
  doctor: Doctor;
  fil: boolean;
  department?: string;
  /** Accepted payers' logos, shown when the doctor accepts HMO. */
  hmoLogos?: HmoLogo[];
  headingLevel?: 2 | 3 | 4;
  layout?: "auto" | "stack";
  revealIndex?: number;
  sizes?: string;
}) {
  const H = `h${headingLevel}` as "h2" | "h3" | "h4";
  const stack = layout === "stack";
  const specialty = fil && d.specialtyFil ? d.specialtyFil : d.specialty;
  const dayShort = (day: Doctor["schedule"][number]["day"]) => (fil ? DAY_LABELS[day].filShort : DAY_LABELS[day].enShort);
  const days = d.schedule.map((s) => dayShort(s.day)).join(", ");
  const style = revealIndex === undefined ? undefined : ({ "--reveal-delay": `${Math.min(revealIndex * 60, 300)}ms` } as CSSProperties);

  return (
    <article
      className={`ds-card lift group relative flex h-full w-full min-w-0 rounded-feature border border-line bg-surface shadow-soft ${
        stack ? "flex-col p-2.5" : "flex-row items-start gap-4 p-3 sm:flex-col sm:items-stretch sm:gap-0 sm:p-2.5"
      } ${revealIndex === undefined ? "" : "reveal pop"}`}
      style={style}
    >
      <div className={stack ? "w-full" : "w-24 shrink-0 sm:w-full"}>
        <DoctorPortrait
          doctor={d}
          shape="arch"
          className="aspect-[4/5]"
          sizes={sizes ?? (stack ? "17rem" : "(min-width: 1280px) 17rem, (min-width: 1024px) 30vw, (min-width: 640px) 45vw, 6rem")}
        />
      </div>

      <div className={`flex min-w-0 flex-1 flex-col ${stack ? "px-2.5 pb-2.5 pt-5" : "sm:px-2.5 sm:pb-2.5 sm:pt-5"}`}>
        <p className="text-[0.9375rem] font-bold leading-snug text-blue">{specialty}</p>
        <H className="title-sm mt-1 text-ink [overflow-wrap:anywhere] group-hover:text-blue">
          <Link href={`/doctors/${doctorSlug(d)}`} className="stretched-link focus-visible:outline-offset-4">
            {d.name}
          </Link>
        </H>
        {department ? <p className="mt-1 text-[0.9375rem] leading-snug text-muted">{department}</p> : null}

        <p className="mt-3 flex items-start gap-2 text-[0.9375rem] leading-snug text-muted">
          <Icon name="calendar" size={16} className="mt-0.5 shrink-0 text-gold-deep" />
          <span>
            <span className="visually-hidden">{fil ? "Araw ng clinic: " : "Clinic days: "}</span>
            {days || (fil ? "Tumawag para sa iskedyul" : "Call for the schedule")}
          </span>
        </p>

        {d.acceptsHmo && hmoLogos.length ? (
          <HmoLogoRow logos={hmoLogos} fil={fil} max={MAX_LOGOS} className="mt-3" />
        ) : d.acceptsHmo ? (
          <p className="mt-3 flex items-center gap-2 text-[0.9375rem] font-semibold text-ink">
            <Icon name="card" size={16} className="shrink-0 text-gold-deep" />
            {fil ? "Tumatanggap ng HMO" : "Accepts HMO"}
          </p>
        ) : null}

        <span aria-hidden="true" className={`mt-auto items-center justify-between gap-3 pt-5 font-bold text-blue ${stack ? "flex" : "hidden sm:flex"}`}>
          {fil ? "Tingnan ang profile" : "View profile"}
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-amber text-navy transition-colors group-hover:bg-navy group-hover:text-white">
            <Icon name="arrow" size={18} className="arrow-nudge" />
          </span>
        </span>
      </div>
    </article>
  );
}
