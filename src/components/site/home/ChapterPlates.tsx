import Image from "next/image";
import { Icon } from "@/components/site/Icon";
import type { Dict } from "@/lib/i18n";
import { HMO_LOGO, type Photo } from "@/lib/media";
import type { HmoPartner } from "@/lib/types";

/**
 * The picture beside each "Your visit, step by step" slide. Fills its parent
 * (`relative aspect-[4/3] overflow-hidden rounded-[22px]`). Text never sits on a photo:
 * labels live on solid cards. Plate 04 is a logo wall (PhilHealth + HMO logos); its logos
 * are decorative here because the slide text and the HMO section below name the payers.
 */

const SIZES = "(min-width: 768px) 40vw, 100vw";

export type ChapterPlateProps = {
  n: 1 | 2 | 3 | 4;
  t: Dict;
  /** HMO logos for plate 04 (PhilHealth is always first). */
  plateLogos: HmoPartner[];
  /** Plate photos story1-3 (CMS image slots, defaults in src/lib/pageImages.ts). */
  photos: Record<string, Photo>;
};

function LabelCard({ icon, tone, text }: { icon: string; tone: "er" | "teal"; text: string }) {
  return (
    <div className="absolute bottom-4 left-4 flex max-w-[calc(100%-2rem)] items-center gap-3 rounded-2xl bg-surface p-3 shadow-lift">
      <span aria-hidden="true" className={`grid size-10 shrink-0 place-items-center rounded-xl ${tone === "er" ? "bg-er-soft text-er-text" : "bg-mist text-blue"}`}>
        <Icon name={icon} size={22} />
      </span>
      <span className="font-bold text-ink">{text}</span>
    </div>
  );
}

export function ChapterPlate({ n, t, plateLogos, photos }: ChapterPlateProps) {
  if (n === 1) {
    return (
      <div className="absolute inset-0">
        <Image src={photos.story1.src} alt={photos.story1.alt} fill sizes={SIZES} className="object-cover" />
        <LabelCard icon="siren" tone="er" text={`${t.openNow} · 24/7`} />
      </div>
    );
  }

  if (n === 2) {
    const photo = photos.story2;
    return (
      <div className="absolute inset-0">
        <Image src={photo.src} alt={photo.alt} fill sizes={SIZES} className="object-cover" />
        <LabelCard icon="stethoscope" tone="teal" text={t.findDoctor} />
      </div>
    );
  }

  if (n === 3) {
    // Stock photo, decorative here; the footer PHOTO_NOTE covers stock images.
    return (
      <div className="absolute inset-0">
        <Image src={photos.story3.src} alt="" fill sizes={SIZES} className="object-cover" />
        <LabelCard icon="microscope" tone="teal" text="Laboratory · 24/7" />
      </div>
    );
  }

  // Plate 04: PhilHealth plus up to five HMO logos on white tiles.
  const ph = HMO_LOGO["/images/hmo/philhealth.svg"];
  const logos = plateLogos.filter((h) => h.logo).slice(0, 5);
  return (
    <div aria-hidden="true" className="absolute inset-0 grid grid-cols-2 content-center gap-3 bg-navy-soft p-4 sm:grid-cols-3 sm:gap-4 sm:p-6">
      <div className="grid h-20 place-items-center rounded-2xl bg-white p-3 sm:h-24">
        <Image src="/images/hmo/philhealth.svg" alt="" width={ph.w} height={ph.h} sizes="10rem" className="h-auto max-h-12 w-auto max-w-full object-contain" />
      </div>
      {logos.map((h) => {
        const { w, h: hgt } = (h.logo && HMO_LOGO[h.logo]) || { w: 240, h: 96 };
        return (
          <div key={h.id} className="grid h-20 place-items-center rounded-2xl bg-white p-3 sm:h-24">
            <Image
              src={h.logo as string}
              alt=""
              width={w}
              height={hgt}
              sizes="10rem"
              className="h-auto max-h-12 w-auto max-w-full object-contain"
              style={h.logoMaxWidth ? { maxWidth: `min(100%, ${h.logoMaxWidth}px)` } : undefined}
            />
          </div>
        );
      })}
    </div>
  );
}
