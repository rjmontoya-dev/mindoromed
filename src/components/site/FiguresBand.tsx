import { Icon } from "./Icon";
import { CountUp } from "./Motion";
import type { Settings } from "@/lib/types";

/** Filipino labels for the figures in settings.stats (the data holds English only). */
const STAT_FIL: Record<string, string> = {
  "Hours open, every day": "Oras na bukas, araw-araw",
  "Patient beds": "Mga kama para sa pasyente",
  "Doctors and specialists": "Mga doktor at espesyalista",
  "Clinical departments": "Mga klinikal na departamento",
};
const STAT_ICONS = ["clock", "bed", "stethoscope", "cross"];

/**
 * Navy-to-teal figures band, shared by Home and About. Shows only settings.stats;
 * the doctors count comes from the sample doctor list, so it carries a sample tag.
 */
export function FiguresBand({ stats, fil, className = "" }: { stats: Settings["stats"]; fil: boolean; className?: string }) {
  return (
    <ul className={`surface-teal grid grid-cols-2 gap-x-4 gap-y-8 rounded-3xl px-6 py-9 shadow-lift sm:px-10 md:py-11 lg:grid-cols-4 lg:gap-0 ${className}`}>
      {stats.map((stat, i) => {
        const sample = /doctor/i.test(stat.label);
        return (
          <li key={stat.label} className={`flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4 lg:px-6 ${i > 0 ? "lg:border-l lg:border-white/25" : ""}`}>
            <span aria-hidden="true" className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-aqua ring-1 ring-white/35">
              <Icon name={STAT_ICONS[i] ?? "info"} size={26} strokeWidth={1.6} />
            </span>
            <span className="min-w-0">
              <span className="block text-4xl font-extrabold tracking-tight text-white md:text-5xl">
                <CountUp to={stat.value} suffix={stat.suffix} />
              </span>
              <span className="mt-1 block text-base font-semibold leading-snug text-white">{fil ? STAT_FIL[stat.label] ?? stat.label : stat.label}</span>
              {sample ? <span className="sample-tag mt-2">{fil ? "Halimbawa" : "Sample"}</span> : null}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
