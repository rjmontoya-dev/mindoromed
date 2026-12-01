import type { CSSProperties } from "react";
import Image from "next/image";
import { CubeIcon } from "@/components/site/HeroBits";
import { Icon } from "@/components/site/Icon";
import { TourButton } from "@/components/site/motion/TourButton";
import { BUILDING, type Photo } from "@/lib/media";

type ShotProps = {
  photo: Photo;
  /** Frame shape utility (mask-squircle / mask-notch / mask-arch / rounded). */
  mask: string;
  /** Frame size: an aspect ratio, or `lg:aspect-auto lg:flex-1` to fill the grid cell on lg. */
  frame: string;
  sizes: string;
  caption: string;
  parallax?: boolean;
  cell: string;
  i: number;
};

/**
 * One real building photo in a shaped frame with a caption chip under it (never text on the photo).
 * `parallax` drifts the image inside its mask with the visitor's own scroll (decor only, full
 * motion only); the image is taller than the frame so its edges never show.
 */
function Shot({ photo, mask, frame, sizes, caption, parallax = false, cell, i }: ShotProps) {
  return (
    <figure className={`reveal flex min-w-0 flex-col ${cell}`} style={{ "--reveal-delay": `${Math.min(i * 70, 280)}ms` } as CSSProperties}>
      <div className={`media-zoom group relative w-full overflow-hidden bg-navy-soft ring-1 ring-white/15 ${mask} ${frame}`}>
        <div className={parallax ? "parallax-soft absolute inset-x-0 -bottom-8 -top-8" : "absolute inset-0"}>
          <Image src={photo.src} alt={photo.alt} fill sizes={sizes} className="object-cover" />
        </div>
      </div>
      <figcaption className="mt-3 inline-flex max-w-full items-start gap-2 self-start rounded-2xl glass-dark px-3.5 py-1.5 text-[0.9375rem] font-semibold leading-snug text-white/85">
        <Icon name="pin" size={16} className="mt-0.5 shrink-0 text-aqua" />
        <span className="min-w-0">{caption}</span>
      </figcaption>
    </figure>
  );
}

/**
 * 05 · Our building (inside the navy Section): a photo bento with mixed masks and a 3D tour tile.
 * lg: facade at its own 2:1 ratio (7 cols, so the emblem and name stay in frame) | front ramps
 * filling the row (5 cols); then the aerial arch (4 cols, two rows) beside the wing (8 cols, 3:1)
 * with the 3D tour tile under it. Phones: one column; sm: two-up, facade / wing / tile full width.
 */
export function BuildingGallery({ fil }: { fil: boolean }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-12 lg:gap-6">
      <Shot
        i={0}
        photo={BUILDING.facade}
        mask="mask-squircle"
        frame="aspect-[2/1]"
        sizes="(min-width: 1248px) 44rem, (min-width: 1024px) 56vw, 100vw"
        caption={fil ? "Ang kurbadong harapan at glass tower na may aming simbolo" : "The curved front and glass tower with our emblem"}
        cell="sm:col-span-2 lg:col-span-7"
      />
      <Shot
        i={1}
        photo={BUILDING.frontRamp}
        mask="mask-notch"
        frame="aspect-[4/3] lg:aspect-auto lg:flex-1"
        sizes="(min-width: 1248px) 30rem, (min-width: 1024px) 40vw, (min-width: 640px) 50vw, 100vw"
        caption={fil ? "Ang dalawang rampa at ang karatula ng Emergency" : "The twin ramps and the Emergency sign"}
        cell="lg:col-span-5"
      />
      <Shot
        i={2}
        photo={BUILDING.aerialFields}
        mask="mask-arch"
        frame="aspect-[4/3] lg:aspect-auto lg:min-h-[22rem] lg:flex-1"
        sizes="(min-width: 1248px) 24rem, (min-width: 1024px) 32vw, (min-width: 640px) 50vw, 100vw"
        caption={fil ? "Katabi ng mga palayan sa tabi ng highway" : "Beside the rice fields along the highway"}
        cell="lg:col-span-4 lg:row-span-2"
      />
      <Shot
        i={3}
        photo={BUILDING.wing}
        mask="rounded-[1.75rem]"
        frame="aspect-[16/9] sm:aspect-[3/1]"
        sizes="(min-width: 1248px) 50rem, (min-width: 1024px) 64vw, 100vw"
        caption={fil ? "Ang mahabang side wing ng ospital" : "The hospital's long side wing"}
        parallax
        cell="sm:col-span-2 lg:col-span-8"
      />
      <div
        className="reveal glass-dark relative flex min-w-0 flex-col gap-6 overflow-hidden rounded-feature p-6 sm:col-span-2 md:flex-row md:items-center md:justify-between md:p-7 lg:col-span-8"
        style={{ "--reveal-delay": "240ms" } as CSSProperties}
      >
        <span aria-hidden="true" className="dot-grid absolute -right-8 -top-8 -z-[1] h-40 w-40 opacity-50" />
        <div className="flex min-w-0 items-start gap-4">
          <span aria-hidden="true" className="icon-tile shrink-0" data-size="lg" data-tone="dark">
            <CubeIcon size={26} />
          </span>
          <div className="min-w-0">
            <h3 className="title-card text-white">{fil ? "Libutin sa 3D tour" : "Take the 3D tour"}</h3>
            <p className="mt-2 text-base leading-relaxed text-white/85">
              {fil ? "Silipin ang gusali sa 3D, mula pagdating hanggang sa pasukan ng ER." : "See the building in 3D, from arrival to the ER entrance."}
            </p>
          </div>
        </div>
        <div className="shrink-0">
          <TourButton stop={0} className="btn btn-light group">
            <CubeIcon size={18} /> {fil ? "Simulan ang 3D tour" : "Start the 3D tour"}
            <Icon name="arrow" size={18} className="arrow-nudge" />
          </TourButton>
        </div>
      </div>
    </div>
  );
}
