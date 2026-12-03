import Link from "next/link";
import { DotField } from "@/components/site/Decor";
import { NEW_TAB } from "@/components/site/Links";
import { sectionText } from "@/lib/pageText";
import { Icon } from "@/components/site/Icon";
import { EyebrowNum } from "@/components/site/motion/SectionTitle";
import type { Dict } from "@/lib/i18n";

export type VisitSlabProps = {
  fil: boolean;
  t: Dict;
  address: string;
  mapQuery: string;
  /** Editable heading words (Website content > Page text > Home). */
  pt: Record<string, string>;
};

/**
 * 07 · Visit us: closes the home page. A live Google map fills the panel; a small white card
 * (floating on the map from md up, under it on phones) holds the address and two actions.
 * Deliberately short: no photo, no long copy. From md up the card sits 10px from the map's
 * top-left corner, exactly over Google's own place box, so the two never show side by side.
 */
export function VisitSlab({ fil, t, address, mapQuery, pt }: VisitSlabProps) {
  const visit = sectionText(pt, "visit");
  const q = encodeURIComponent(mapQuery);
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${q}`;
  const embed = `https://maps.google.com/maps?q=${q}&z=16&output=embed`;

  return (
    <div className="relative isolate">
      <DotField />
      <section aria-labelledby="home-visit" className="container-page pb-16 pt-4 md:pb-24">
        <div className="relative overflow-hidden rounded-panel bg-mist shadow-float ring-1 ring-line">
          <iframe
            src={embed}
            title={fil ? "Mapa: Mindoro Medical Center-Calapan sa Masipit, Calapan City" : "Map: Mindoro Medical Center-Calapan in Masipit, Calapan City"}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="block h-[22rem] w-full border-0 md:h-[34rem]"
          />

          <div className="relative m-3 rounded-[22px] bg-surface p-5 shadow-lift ring-1 ring-line sm:m-4 md:absolute md:left-2.5 md:top-2.5 md:m-0 md:w-[min(24rem,calc(100%-1.25rem))] md:p-7">
            <EyebrowNum index="07">{visit.kicker}</EyebrowNum>
            <h2 id="home-visit" className="mt-2 text-[clamp(1.5rem,1.2rem_+_1vw,2rem)] font-extrabold leading-tight tracking-[-0.025em] text-ink">
              {visit.title}
            </h2>
            <p className="mt-3 flex gap-2.5 text-base leading-relaxed text-muted">
              <Icon name="pin" size={20} className="mt-0.5 shrink-0 text-blue" />
              <span className="min-w-0">{address}</span>
            </p>
            <p className="mt-2 flex items-center gap-2.5 text-base font-semibold text-ink">
              <Icon name="clock" size={20} className="shrink-0 text-blue" />
              {t.erOpen}
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              <a className="btn btn-primary" href={directions} target="_blank" rel="noopener noreferrer">
                <Icon name="car" size={18} /> {fil ? "Direksyon" : "Get directions"}
                <span className="visually-hidden"> {fil ? NEW_TAB.fil : NEW_TAB.en}</span>
              </a>
              <Link href="/doctors" className="btn btn-amber">
                <Icon name="stethoscope" size={18} /> {t.findDoctor}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
