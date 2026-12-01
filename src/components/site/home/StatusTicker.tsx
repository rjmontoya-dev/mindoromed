import { Marquee, type MarqueeItem } from "@/components/site/motion/Marquee";
import type { Accreditation } from "@/lib/types";

/**
 * Amber status ticker (server wrapper around the kit Marquee). It never moves on its
 * own: the row only slides as the visitor scrolls past it, so there is no Pause button.
 * Verified facts only; an item is skipped when its data is missing.
 * Same amber in both themes, with fixed navy text (not the ink token, which
 * flips in dark mode). Items are plain text, never links.
 */
export function StatusTicker({ fil, beds, payers, accreditations }: { fil: boolean; beds?: number; payers: number; accreditations: Accreditation[] }) {
  const byId = (id: string) => accreditations.find((a) => a.id === id);
  const hospital = byId("philhealth-hospital");
  const yakap = byId("philhealth-yakap");
  const gamot = byId("philhealth-gamot");

  const items: MarqueeItem[] = [fil ? "Bukas ang emergency room 24/7" : "Emergency room open 24/7"];
  if (hospital) items.push(fil ? "Level 2 na ospital, akreditado ng PhilHealth" : "PhilHealth-accredited Level 2 hospital");
  if (beds !== undefined) items.push(fil ? `${beds} kama` : `${beds} beds`);
  items.push(fil ? `${payers} HMO at insurer + PhilHealth` : `${payers} HMOs and insurers + PhilHealth`);
  if (yakap) items.push(fil ? yakap.name.fil : yakap.name.en);
  if (gamot) items.push(fil ? gamot.name.fil : gamot.name.en);
  items.push(fil ? "Nautical Highway, Masipit, Lungsod ng Calapan" : "Nautical Highway, Masipit, Calapan City");
  // The hospital's real tagline stays English on both pages, marked as such (SC 3.1.2).
  items.push({ text: "Delivering Valued Care", lang: "en" });

  const label = fil ? "Ang MMCC sa isang tingin" : "MMCC at a glance";

  return (
    <section aria-label={label} className="ticker-band mt-14 bg-[#f7ad19] text-[#082f45] md:mt-20">
      <div className="mx-auto flex min-h-14 max-w-[100rem] items-center gap-3 px-3 py-2 md:min-h-16 md:px-6">
        <Marquee
          items={items}
          label={label}
          // Static list (no JS / reduced motion / static level): long items may wrap at 360px
          // instead of being clipped. The scroll-linked row is max-content, so items stay on one line there.
          className="text-[1.0625rem] font-extrabold tracking-[-0.01em] md:text-[1.25rem] [&_.marquee-item]:whitespace-normal"
        />
      </div>
    </section>
  );
}
