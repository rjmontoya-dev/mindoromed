import type { CSSProperties } from "react";
import Image from "next/image";
import { Callout } from "@/components/site/Blocks";
import { LOGO_SRC } from "@/components/site/BrandLogo";
import { Icon } from "@/components/site/Icon";

/**
 * 02 · Mission and emblem: a big italic-serif pull quote on a gradient-hairline panel, the real
 * emblem in a glowing round frame, and the section's ONE sample note (the mission wording and the
 * emblem description are placeholders until MMCC supplies its own text).
 */
export function Mission({ fil }: { fil: boolean }) {
  return (
    <>
      <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
        <figure className="reveal ring-grad relative isolate min-w-0 overflow-hidden rounded-panel p-7 shadow-float sm:p-10 md:p-12 lg:col-span-7">
          <span aria-hidden="true" className="dot-grid absolute -bottom-12 -right-12 -z-[1] h-56 w-56 opacity-60" />
          <Icon name="quote" size={44} className="text-sky" />
          <blockquote className="mt-5">
            <p className="accent-serif text-balance text-[clamp(1.875rem,1.2rem_+_2.6vw,3.25rem)] leading-[1.12] text-ink">
              {fil
                ? "“Magbigay ng ligtas, mabilis at magalang na pangangalaga sa bawat taga-Mindoro, anumang oras sila dumating.”"
                : "“To give every Mindoreño safe, prompt and respectful care, whatever the hour they arrive.”"}
            </p>
          </blockquote>
          <figcaption className="mt-7 flex items-center gap-3 border-t border-line pt-5 text-base font-bold text-ink">
            <span aria-hidden="true" className="h-px w-8 bg-sky" />
            {fil ? "Misyon ng Mindoro Medical Center-Calapan" : "Mission of Mindoro Medical Center-Calapan"}
          </figcaption>
        </figure>

        <figure className="reveal relative isolate mx-auto grid w-full max-w-sm justify-items-center lg:col-span-5" style={{ "--reveal-delay": "120ms" } as CSSProperties}>
          <div className="relative isolate w-[min(72%,280px)]">
            <span aria-hidden="true" className="dot-grid absolute -inset-12 -z-[1]" />
            <span aria-hidden="true" className="absolute -inset-4 -z-[1] rounded-full border-2 border-aqua/60" />
            {/* The emblem file has a white background, so it sits on a white disc in both themes. */}
            <span className="frame-circle grid aspect-square w-full place-items-center bg-white p-[9%] ring-1 ring-line">
              <Image
                src={LOGO_SRC}
                alt={fil ? "Sagisag ng Mindoro Medical Center-Calapan" : "Emblem of Mindoro Medical Center-Calapan"}
                width={2000}
                height={2000}
                sizes="280px"
                className="h-auto w-full"
              />
            </span>
          </div>
          <figcaption className="mt-8 max-w-[34ch] text-center text-base leading-relaxed text-muted">
            {fil
              ? "Ang walong talulot ay ang komunidad na nakapalibot sa krus ng pangangalaga, at ang tungkod ni Asclepius sa gitna ang aming pangako sa paggaling."
              : "Eight petals for the community gathered around the cross of care, with the rod of Asclepius at the centre as our promise of healing."}
          </figcaption>
        </figure>
      </div>
      <Callout tone="sample" className="mt-10">
        {fil
          ? "Halimbawang teksto para sa preview na ito ang pahayag ng misyon at ang paliwanag sa sagisag, papalitan ng sariling teksto ng MMCC."
          : "The mission statement and emblem description are sample text for this preview, to be replaced with MMCC's own wording."}
      </Callout>
    </>
  );
}
