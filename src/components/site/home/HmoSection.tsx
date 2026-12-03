import { HmoPartners } from "@/components/site/HmoPartners";
import { DotField } from "@/components/site/Decor";
import { sectionText } from "@/lib/pageText";
import { SectionTitle } from "@/components/site/motion/SectionTitle";
import type { Dict } from "@/lib/i18n";
import type { HmoPartner, Phone } from "@/lib/types";

/**
 * 05 · Accepted HMOs (server). Keeps the `#hmo-partners` anchor that the hero
 * checker, chapter 04 and other pages link to. The logo wall is the shared
 * HmoPartners component (verified payers only), on the hero's soft gradient.
 */
export function HmoSection({ fil, hmo, er, pt }: { fil: boolean; t: Dict; hmo: HmoPartner[]; er: Phone; pt: Record<string, string> }) {
  return (
    <section id="hmo-partners" aria-labelledby="home-hmo" className="bg-mesh relative isolate scroll-mt-28 border-y border-line pt-12 pb-16 md:pt-14 md:pb-24">
      <DotField />
      <div className="container-page">
        <SectionTitle
          id="home-hmo"
          index="05"
          {...sectionText(pt, "hmo")}
          accentStyle="mark"
        />
        {/* No reveal here: HmoPartners carries an ER call line, which is never hidden or faded. */}
        <div className="mt-8 md:mt-10">
          <HmoPartners hmo={hmo} fil={fil} phone={er} />
        </div>
      </div>
    </section>
  );
}
