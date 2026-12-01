import { Icon } from "@/components/site/Icon";
import { DAY_LABELS } from "@/lib/doctors";
import { DAY_ORDER, time12 } from "@/lib/format";
import type { Day, Doctor } from "@/lib/types";

/**
 * Seven-day visual summary of a clinic schedule (Mon–Sun pills). Clinic days are filled teal with
 * their hours (hours from 1024px; a check below), today gets an amber ring and the word "Today",
 * off days are muted. Purely visual: aria-hidden with nothing focusable. The schedule table that
 * follows it is the accessible source.
 */
export function WeekStrip({ schedule, today, fil }: { schedule: Doctor["schedule"]; today: Day; fil: boolean }) {
  const todayWord = fil ? "Ngayon" : "Today";
  return (
    <div aria-hidden="true">
      <ol className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {DAY_ORDER.map((day) => {
          const slot = schedule.find((s) => s.day === day);
          const isToday = day === today;
          return (
            <li key={day} className="flex min-w-0 flex-col items-center gap-1.5">
              <span
                className={`flex min-h-[4.75rem] w-full flex-col items-center justify-center gap-1 rounded-2xl px-0.5 py-2 text-center lg:min-h-[6rem] ${
                  slot ? "bg-action text-white shadow-soft" : "border border-dashed border-line bg-mist text-muted"
                } ${isToday ? "ring-[3px] ring-amber ring-offset-2 ring-offset-surface" : ""}`}
              >
                <span className="text-[0.9375rem] font-extrabold">{fil ? DAY_LABELS[day].filShort : DAY_LABELS[day].enShort}</span>
                {slot ? (
                  <>
                    <Icon name="check" size={18} strokeWidth={2.4} className="lg:hidden" />
                    <span className="hidden text-[0.8125rem] font-semibold leading-tight tabular-nums lg:block">
                      {time12(slot.start)}
                      <br />
                      {time12(slot.end)}
                    </span>
                  </>
                ) : (
                  <Icon name="minus" size={18} />
                )}
              </span>
              <span className={`h-5 text-[0.8125rem] font-bold uppercase tracking-[0.06em] ${isToday ? "text-blue" : "invisible"}`}>
                <span className="max-sm:hidden">{todayWord}</span>
                <span className="inline-block h-2 w-2 rounded-full bg-amber sm:hidden" />
              </span>
            </li>
          );
        })}
      </ol>
      <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-[0.9375rem] text-muted">
        <li className="inline-flex items-center gap-2">
          <span className="inline-block h-4 w-4 rounded-md bg-action" /> {fil ? "May clinic" : "Clinic day"}
        </li>
        <li className="inline-flex items-center gap-2">
          <span className="inline-block h-4 w-4 rounded-md border border-dashed border-line bg-mist" /> {fil ? "Walang clinic" : "No clinic"}
        </li>
        <li className="inline-flex items-center gap-2">
          <span className="inline-block h-4 w-4 rounded-md ring-[3px] ring-amber ring-inset" /> {todayWord}
        </li>
      </ul>
    </div>
  );
}
