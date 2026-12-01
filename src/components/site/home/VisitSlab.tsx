import { ChatButton } from "@/components/site/ChatButton";
import { ArrowLink, NEW_TAB, PhonePill } from "@/components/site/Links";
import { Icon } from "@/components/site/Icon";
import { MapCard } from "@/components/site/pages/guide-contact/ContactBits";
import { CopyNumber } from "@/components/site/motion/CopyNumber";
import { Magnetic } from "@/components/site/motion/Magnetic";
import { SectionTitle } from "@/components/site/motion/SectionTitle";
import type { Dict } from "@/lib/i18n";
import { localLandmark } from "@/lib/landmark";
import type { Phone } from "@/lib/types";

export type VisitSlabProps = {
  fil: boolean;
  t: Dict;
  er: Phone;
  clinic: Phone;
  address: string;
  landmark: string;
  mapQuery: string;
};

/**
 * 11 · Visit us: the dark rounded slab that closes the home page. Big tap-to-call
 * ER number, copy / directions / chat actions (left column, clear of the floating
 * chat and tour buttons), address block and the embedded map.
 */
export function VisitSlab({ fil, t, er, clinic, address, landmark, mapQuery }: VisitSlabProps) {
  const lm = localLandmark(landmark, fil);
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(mapQuery)}`;

  return (
    <section aria-labelledby="home-visit" className="container-page pb-16 md:pb-24">
      <div className="navy-band on-dark relative grid gap-10 overflow-hidden rounded-panel p-[clamp(24px,6vw,72px)] shadow-float ring-1 ring-white/10 lg:grid-cols-2 lg:items-stretch">
        {/* Oversized outlined rounded cross, clipped by the slab. Decorative. */}
        <svg
          aria-hidden="true"
          focusable="false"
          viewBox="0 0 200 200"
          fill="none"
          className="pointer-events-none absolute -right-24 -top-24 h-[26rem] w-[26rem]"
        >
          <path
            d="M84 10h32a12 12 0 0 1 12 12v38a12 12 0 0 0 12 12h38a12 12 0 0 1 12 12v32a12 12 0 0 1-12 12h-38a12 12 0 0 0-12 12v38a12 12 0 0 1-12 12H84a12 12 0 0 1-12-12v-38a12 12 0 0 0-12-12H22a12 12 0 0 1-12-12V84a12 12 0 0 1 12-12h38a12 12 0 0 0 12-12V22a12 12 0 0 1 12-12z"
            stroke="rgb(255 255 255 / 0.1)"
            strokeWidth={10}
            strokeLinejoin="round"
          />
        </svg>

        {/* Left column: heading, ER number, actions, address */}
        <div className="relative min-w-0">
          <SectionTitle
            id="home-visit"
            dark
            index="11"
            size="lg"
            kicker={fil ? "Bisitahin kami" : "Visit us"}
            title={fil ? "Bukas araw at gabi, sa Nautical Highway." : "Open day and night, on the Nautical Highway."}
            accent={3}
            accentStyle="mark"
          />

          {/* ER number: never animated. Sized to stay on one line at 360px; still wraps at the spaces (never overflows) on narrower screens. */}
          <a
            href={`tel:${er.tel}`}
            className="mt-8 block w-fit max-w-full text-[clamp(2.125rem,1rem_+_5vw,5rem)] font-extrabold leading-none tabular-nums tracking-[-0.02em] text-white hover:text-aqua lg:text-[clamp(2.5rem,1.25rem_+_3.4vw,4.5rem)]"
          >
            {er.display}
            <span className="visually-hidden"> {fil ? "Tawagan ang ER" : "Call the ER"}</span>
          </a>
          <p className="mt-2 text-white/85">{fil ? er.labelFil ?? er.label : er.label}</p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <a href={`tel:${er.tel}`} className="btn btn-er ring-2 ring-white">
              <Icon name="phone" size={18} /> {t.callEr}
            </a>
            <CopyNumber value={er.display} fil={fil} tone="dark" />
            <Magnetic className="w-full sm:w-auto">
              <a className="btn btn-light w-full sm:w-auto" href={directions} target="_blank" rel="noopener noreferrer">
                <Icon name="car" size={18} /> {fil ? "Kumuha ng direksyon" : "Get directions"}
                <span className="visually-hidden"> {fil ? NEW_TAB.fil : NEW_TAB.en}</span>
              </a>
            </Magnetic>
            <ChatButton className="btn btn-glass">
              <Icon name="chat" size={18} /> {t.home.ctaChat}
            </ChatButton>
          </div>

          <p className="mt-6 max-w-[56ch] text-lg leading-relaxed text-white/85">{t.home.ctaBody}</p>

          <address className="mt-6 grid gap-2 not-italic text-white">
            <p className="flex gap-3">
              <Icon name="pin" size={20} className="mt-0.5 shrink-0 text-aqua" />
              <span className="min-w-0">{address}</span>
            </p>
            <p className="pl-8 text-white/85" lang={lm.en ? "en" : undefined}>
              {lm.text}
            </p>
            <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 pl-8 text-white/85">
              <span>{fil ? "Appointment sa klinika" : "Clinic appointments"}</span>
              <PhonePill tel={clinic.tel} display={clinic.display} dark />
            </p>
            <p className="pl-8">
              <ArrowLink href="/contact" dark>
                {fil ? "Lahat ng contact" : "All contact details"}
              </ArrowLink>
            </p>
          </address>
        </div>

        {/* Right column (below the text until lg): the location card. At lg it fills the column height. */}
        <div className="reveal relative flex min-w-0 flex-col">
          <MapCard query={mapQuery} address={address} fil={fil} className="lg:min-h-[28rem] lg:flex-1 !ring-white/15" />
        </div>
      </div>
    </section>
  );
}
