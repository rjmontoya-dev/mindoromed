import type { CSSProperties } from "react";
import { SampleNote } from "@/components/site/Blocks";
import { Icon, IconTile } from "@/components/site/Icon";
import { SectionTitle } from "@/components/site/motion/SectionTitle";
import type { Dict } from "@/lib/i18n";
import type { HealthPackage, Phone } from "@/lib/types";
import { tr } from "@/components/site/pages/services/fil";

// Section 08: Check-up packages (server component). Sample content: exactly ONE
// SampleNote for the section. Never shows prices; each card asks the clinic line.
// Cards use the design-system card behaviour (ds-card: sky border, lift, icon tile fill).
// Motion: kit `.reveal.pop` stagger (80 ms) and `.lift` hover/focus; static under reduce.

const pad = (n: number) => String(n).padStart(2, "0");

export function PackagesSection({ fil, t, packages, clinic }: { fil: boolean; t: Dict; packages: HealthPackage[]; clinic: Phone }) {
  return (
    <section aria-labelledby="home-packages" className="surface-soft section-pad">
      <div className="container-page">
        <SectionTitle
          id="home-packages"
          index="08"
          kicker={t.home.packagesKicker}
          title={t.home.packagesTitle}
          accent={2}
          layout="split"
          lead={fil ? "Mga package na pinagsama ang konsulta at mga test. Tumawag para sa presyo at iskedyul." : "Consultation and tests bundled into one visit. Call us for rates and schedules."}
          actions={<SampleNote fil={fil} />}
        />

        {packages.length > 1 ? (
          <p aria-hidden="true" className="mt-8 flex items-center gap-1.5 text-sm font-semibold text-muted md:hidden">
            {fil ? "I-swipe para sa iba pa" : "Swipe for more"} <Icon name="arrow" size={14} />
          </p>
        ) : null}
        {/* Phones: a horizontal snap row (the next card peeks in) instead of four tall stacked cards. */}
        <ul className="-mx-5 mt-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-5 px-5 pt-1 pb-3 md:mx-0 md:mt-[clamp(2.5rem,4vw,4rem)] md:grid md:snap-none md:grid-cols-2 md:gap-5 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-4">
          {packages.map((p, i) => (
            <li
              key={p.id}
              className="reveal pop ds-card lift group relative flex w-[85%] min-w-0 shrink-0 snap-start flex-col overflow-hidden rounded-feature border border-line bg-surface p-6 shadow-soft md:w-auto md:p-7"
              style={{ "--reveal-delay": `${i * 80}ms` } as CSSProperties}
            >
              <div className="flex items-start justify-between gap-4">
                <IconTile name={p.icon} />
                <span aria-hidden="true" className="outline-num -mr-1 -mt-1 text-[clamp(3rem,5vw,4rem)]">
                  {pad(i + 1)}
                </span>
              </div>
              <h3 className="title-sm mt-5 text-ink">{p.name}</h3>
              <p className="mt-1 text-base text-muted">{tr(p.forWho, fil)}</p>
              <ul className="mt-5 grid flex-1 content-start gap-2.5 border-t border-line pt-5 text-base text-ink">
                {p.includes.map((x) => (
                  <li key={x} className="flex items-start gap-3">
                    <span aria-hidden="true" className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-mist text-blue">
                      <Icon name="check" size={14} strokeWidth={2.4} />
                    </span>
                    <span className="min-w-0">{tr(x, fil)}</span>
                  </li>
                ))}
              </ul>
              <a href={`tel:${clinic.tel}`} className="btn btn-ghost mt-6 !whitespace-normal text-center">
                <Icon name="phone" size={16} className="shrink-0" />
                {t.home.askRates}
                <span className="visually-hidden">: {p.name}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
