import { HmoPartners } from "@/components/site/HmoPartners";
import { SectionTitle } from "@/components/site/motion/SectionTitle";
import type { Dict } from "@/lib/i18n";
import type { HmoPartner, Phone } from "@/lib/types";

/**
 * 05 · Accepted HMOs (server). Keeps the `#hmo-partners` anchor that the hero
 * checker, chapter 04 and other pages link to. The logo wall is the existing
 * HmoPartners component, unchanged (verified payers only). No marquee here.
 */
export function HmoSection({ fil, t, hmo, er }: { fil: boolean; t: Dict; hmo: HmoPartner[]; er: Phone }) {
  return (
    <section id="hmo-partners" aria-labelledby="home-hmo" className="scroll-mt-28 border-y border-line bg-surface section-pad">
      <div className="container-page">
        <SectionTitle
          id="home-hmo"
          index="05"
          kicker={t.home.hmoKicker}
          title={fil ? "Gamitin dito ang inyong HMO o PhilHealth" : "Use your HMO or PhilHealth here"}
          accent={fil ? 2 : 3}
          accentStyle="mark"
          layout="split"
          lead={
            fil
              ? "Nakalista ang MMCC bilang accredited hospital ng mga provider na ito. Dalhin ang inyong card at isang valid ID."
              : "These providers list MMCC as an accredited hospital. Bring your card and a valid ID."
          }
        />
        {/* No reveal here: HmoPartners carries an ER call line, which is never hidden or faded. */}
        <div className="mt-[clamp(2.5rem,4vw,4rem)]">
          <HmoPartners hmo={hmo} fil={fil} phone={er} />
        </div>
      </div>
    </section>
  );
}
