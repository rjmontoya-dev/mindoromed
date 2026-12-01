import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Accent, PageHero, SectionHeading } from "@/components/site/Blocks";
import { LOGO_SRC } from "@/components/site/BrandLogo";
import { FiguresBand } from "@/components/site/FiguresBand";
import { Icon } from "@/components/site/Icon";
import { readDb } from "@/lib/db";
import { getLang } from "@/lib/lang";
import { BUILDING } from "@/lib/media";

/** The hospital's real emblem (same image as its Facebook profile picture). */
const LOGO = { src: LOGO_SRC, width: 2000, height: 2000 };

export const metadata: Metadata = { title: "About MMCC" };

export default async function AboutPage() {
  const fil = (await getLang()) === "fil";
  const { settings } = readDb();

  const values = fil
    ? [
        { icon: "heart", title: "Malasakit", body: "Inaalagaan namin ang bawat pasyente na parang sariling kapamilya, mula sa guwardiya hanggang sa doktor." },
        { icon: "clock", title: "Laging handa", body: "Bukas ang emergency room, laboratoryo at botika 24 oras, araw-araw, kahit pista opisyal." },
        { icon: "shield", title: "Ligtas at tapat", body: "Malinaw na paliwanag sa paggamot at sa bayarin. Walang sorpresa paglabas." },
        { icon: "users", title: "Para sa Mindoro", body: "Ospital na itinayo para sa komunidad ng Calapan at ng buong lalawigan." },
      ]
    : [
        { icon: "heart", title: "Malasakit", body: "We care for every patient as we would our own family, from the guard at the door to the doctor at the bedside." },
        { icon: "clock", title: "Always ready", body: "The emergency room, laboratory and pharmacy are open 24 hours, every day, holidays included." },
        { icon: "shield", title: "Safe and honest", body: "Clear explanations of treatment and of the bill. No surprises at discharge." },
        { icon: "users", title: "Made for Mindoro", body: "A hospital built for Calapan and the whole province, so families don't have to cross the sea for good care." },
      ];

  const timeline = [
    { when: "March 11, 2024", title: fil ? "Pagbabasbas at pagbubukas" : "Blessing and inauguration", body: fil ? "Binasbasan at pormal na binuksan ang ospital sa Masipit, Calapan." : "The hospital was blessed and formally opened in Masipit, Calapan." },
    { when: fil ? "Araw-araw" : "Every day", title: fil ? "24-oras na serbisyo" : "Round-the-clock care", body: fil ? "Emergency, laboratoryo, imaging at botika na bukas anumang oras." : "Emergency, laboratory, imaging and pharmacy open at any hour." },
    { when: fil ? "Tuwing unang Biyernes" : "Every first Friday", title: fil ? "Banal na Misa" : "First Friday Holy Mass", body: fil ? "Para sa mga pasyente, pamilya at kawani, naka-live din sa Facebook." : "For patients, families and staff, also streamed live on Facebook." },
    { when: fil ? "Susunod" : "Next", title: fil ? "Online na serbisyo" : "Care online", body: fil ? "Appointment, HMO at feedback na magagawa mula sa cellphone." : "Appointments, HMO help and feedback from your phone, starting with this website." },
  ];

  return (
    <>
      <PageHero
        kicker={fil ? "Tungkol sa MMCC" : "About MMCC"}
        title={fil ? <>Ospital na <Accent>tahanan</Accent> ng malasakit</> : <>A hospital that feels like <Accent>home</Accent></>}
        lead={
          fil
            ? "Ang Mindoro Medical Center-Calapan ay isang pribadong ospital sa Strong Republic Nautical Highway, katapat ng MinSU. Bukas kami 24 oras na may emergency room, mga specialist clinic, laboratoryo at imaging, at sariling HMO department."
            : "Mindoro Medical Center-Calapan is a private hospital on the Strong Republic Nautical Highway, across MinSU. We are open 24 hours, with an emergency room, specialist clinics, laboratory and imaging, and our own HMO department."
        }
        photo={BUILDING.aerialFront}
        photoBadge={{ icon: "calendar", title: fil ? "Binuksan noong Marso 11, 2024" : "Opened March 11, 2024", text: "Masipit, Calapan City" }}
      />

      <section aria-labelledby="mission-title" className="container-page grid items-center gap-10 py-16 md:gap-12 md:py-24 lg:grid-cols-2">
        <div className="reveal relative">
          {/* Real building photo with the mission card overlapping its corner (text sits on the solid card, not the photo) */}
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-line shadow-soft sm:aspect-[16/11]">
            <Image src={BUILDING.aerialWide.src} alt={BUILDING.aerialWide.alt} fill sizes="(min-width: 1248px) 36rem, (min-width: 1024px) 46vw, 100vw" className="object-cover" />
          </div>
          <div className="surface-teal relative -mt-16 ml-4 mr-4 rounded-3xl p-6 shadow-lift sm:-mt-24 sm:ml-auto sm:mr-6 sm:max-w-md md:p-7">
            <h2 id="mission-title" className="eyebrow !text-aqua"><span aria-hidden="true" className="h-px w-6 bg-aqua" />{fil ? "Aming misyon" : "Our mission"}</h2>
            <blockquote className="mt-3 text-[clamp(1.3rem,2.4vw,1.6rem)] font-bold leading-snug text-white">
              {fil
                ? "“Magbigay ng ligtas, mabilis at magalang na pangangalaga sa bawat taga-Mindoro, anumang oras sila dumating.”"
                : "“To give every Mindoreño safe, prompt and respectful care, whatever the hour they arrive.”"}
            </blockquote>
            <p className="mt-4 text-base text-white/85">{fil ? "Sample na pahayag ng misyon para sa preview na ito." : "Sample mission statement for this preview."}</p>
          </div>
        </div>
        <figure className="reveal grid place-items-center rounded-3xl border border-line bg-gradient-to-br from-surface to-mist p-8 shadow-soft md:p-10">
          {/* The emblem file has a white background, so it sits on a white disc in both themes. */}
          <span className="grid aspect-square w-[min(70%,260px)] place-items-center rounded-full bg-white p-[8%] shadow-lift ring-1 ring-line">
            <Image src={LOGO.src} alt={fil ? "Sagisag ng Mindoro Medical Center-Calapan" : "Emblem of Mindoro Medical Center-Calapan"} width={LOGO.width} height={LOGO.height} sizes="260px" className="h-auto w-full" />
          </span>
          <figcaption className="mt-6 grid max-w-sm justify-items-center gap-3 text-center text-base leading-relaxed text-muted">
            <span>
              {fil
                ? "Ang walong talulot ay ang komunidad na nakapalibot sa krus ng pangangalaga, at ang tungkod ni Asclepius sa gitna ang aming pangako sa paggaling."
                : "Eight petals for the community gathered around the cross of care, with the rod of Asclepius at the centre as our promise of healing."}
            </span>
            {/* Not confirmed by MMCC yet: labelled as sample until the hospital supplies its own explanation. */}
            <span className="sample-tag">{fil ? "Halimbawang paliwanag para sa preview na ito" : "Sample description for this preview"}</span>
          </figcaption>
        </figure>
      </section>

      <section className="surface-soft py-16 md:py-24">
        <div className="container-page">
          <SectionHeading kicker={fil ? "Ang nagpapaiba sa amin" : "What makes us different"} title={fil ? <>Apat na pangako sa <Accent>bawat pasyente</Accent></> : <>Four promises to <Accent>every patient</Accent></>} />
          <ul className="mt-10 grid gap-5 sm:grid-cols-2 md:mt-12 lg:grid-cols-4">
            {values.map((v, i) => (
              <li key={v.title} className="reveal card !rounded-3xl p-6 transition hover:-translate-y-0.5 hover:shadow-lift" style={{ ["--reveal-delay" as string]: `${i * 70}ms` }}>
                <span aria-hidden="true" className="grid h-12 w-12 place-items-center rounded-2xl bg-mist text-blue"><Icon name={v.icon} size={22} /></span>
                <h3 className="mt-5 text-xl font-bold text-ink">{v.title}</h3>
                <p className="mt-2 text-base leading-relaxed text-muted">{v.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="container-page py-16 md:py-24">
        <SectionHeading kicker={fil ? "Aming kuwento" : "Our story"} title={fil ? <>Mula sa pagbabasbas <Accent>hanggang ngayon</Accent></> : <>From blessing day <Accent>to today</Accent></>} />
        <ol className="relative mt-10 grid gap-8 border-l-2 border-glass pl-8 md:mt-12 md:grid-cols-4 md:gap-6 md:border-l-0 md:border-t-2 md:pl-0 md:pt-8">
          {timeline.map((item, i) => (
            <li key={item.title} className="reveal relative" style={{ ["--reveal-delay" as string]: `${i * 90}ms` }}>
              <span aria-hidden="true" className="absolute -left-[41px] top-1 h-4 w-4 rounded-full border-4 border-cloud bg-blue md:-top-[41px] md:left-0" />
              <p className="text-sm font-bold uppercase tracking-wider text-blue">{item.when}</p>
              <h3 className="mt-2 text-xl font-bold text-ink">{item.title}</h3>
              <p className="mt-1.5 text-base leading-relaxed text-muted">{item.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Real photos of the building */}
      <section aria-labelledby="building-title" className="surface-soft py-16 md:py-24">
        <div className="container-page">
          <SectionHeading
            id="building-title"
            kicker={fil ? "Ang aming gusali" : "Our building"}
            title={fil ? <>Ang aming tahanan sa <Accent>Calapan</Accent></> : <>Our home in <Accent>Calapan</Accent></>}
            lead={fil ? "Ang ospital sa tabi ng Strong Republic Nautical Highway sa Masipit, katabi ng mga palayan." : "The hospital on the Strong Republic Nautical Highway in Masipit, beside the rice fields."}
          />
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 md:mt-12 lg:grid-cols-3">
            {[
              { p: BUILDING.facade, cls: "sm:col-span-2 lg:row-span-2 aspect-[16/10] lg:aspect-auto lg:min-h-[26rem]", sizes: "(min-width: 1248px) 50rem, (min-width: 1024px) 64vw, 100vw" },
              { p: BUILDING.frontRamp, cls: "aspect-[4/3] lg:aspect-auto lg:min-h-[12.5rem]", sizes: "(min-width: 1024px) 26rem, (min-width: 640px) 50vw, 100vw" },
              { p: BUILDING.aerialFields, cls: "aspect-[4/3] lg:aspect-auto lg:min-h-[12.5rem]", sizes: "(min-width: 1024px) 26rem, (min-width: 640px) 50vw, 100vw" },
            ].map(({ p, cls, sizes }) => (
              <li key={p.src} className={`reveal relative overflow-hidden rounded-3xl border border-line bg-mist shadow-soft ${cls}`}>
                <Image src={p.src} alt={p.alt} fill sizes={sizes} className="object-cover" />
              </li>
            ))}
            <li className="reveal relative aspect-[16/6] overflow-hidden rounded-3xl border border-line bg-mist shadow-soft sm:col-span-2 lg:col-span-3">
              <Image src={BUILDING.wing.src} alt={BUILDING.wing.alt} fill sizes="(min-width: 1248px) 76rem, 100vw" className="object-cover" />
            </li>
          </ul>
        </div>
      </section>

      <section aria-label={fil ? "MMCC sa bilang" : "MMCC at a glance"} className="container-page py-16 md:py-20">
        <FiguresBand stats={settings.stats} fil={fil} className="reveal" />
      </section>

      <section aria-labelledby="visit-title" className="container-page pb-16 md:pb-24">
        <div className="hero-bg relative isolate flex flex-col items-center gap-6 overflow-hidden rounded-3xl px-6 py-12 text-center shadow-lift md:py-16">
          <span aria-hidden="true" className="absolute -right-20 -top-24 -z-10 h-72 w-72 rounded-full bg-white/5" />
          <h2 id="visit-title" className="reveal text-[clamp(1.75rem,3.4vw,2.25rem)] font-extrabold text-white">{fil ? "Gusto ninyong makita ang ospital?" : "Want to see the hospital for yourself?"}</h2>
          <div className="reveal flex flex-wrap justify-center gap-3">
            <Link href="/contact" className="btn btn-light"><Icon name="pin" size={18} /> {fil ? "Paano pumunta" : "How to get here"}</Link>
            <a href={settings.facebook} target="_blank" rel="noopener noreferrer" className="btn btn-glass relative">
              <Icon name="facebook" size={18} /> Facebook
              <span className="visually-hidden">{fil ? "(bubukas sa bagong tab)" : "(opens in a new tab)"}</span>
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
