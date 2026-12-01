import Image from "next/image";
import { CopyNumber } from "@/components/site/motion/CopyNumber";
import { Icon, IconTile } from "@/components/site/Icon";
import type { Phone } from "@/lib/types";
import { NEW_TAB } from "@/components/site/Links";
import { BUILDING, type Photo } from "@/lib/media";

const PHOTO_ALT_FIL: Record<string, string> = {
  [BUILDING.aerialFields.src]: "Ang ospital mula sa itaas, nakatayo sa tabi ng palayan sa gilid ng highway",
  [BUILDING.aerialFront.src]: "Ang Mindoro Medical Center-Calapan mula sa itaas: ang puting gusali na may asul na salamin at ang pasukan ng EMERGENCY sa tabi ng glass tower",
};

/**
 * Location card: a real aerial photo of the hospital with the verified address and an
 * "Open in Google Maps" link. Replaces the Google Maps iframe, whose default view showed
 * neighbouring place labels and a review card that MMCC does not control, and which left an
 * empty white box when third-party frames were blocked or slow.
 */
export function MapCard({
  query,
  address,
  fil,
  photo = BUILDING.aerialFields,
  sizes = "(min-width: 1248px) 36rem, (min-width: 1024px) 45vw, 100vw",
  className = "",
}: {
  query: string;
  address: string;
  fil: boolean;
  photo?: Photo;
  sizes?: string;
  className?: string;
}) {
  const href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  const alt = fil ? (PHOTO_ALT_FIL[photo.src] ?? photo.alt) : photo.alt;
  return (
    <figure
      className={`relative isolate flex min-h-[320px] flex-col justify-end overflow-hidden rounded-panel bg-[#053f5c] shadow-float ring-1 ring-line sm:min-h-[380px] ${className}`}
    >
      <Image src={photo.src} alt={alt} fill sizes={sizes} className="-z-10 object-cover" />
      {/* Navy scrim under the caption: white text always sits on solid #053f5c. */}
      <span aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,#053f5c_0%,#053f5c_42%,rgb(5_63_92/0.35)_72%,transparent_100%)]" />
      <span className="absolute left-4 top-4 inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white px-3.5 py-1 text-[0.9375rem] font-bold text-[#053f5c] shadow-soft">
        <Icon name="pin" size={16} className="shrink-0" /> Masipit, Calapan City
      </span>
      <figcaption className="p-5 text-white sm:p-7">
        <span className="block text-[0.8125rem] font-bold uppercase tracking-[0.08em] text-[#bfe3ee]">{fil ? "Ang aming lokasyon" : "Where we are"}</span>
        <span className="mt-1.5 block max-w-[34ch] text-lg font-extrabold leading-snug sm:text-xl">{address}</span>
        <a href={href} target="_blank" rel="noopener noreferrer" className="btn btn-light group mt-5">
          <Icon name="map" size={18} /> {fil ? "Buksan sa Google Maps" : "Open in Google Maps"}
          <Icon name="arrow-up-right" size={18} className="arrow-nudge" />
          <span className="sr-only"> {fil ? NEW_TAB.fil : NEW_TAB.en}</span>
        </a>
      </figcaption>
    </figure>
  );
}

/** The big ER / main-line card at the top of the phone directory (solid er-soft, never animated). */
export function ErLineCard({ phone, fil }: { phone: Phone; fil: boolean }) {
  const label = fil ? phone.labelFil || phone.label : phone.label;
  return (
    <div className="flex h-full min-w-0 flex-col rounded-feature border-[1.5px] border-er-text bg-er-soft p-6 shadow-soft md:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        {/* Solid red tile: the er-soft IconTile would vanish on the er-soft card. */}
        <span aria-hidden="true" className="grid h-[4.5rem] w-[4.5rem] shrink-0 place-items-center rounded-[1.25rem] bg-er text-white shadow-soft">
          <Icon name="siren" size={32} />
        </span>
        <span className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-[0.9375rem] font-bold text-er-text ring-1 ring-inset ring-er-text/40">
          <Icon name="clock" size={16} /> {fil ? "24 oras, araw-araw" : "24 hours, every day"}
        </span>
      </div>
      <h3 className="mt-6 text-lg font-extrabold leading-snug text-er-text">{label}</h3>
      <p className="mt-1 text-[clamp(2rem,1.4rem_+_3vw,3.25rem)] font-extrabold leading-none tracking-[-0.03em] text-ink tabular-nums">{phone.display}</p>
      <p className="mt-4 max-w-[42ch] text-base leading-relaxed text-ink">
        {fil ? "Tumawag bago dumating o dumiretso sa emergency room. Bukas ito nang 24 oras." : "Call ahead or come straight to the emergency room. It is open 24 hours."}
      </p>
      <div className="mt-auto flex flex-wrap gap-3 pt-6">
        <a href={`tel:${phone.tel}`} className="btn btn-er">
          <Icon name="phone" size={18} /> {fil ? "Tumawag sa ER" : "Call the ER"}
          <span className="sr-only"> {phone.display}</span>
        </a>
        <CopyNumber value={phone.display} fil={fil} />
      </div>
    </div>
  );
}

/** A compact 48px+ tel row: icon, label, number, round arrow. */
export function PhoneRow({ phone, fil }: { phone: Phone; fil: boolean }) {
  const label = fil ? phone.labelFil || phone.label : phone.label;
  return (
    <a href={`tel:${phone.tel}`} className="group flex min-h-16 items-center gap-4 rounded-2xl px-3 py-2.5 transition-colors hover:bg-mist">
      <IconTile name="phone" size="sm" />
      <span className="min-w-0 flex-1">
        <span className="block text-[0.9375rem] font-semibold leading-snug text-muted">
          <span className="sr-only">{fil ? "Tumawag sa " : "Call "}</span>
          {label}
        </span>
        <span className="block text-lg font-extrabold leading-snug text-ink tabular-nums">{phone.display}</span>
      </span>
      <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-mist text-blue transition-colors group-hover:bg-action group-hover:text-white">
        <Icon name="phone" size={18} />
      </span>
    </a>
  );
}

/** "Get directions" link (Google Maps, new tab). */
export function DirectionsLink({ query, fil, className = "btn btn-primary" }: { query: string; fil: boolean; className?: string }) {
  return (
    <a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`} target="_blank" rel="noopener noreferrer" className={`group ${className}`}>
      <Icon name="route" size={18} /> {fil ? "Kumuha ng direksyon" : "Get directions"}
      <Icon name="arrow-up-right" size={18} className="arrow-nudge" />
      <span className="sr-only"> {fil ? NEW_TAB.fil : NEW_TAB.en}</span>
    </a>
  );
}
