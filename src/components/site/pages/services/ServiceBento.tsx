import Image from "next/image";
import Link from "next/link";
import { Badge, Bento, BentoItem, FeatureCard } from "@/components/site/Blocks";
import { Icon, IconTile } from "@/components/site/Icon";
import { itemPhoto } from "@/lib/pageImages";
import type { Phone, Service } from "@/lib/types";
import { Checklist } from "./bits";
import { tr } from "./fil";

/** Where each seed service leads (the whole card is one link). Unknown slugs get no link. */
const SERVICE_LINK: Record<string, { href: string; en: string; fil: string }> = {
  laboratory: { href: "/departments#laboratory-imaging", en: "See the department", fil: "Tingnan ang departamento" },
  imaging: { href: "/departments#laboratory-imaging", en: "See the department", fil: "Tingnan ang departamento" },
  "specialist-clinics": { href: "/doctors", en: "Find a doctor", fil: "Maghanap ng doktor" },
  "inpatient-care": { href: "/patient-guide", en: "Read the patient guide", fil: "Basahin ang gabay sa pasyente" },
  "hmo-billing": { href: "#hmo-partners", en: "See accepted HMOs", fil: "Tingnan ang mga HMO" },
};

export const isErService = (s: Service) => s.slug === "emergency-room" || s.id === "svc-er";

/**
 * 01 · What we offer. Emergency Room = the full-width navy tile (photo beside the text on desktop) with its
 * Call ER button; it is never inside a reveal, so the button is never faded. The other services
 * are feature cards (photo, hours, summary, checklist) that link onward. Every tile keeps the
 * service slug as its id for the hero's jump chips.
 */
export function ServiceBento({ services, fil, er }: { services: Service[]; fil: boolean; er: Pick<Phone, "display" | "tel"> }) {
  const erService = services.find(isErService);
  const rest = services.filter((s) => s !== erService);
  const hoursLabel = fil ? "Oras:" : "Hours:";

  return (
    <Bento>
      {erService ? (
        <BentoItem as="article" id={erService.slug} span={{ lg: 12 }} tone="navy" pad={false} className="scroll-mt-28 overflow-hidden lg:scroll-mt-40">
          <div className="grid gap-7 p-5 sm:p-7 md:p-8 lg:grid-cols-12 lg:gap-10 lg:p-9">
          {/* Photo: fixed ratio on phones; fills the row height next to the text on desktop. */}
          <div className="media-zoom photo-tint mask-notch relative aspect-[16/10] w-full bg-navy-soft lg:col-span-5 lg:aspect-auto lg:min-h-[24rem]">
            <Image src={itemPhoto(erService, fil).src} alt="" fill sizes="(min-width: 1248px) 30rem, (min-width: 1024px) 38vw, 100vw" className="object-cover" />
          </div>
          <div className="flex min-w-0 flex-col lg:col-span-7 lg:py-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <IconTile name={erService.icon} size="lg" tone="er" />
              <Badge icon="clock" tone="dark">
                <span className="sr-only">{hoursLabel} </span>
                {tr(erService.hours, fil)}
              </Badge>
            </div>
            <h3 className="mt-6 text-[clamp(1.875rem,1.125rem_+_2.04vw,2.75rem)] font-extrabold leading-[1.04] tracking-[-0.03em] text-white">{tr(erService.name, fil)}</h3>
            <p className="mt-3 max-w-[56ch] text-[1.0625rem] leading-relaxed text-white/85">{tr(erService.summary, fil)}</p>

            <Checklist items={erService.details.map((d) => tr(d, fil))} dark cols={2} label={fil ? `Kasama sa ${tr(erService.name, fil)}` : `${erService.name} includes`} className="mt-7" />

            <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-white/15 pt-7">
              <a href={`tel:${er.tel}`} className="btn btn-er">
                <Icon name="phone" size={18} /> {fil ? "Tumawag sa ER" : "Call ER"} <span className="tabular-nums">{er.display}</span>
              </a>
              <Link href="/departments#emergency" className="btn btn-glass group">
                {fil ? "Ang Emergency department" : "The Emergency department"} <Icon name="arrow" size={18} className="arrow-nudge" />
              </Link>
            </div>
          </div>
          </div>
        </BentoItem>
      ) : null}

      {rest.map((s, i) => {
        const link = SERVICE_LINK[s.slug];
        const name = tr(s.name, fil);
        // Rows of three; a short last row becomes wider cards with the photo at the side.
        const tail = rest.length % 3;
        const wide = tail > 0 && i >= rest.length - tail;
        const span = wide ? (tail === 1 ? "md:col-span-6 lg:col-span-12" : "md:col-span-6 lg:col-span-6") : "md:col-span-3 lg:col-span-4";
        return (
          <FeatureCard
            key={s.id}
            id={s.slug}
            title={name}
            icon={s.icon}
            photo={itemPhoto(s, fil)}
            photoShape={wide ? "side" : "top"}
            photoSizes={wide ? "(min-width: 1248px) 24rem, 40vw" : "(min-width: 1248px) 24rem, (min-width: 1024px) 30vw, (min-width: 768px) 45vw, 100vw"}
            href={link?.href}
            cta={link ? (fil ? link.fil : link.en) : undefined}
            fil={fil}
            eyebrow={
              <Badge icon="clock" tone="teal" className="mt-1">
                <span className="sr-only">{hoursLabel} </span>
                {tr(s.hours, fil)}
              </Badge>
            }
            className={`scroll-mt-28 lg:scroll-mt-40 ${span}`}
            revealIndex={i}
          >
            <p>{tr(s.summary, fil)}</p>
            <Checklist items={s.details.map((d) => tr(d, fil))} label={fil ? `Kasama sa ${name}` : `${s.name} includes`} className="mt-5 border-t border-line pt-5" />
          </FeatureCard>
        );
      })}
    </Bento>
  );
}
