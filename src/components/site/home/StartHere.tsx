import type { CSSProperties, ReactNode } from "react";
import { sectionText } from "@/lib/pageText";
import Link from "next/link";
import { Icon, IconTile } from "@/components/site/Icon";
import { CopyNumber } from "@/components/site/motion/CopyNumber";
import { PhonePill } from "@/components/site/Links";
import type { Dict } from "@/lib/i18n";
import type { HmoPartner, Phone } from "@/lib/types";
import { HmoChecker } from "./HmoChecker";

/** Stagger for `.reveal.pop` (`--reveal-delay`). */
const rd = (ms: number) => ({ ["--reveal-delay" as string]: `${ms}ms` }) as CSSProperties;

/** Task links share the design-system card behaviour (sky border, lift, icon tile fill, arrow nudge). */
const taskCls =
  "ds-card lift group relative flex min-h-16 w-full items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 text-left shadow-soft xl:min-h-[9.5rem] xl:flex-col xl:items-start xl:gap-4 xl:p-5";

/** Answer cards: tinted panels with an icon tile header. */
const answerCls = "min-w-0 rounded-feature border border-line bg-cloud p-5 md:p-6";

/** Inside of a task link / button: icon tile, title + sub line, arrow.
 *  At xl (six columns) the tile stacks vertically and the arrow moves to the top-right corner. */
function TaskBody({ icon, title, sub }: { icon: ReactNode; title: string; sub: string }) {
  return (
    <>
      {icon}
      <span className="min-w-0 flex-1 xl:w-full xl:flex-none xl:pr-2">
        <span className="block font-bold leading-snug text-ink">{title}</span>
        <span className="hidden text-[0.9375rem] leading-snug text-muted sm:block">{sub}</span>
      </span>
      <span
        aria-hidden="true"
        className="grid size-9 shrink-0 place-items-center rounded-full bg-mist text-blue transition-colors group-hover:bg-action group-hover:text-white group-focus-visible:bg-action group-focus-visible:text-white xl:absolute xl:right-4 xl:top-5"
      >
        <Icon name="arrow" size={16} className="arrow-nudge" />
      </span>
    </>
  );
}

function AnswerHead({ icon, tone, title }: { icon: string; tone?: "teal" | "er"; title: string }) {
  return (
    <div className="flex items-center gap-3">
      <IconTile name={icon} size="sm" tone={tone} />
      <h3 className="text-lg font-extrabold leading-snug tracking-[-0.01em] text-ink">{title}</h3>
    </div>
  );
}

/**
 * "Start here" answer fold (spec 7.1). A panel that overlaps the bottom of the hero and
 * answers the first questions with real controls: who to call (ER number, Call + Copy)
 * and whether we take your HMO (checker), then five one-tap task links.
 *
 * The CALL card has no entrance animation (the ER number is always instantly there);
 * the other cards and task links pop in with the kit's `.reveal.pop`.
 * No resting underlines: stand-alone links carry an arrow, numbers sit in phone pills.
 */
export function StartHere({
  fil,
  t,
  er,
  clinic,
  payerOptions,
  level2,
  pt,
}: {
  fil: boolean;
  t: Dict;
  er: Phone;
  clinic: Phone;
  payerOptions: { id: string; name: string; kind: HmoPartner["kind"]; note?: string; noteFil?: string }[];
  /** PhilHealth Level 2 accreditation is current (page.tsx). */
  level2: boolean;
  /** Editable heading words (Website content > Page text > Home). */
  pt: Record<string, string>;
}) {
  const start = sectionText(pt, "start");
  const startWords = start.title.split(" ");
  const startCut = startWords.length - start.accent;
  const tasks: { href: string; icon: string; text: readonly string[] }[] = [
    { href: "/doctors", icon: "stethoscope", text: t.tiles.doctor },
    { href: "/appointment", icon: "calendar", text: t.tiles.appointment },
    {
      href: "/services",
      icon: "heart-pulse",
      text: fil ? ["Mga serbisyo", "ER, laboratoryo, imaging at iba pa"] : ["Our services", "ER, laboratory, imaging and more"],
    },
    {
      href: "/conditions",
      icon: "search",
      // Word joiners keep "A–Z" together (it never breaks after the dash).
      text: fil ? ["Mga sakit A⁠–⁠Z", "Karaniwang sakit sa simpleng salita"] : ["Conditions A⁠–⁠Z", "Common illnesses in plain words"],
    },
    { href: "/patient-guide", icon: "clipboard", text: t.tiles.guide },
  ];

  return (
    <section aria-labelledby="home-start" className="relative z-10 -mt-20 lg:-mt-24">
      <div className="container-page">
        <div className="ring-grad rounded-panel p-5 shadow-float sm:p-7 md:p-9">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
            <div className="min-w-0">
              <p className="eyebrow-num">{start.kicker}</p>
              <h2 id="home-start" className="mt-2 text-[clamp(1.625rem,1.2rem+1.4vw,2.25rem)] font-extrabold leading-[1.1] tracking-[-0.03em] text-balance text-ink">
                {startWords.slice(0, startCut).join(" ")}{" "}
                {start.accent > 0 ? <span className="accent-grad">{startWords.slice(startCut).join(" ")}</span> : null}
              </h2>
            </div>
            <p className="text-base text-muted">{start.lead}</p>
          </div>

          {/* ---------- Answer cards ---------- */}
          <div className="mt-7 grid gap-4 md:grid-cols-2">
            {/* CALL: no entrance animation, ever. */}
            <div className={answerCls}>
              <AnswerHead icon="siren" tone="er" title={fil ? "Sino ang tatawagan?" : "Who do I call?"} />
              <a href={`tel:${er.tel}`} className="relative mt-4 block w-fit after:absolute after:inset-x-0 after:-inset-y-2 text-[clamp(1.75rem,1.05rem_+_1.8vw,2.25rem)] font-extrabold leading-none tabular-nums tracking-[-0.01em] text-ink hover:text-blue">
                {er.display}
              </a>
              <p className="mt-1.5 text-muted">{fil ? (er.labelFil ?? er.label) : er.label}</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <a href={`tel:${er.tel}`} className="btn btn-er w-full sm:w-auto">
                  <Icon name="phone" size={18} />
                  {t.callEr}
                </a>
                <CopyNumber value={er.display} fil={fil} className="w-full !whitespace-normal sm:w-auto" />
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line pt-4">
                <span className="text-base text-muted">{fil ? "Appointment sa klinika" : "Clinic appointments"}</span>
                <PhonePill tel={clinic.tel} display={clinic.display} />
              </div>
            </div>

            {/* HMO */}
            <div className={`reveal pop ${answerCls}`} style={rd(60)}>
              <AnswerHead icon="shield" title={fil ? "Tinatanggap ba ang HMO ko?" : "Do you take my HMO?"} />
              <HmoChecker fil={fil} options={payerOptions} er={{ display: er.display, tel: er.tel }} level2={level2} />
            </div>
          </div>

          {/* ---------- Task links ---------- */}
          <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {tasks.map((task, k) => (
              <li key={task.href} className="reveal pop flex" style={rd(150 + k * 55)}>
                <Link href={task.href} className={taskCls}>
                  <TaskBody icon={<IconTile name={task.icon} size="sm" />} title={task.text[0]} sub={task.text[1]} />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
