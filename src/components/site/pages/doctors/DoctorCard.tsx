import Link from "next/link";
import type { CSSProperties } from "react";
import { Badge, DoctorPortrait } from "@/components/site/Blocks";
import { Icon } from "@/components/site/Icon";
import { DAY_LABELS, doctorSlug } from "@/lib/doctors";
import { time12 } from "@/lib/format";
import type { Doctor } from "@/lib/types";
import type { NextClinic } from "./schedule";

/**
 * Portrait card for one doctor (directory grid and "other doctors" rows). No hooks, so it renders
 * in server pages and inside the client directory alike.
 * - layout "auto": compact row on phones (96px arch thumbnail beside the text), portrait card from 640px.
 * - layout "stack": always a portrait card (horizontal scroll rows).
 * The name is the card's one link (stretched over the card); the portrait is decorative (alt="").
 */
export function DoctorCard({
  doctor: d,
  fil,
  department,
  next,
  scheduleKnown,
  headingLevel = 3,
  layout = "auto",
  revealIndex,
  sizes,
}: {
  doctor: Doctor;
  fil: boolean;
  department?: string;
  /** Today's slot or the next clinic day (from nextClinic()). */
  next: NextClinic | null;
  /** False while "today" is unknown: the card then lists the clinic days instead of the next slot. */
  scheduleKnown: boolean;
  headingLevel?: 2 | 3 | 4;
  layout?: "auto" | "stack";
  revealIndex?: number;
  sizes?: string;
}) {
  const H = `h${headingLevel}` as "h2" | "h3" | "h4";
  const stack = layout === "stack";
  const specialty = fil && d.specialtyFil ? d.specialtyFil : d.specialty;
  const dayName = (day: Doctor["schedule"][number]["day"]) => (fil ? DAY_LABELS[day].fil : DAY_LABELS[day].en);
  const dayShort = (day: Doctor["schedule"][number]["day"]) => (fil ? DAY_LABELS[day].filShort : DAY_LABELS[day].enShort);
  const callForSchedule = fil ? "Tumawag para sa iskedyul" : "Call for the schedule";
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

        <ul className="mt-3 grid gap-1.5 text-[0.9375rem] leading-snug text-muted">
          <li className="flex items-start gap-2">
            <Icon name="clock" size={16} className="mt-0.5 shrink-0 text-blue" />
            {scheduleKnown ? (
              next ? (
                <span>
                  <b className="font-bold text-ink">{next.isToday ? (fil ? "Ngayon" : "Today") : dayName(next.day)}</b> · {time12(next.start)} – {time12(next.end)}
                </span>
              ) : (
                <span>{callForSchedule}</span>
              )
            ) : (
              <span>{d.schedule.map((s) => dayShort(s.day)).join(", ") || callForSchedule}</span>
            )}
          </li>
          <li className="flex items-start gap-2">
            <Icon name="pin" size={16} className="mt-0.5 shrink-0 text-blue" />
            <span>{d.room}</span>
          </li>
        </ul>

        {next?.isToday || d.acceptsHmo ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {next?.isToday ? (
              <Badge tone="ok" icon="check">
                {fil ? "May clinic ngayon" : "In clinic today"}
              </Badge>
            ) : null}
            {d.acceptsHmo ? (
              <Badge tone="teal" icon="card">
                {fil ? "Tumatanggap ng HMO" : "Accepts HMO"}
              </Badge>
            ) : null}
          </div>
        ) : null}

        <span aria-hidden="true" className={`mt-auto items-center justify-between gap-3 pt-5 font-bold text-blue ${stack ? "flex" : "hidden sm:flex"}`}>
          {fil ? "Tingnan ang profile" : "View profile"}
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-mist text-blue transition-colors group-hover:bg-action group-hover:text-white">
            <Icon name="arrow" size={18} className="arrow-nudge" />
          </span>
        </span>
      </div>
    </article>
  );
}
