import type { Metadata } from "next";
import Link from "next/link";
import { PageHero, SectionHeading } from "@/components/site/Blocks";
import { Icon } from "@/components/site/Icon";
import { LogoMark } from "@/components/three/LogoMark";
import { readDb } from "@/lib/db";
import { getLang } from "@/lib/lang";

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
        title={fil ? <>Ospital na <span className="font-serif font-normal italic text-blue">tahanan</span> ng malasakit</> : <>A hospital that feels like <span className="font-serif font-normal italic text-blue">home</span></>}
        lead={
          fil
            ? "Ang Mindoro Medical Center-Calapan ay isang pribadong ospital sa Strong Republic Nautical Highway, katapat ng MinSU. Bukas kami 24 oras na may emergency room, mga specialist clinic, laboratoryo at imaging, at sariling HMO department."
            : "Mindoro Medical Center-Calapan is a private hospital on the Strong Republic Nautical Highway, across MinSU. We are open 24 hours, with an emergency room, specialist clinics, laboratory and imaging, and our own HMO department."
        }
      />

      <section aria-labelledby="mission-title" className="container-page grid items-center gap-10 py-16 md:gap-12 md:py-24 lg:grid-cols-2">
        <div className="reveal">
          <h2 id="mission-title" className="eyebrow"><span aria-hidden="true" className="h-px w-6 bg-blue" />{fil ? "Aming misyon" : "Our mission"}</h2>
          <blockquote className="mt-5 max-w-[30ch] font-serif text-[clamp(1.7rem,3.2vw,2.5rem)] leading-snug text-ink">
            {fil
              ? "“Magbigay ng ligtas, mabilis at magalang na pangangalaga sa bawat taga-Mindoro, anumang oras sila dumating.”"
              : "“To give every Mindoreño safe, prompt and respectful care, whatever the hour they arrive.”"}
          </blockquote>
          <p className="mt-5 text-base text-subtle">{fil ? "Sample na pahayag ng misyon para sa preview na ito." : "Sample mission statement for this preview."}</p>
        </div>
        <figure className="reveal grid place-items-center rounded-3xl border border-line shadow-soft bg-gradient-to-br from-surface to-mist p-8 md:p-10">
          <LogoMark size="min(70%, 260px)" className="drop-shadow-[0_18px_30px_rgba(13,90,163,0.28)]" />
          <figcaption className="mt-6 max-w-sm text-center text-base leading-relaxed text-muted">
            {fil
              ? "Ang walong talulot ay ang komunidad na nakapalibot sa krus ng pangangalaga, at ang tungkod ni Asclepius sa gitna ang aming pangako sa paggaling."
              : "Eight petals for the community gathered around the cross of care, with the rod of Asclepius at the centre as our promise of healing."}
          </figcaption>
        </figure>
      </section>

      <section className="surface-soft py-16 md:py-24">
        <div className="container-page">
          <SectionHeading kicker={fil ? "Ang nagpapaiba sa amin" : "What makes us different"} title={fil ? "Apat na pangako sa bawat pasyente" : "Four promises to every patient"} />
          <ul className="mt-10 grid gap-5 sm:grid-cols-2 md:mt-12 lg:grid-cols-4">
            {values.map((v, i) => (
              <li key={v.title} className="reveal card p-6" style={{ ["--reveal-delay" as string]: `${i * 70}ms` }}>
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-action text-white shadow-soft"><Icon name={v.icon} size={22} /></span>
                <h3 className="mt-5 text-xl font-bold text-ink">{v.title}</h3>
                <p className="mt-2 text-base leading-relaxed text-muted">{v.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="container-page py-16 md:py-24">
        <SectionHeading kicker={fil ? "Aming kuwento" : "Our story"} title={fil ? "Mula sa pagbabasbas hanggang ngayon" : "From blessing day to today"} />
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

      <section aria-label={fil ? "MMCC sa bilang" : "MMCC at a glance"} className="surface-deep py-16 text-white md:py-20">
        <dl className="container-page grid grid-cols-2 gap-8 md:grid-cols-4">
          {settings.stats.map((s) => (
            <div key={s.label} className="reveal flex flex-col-reverse">
              <dt className="mt-2 text-base text-white/85">{s.label}</dt>
              <dd className="text-[clamp(2.5rem,6vw,3.75rem)] font-extrabold leading-none tracking-tight text-white tabular-nums">
                {s.value}
                {s.suffix}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="visit-title" className="container-page flex flex-col items-center gap-6 py-16 text-center md:py-24">
        <h2 id="visit-title" className="reveal text-[clamp(1.75rem,3.4vw,2.25rem)] font-extrabold text-ink">{fil ? "Gusto ninyong makita ang ospital?" : "Want to see the hospital for yourself?"}</h2>
        <div className="reveal flex flex-wrap justify-center gap-3">
          <Link href="/contact" className="btn btn-primary"><Icon name="pin" size={18} /> {fil ? "Paano pumunta" : "How to get here"}</Link>
          <a href={settings.facebook} target="_blank" rel="noopener noreferrer" className="btn btn-ghost relative">
            <Icon name="facebook" size={18} /> Facebook
            <span className="visually-hidden">{fil ? "(bubukas sa bagong tab)" : "(opens in a new tab)"}</span>
          </a>
        </div>
      </section>
    </>
  );
}
