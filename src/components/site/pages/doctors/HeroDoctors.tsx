import type { Photo } from "@/lib/media";
import Image from "next/image";
import { Icon } from "@/components/site/Icon";

/**
 * /doctors banner art: two large doctors (background removed, files in /images/doctors/cutout)
 * standing in front of a blue circle, heads rising above it, with three floating labels on yellow
 * icons. No panel: the doctors sit straight on the page and fade out at the bottom edge.
 * Decorative (aria-hidden): the directory below names every doctor, and the page's sample note
 * says the portraits are stock photos. The labels repeat facts said elsewhere on the site.
 */

function Label({ icon, text, className }: { icon: string; text: string; className: string }) {
  return (
    <span className={`absolute z-20 inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-white py-1.5 pl-1.5 pr-3.5 text-[0.875rem] font-bold text-navy shadow-lift ring-1 ring-line ${className}`}>
      <span className="grid h-7 w-7 place-items-center rounded-full bg-amber text-navy">
        <Icon name={icon} size={15} />
      </span>
      {text}
    </span>
  );
}

/** `left` / `right`: the two cut-out doctors (CMS image slots on the Doctors page, transparent background). */
export function HeroDoctors({ fil, left, right }: { fil: boolean; left: Photo; right: Photo }) {
  return (
    <div aria-hidden="true" className="intro-photo relative mx-auto aspect-[100/96] w-full max-w-[38rem] lg:max-w-[46rem]">
      {/* Blue circle behind the doctors, with a thin yellow ring offset from it. */}
      <span className="absolute bottom-[3%] left-1/2 aspect-square w-[66%] -translate-x-1/2 rounded-full bg-[linear-gradient(150deg,#2aa3cf_0%,#176685_70%)]" />
      <span className="absolute bottom-[0%] left-1/2 aspect-square w-[74%] -translate-x-[45%] rounded-full border-2 border-amber/70" />

      {/* Doctors: no box, fading out at the bottom edge. */}
      <div className="absolute inset-0 [mask-image:linear-gradient(to_bottom,black_84%,transparent)]">
        <div className="absolute bottom-0 right-[-8%] z-0 w-[70%]">
          <Image src={right.src} alt="" width={right.width} height={right.height} sizes="(min-width: 1024px) 32rem, 70vw" className="h-auto w-full drop-shadow-[0_18px_30px_rgba(5,63,92,0.25)]" />
        </div>
        <div className="absolute bottom-0 left-[-2%] z-10 w-[76%]">
          <Image src={left.src} alt="" width={left.width} height={left.height} sizes="(min-width: 1024px) 35rem, 76vw" className="h-auto w-full drop-shadow-[0_18px_30px_rgba(5,63,92,0.25)]" preload />
        </div>
      </div>

      <Label icon="stethoscope" text={fil ? "Mga espesyalista" : "Specialist doctors"} className="left-[-6%] top-[54%]" />
      <Label icon="card" text={fil ? "Tumatanggap ng HMO" : "HMO accepted"} className="right-[-6%] top-[64%] lg:right-[-1%]" />
      <Label icon="calendar" text={fil ? "Appointment online" : "Online appointments"} className="bottom-[7%] left-[26%]" />
    </div>
  );
}
