import type { CSSProperties } from "react";
import Image from "next/image";
import { CubeIcon } from "@/components/site/HeroBits";
import { Icon } from "@/components/site/Icon";
import { TourButton } from "@/components/site/motion/TourButton";
import { type Photo } from "@/lib/media";

type ShotProps = {
  photo: Photo;
  /** Frame size on phones/tablets. */
  frame: string;
  /** Frame size on lg: fill the grid cell by default. */
  lgFrame?: string;
  sizes: string;
  caption: string;
  cell: string;
  feature?: boolean;
  i: number;
};

/**
 * One real building photo in a plain rounded frame. The caption sits on a solid navy chip in the
 * photo's lower-left corner (white on #053f5c at 95%, so it reads on any photo). The lead shot gets
 * a larger caption.
 */
function Shot({ photo, frame, lgFrame = "lg:aspect-auto", sizes, caption, cell, feature = false, i }: ShotProps) {
  return (
    <figure
      className={`reveal media-zoom group relative min-w-0 overflow-hidden rounded-[1.5rem] bg-navy-soft shadow-lift ring-1 ring-white/15 ${frame} ${lgFrame} ${cell}`}
      style={{ "--reveal-delay": `${Math.min(i * 70, 280)}ms` } as CSSProperties}
    >
      <Image src={photo.src} alt={photo.alt} fill sizes={sizes} className="object-cover" />
      <figcaption
        className={`absolute bottom-3 left-3 right-3 flex w-fit max-w-[calc(100%-1.5rem)] items-start gap-2 rounded-2xl bg-[#053f5c]/95 px-3.5 py-2 font-semibold leading-snug text-white shadow-soft md:bottom-4 md:left-4 ${
          feature ? "text-base md:text-lg" : "text-[0.9375rem]"
        }`}
      >
        <Icon name="pin" size={feature ? 18 : 16} className="mt-0.5 shrink-0 text-amber" />
        <span className="min-w-0">{caption}</span>
      </figcaption>
    </figure>
  );
}

/**
 * 05 · Our building (inside the navy Section). lg: the wide aerial leads (8 cols, two rows) with
 * the facade and the entrance ramps stacked beside it (4 cols each); then the long wing (8 cols)
 * beside the yellow 3D tour tile (4 cols). sm: two-up with the aerial, wing and tile full width.
 * Phones: one column. Plain rounded frames only, so the photos carry the section.
 */
export function BuildingGallery({ fil, photos }: { fil: boolean; photos: Record<string, Photo> }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12 lg:grid-rows-[15rem_15rem_auto] lg:gap-5 xl:grid-rows-[17rem_17rem_auto]">
      <Shot
        i={0}
        feature
        photo={photos.gallery1}
        frame="aspect-[16/9]"
        sizes="(min-width: 1248px) 50rem, (min-width: 1024px) 64vw, 100vw"
        caption={fil ? "Ang ospital sa Strong Republic Nautical Highway, Masipit" : "On the Strong Republic Nautical Highway, Masipit"}
        cell="sm:col-span-2 lg:col-span-8 lg:row-span-2"
      />
      <Shot
        i={1}
        photo={photos.gallery2}
        frame="aspect-[16/10]"
        sizes="(min-width: 1248px) 25rem, (min-width: 1024px) 32vw, (min-width: 640px) 50vw, 100vw"
        caption={fil ? "Ang glass tower at ang aming sagisag" : "The glass tower and our emblem"}
        cell="lg:col-span-4"
      />
      <Shot
        i={2}
        photo={photos.gallery3}
        frame="aspect-[16/10]"
        sizes="(min-width: 1248px) 25rem, (min-width: 1024px) 32vw, (min-width: 640px) 50vw, 100vw"
        caption={fil ? "Ang mga rampa at pasukan ng Emergency" : "The ramps and the Emergency entrance"}
        cell="lg:col-span-4"
      />
      <Shot
        i={3}
        photo={photos.gallery4}
        frame="aspect-[16/9] sm:aspect-[3/1]"
        sizes="(min-width: 1248px) 50rem, (min-width: 1024px) 64vw, 100vw"
        caption={fil ? "Ang mahabang side wing, maraming palapag" : "The long side wing, several floors high"}
        lgFrame="lg:aspect-[3/1]"
        cell="sm:col-span-2 lg:col-span-8"
      />

      {/* 3D tour tile: solid logo yellow, navy text (7.3:1). */}
      <div
        className="reveal relative flex min-w-0 flex-col justify-between gap-5 overflow-hidden rounded-[1.5rem] bg-amber p-6 text-navy shadow-lift sm:col-span-2 md:p-7 lg:col-span-4"
        style={{ "--reveal-delay": "280ms" } as CSSProperties}
      >
        <span aria-hidden="true" className="absolute -right-6 -top-6 text-navy/10">
          <CubeIcon size={140} />
        </span>
        <div className="relative min-w-0">
          <h3 className="title-card text-navy">{fil ? "Libutin sa 3D tour" : "Take the 3D tour"}</h3>
          <p className="mt-2 text-base font-medium leading-relaxed text-navy">
            {fil ? "Silipin ang gusali, mula pagdating hanggang sa pasukan ng ER." : "Walk the building in 3D, from arrival to the ER entrance."}
          </p>
        </div>
        <div className="relative">
          <TourButton stop={0} className="btn group !bg-navy !text-white hover:!bg-[#0a5578]">
            <CubeIcon size={18} /> {fil ? "Simulan ang 3D tour" : "Start the 3D tour"}
            <Icon name="arrow" size={18} className="arrow-nudge" />
          </TourButton>
        </div>
      </div>
    </div>
  );
}
