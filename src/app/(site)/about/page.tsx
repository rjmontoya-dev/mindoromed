import type { Metadata } from "next";
import Link from "next/link";
import { PageHero, SectionHeading } from "@/components/site/Blocks";
import { Icon } from "@/components/site/Icon";
import { CountUp } from "@/components/site/Motion";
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
        title={fil ? <>Ospital na <span className="font-serif font-normal italic text-gold">tahanan</span> ng malasakit</> : <>A hospital that feels like <span className="font-serif font-normal italic text-gold">home</span></>}
        lead={
          fil
            ? "Ang Mindoro Medical Center-Calapan ay isang pribadong ospital sa Strong Republic Nautical Highway, katapat ng MinSU. Bukas kami 24 oras na may emergency room, mga specialist clinic, laboratoryo at imaging, at sariling HMO department."
            : "Mindoro Medical Center-Calapan is a private hospital on the Strong Republic Nautical Highway, across MinSU. We are open 24 hours, with an emergency room, specialist clinics, laboratory and imaging, and our own HMO department."
        }
      />

      <section className="container-page grid gap-12 py-20 lg:grid-cols-2">
        <div className="reveal">
          <p className="eyebrow"><span className="h-px w-6 bg-blue" />{fil ? "Aming misyon" : "Our mission"}</p>
          <p className="mt-5 font-serif text-[clamp(1.7rem,3.2vw,2.5rem)] leading-snug text-ink">
            {fil
              ? "“Magbigay ng ligtas, mabilis at magalang na pangangalaga sa bawat taga-Mindoro, anumang oras sila dumating.”"
              : "“To give every Mindoreño safe, prompt and respectful care, whatever the hour they arrive.”"}
          </p>
          <p className="mt-4 text-sm text-muted">{fil ? "Sample na pahayag ng misyon para sa preview na ito." : "Sample mission statement for this preview."}</p>
        </div>
        <div className="reveal relative grid place-items-center rounded-[2rem] bg-mist p-10">
          <LogoMark size="min(70%, 280px)" animated className="drop-shadow-[0_24px_40px_rgba(13,90,163,0.35)]" />
          <p className="mt-6 max-w-sm text-center text-sm text-muted">
            {fil
              ? "Ang walong talulot ay ang komunidad na nakapalibot sa krus ng pangangalaga, at ang tungkod ni Asclepius sa gitna ang aming pangako sa paggaling."
              : "Eight petals for the community gathered around the cross of care, with the rod of Asclepius at the centre as our promise of healing."}
          </p>
        </div>
      </section>

      <section className="bg-white py-20">
        <div className="container-page">
          <SectionHeading kicker={fil ? "Ang nagpapaiba sa amin" : "What makes us different"} title={fil ? "Apat na pangako sa bawat pasyente" : "Four promises to every patient"} />
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {values.map((v, i) => (
              <div key={v.title} className="reveal rounded-3xl border border-line bg-cloud p-6" style={{ ["--reveal-delay" as string]: `${i * 70}ms` }}>
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-navy text-gold"><Icon name={v.icon} size={22} /></span>
                <h3 className="mt-5 text-lg font-bold">{v.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-muted">{v.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-20">
        <SectionHeading kicker={fil ? "Aming kuwento" : "Our story"} title={fil ? "Mula sa pagbabasbas hanggang ngayon" : "From blessing day to today"} />
        <ol className="relative mt-12 grid gap-8 border-l-2 border-glass pl-8 md:grid-cols-4 md:gap-6 md:border-l-0 md:border-t-2 md:pl-0 md:pt-8">
          {timeline.map((item, i) => (
            <li key={item.title} className="reveal relative" style={{ ["--reveal-delay" as string]: `${i * 90}ms` }}>
              <span className="absolute -left-[41px] top-1 h-4 w-4 rounded-full border-4 border-cloud bg-gold md:-top-[41px] md:left-0" />
              <p className="text-xs font-bold uppercase tracking-wider text-blue">{item.when}</p>
              <h3 className="mt-2 text-lg font-bold">{item.title}</h3>
              <p className="mt-1 text-[15px] text-muted">{item.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-ink py-16 text-white">
        <div className="container-page grid grid-cols-2 gap-8 md:grid-cols-4">
          {settings.stats.map((s) => (
            <div key={s.label} className="reveal">
              <p className="text-5xl font-extrabold text-gold"><CountUp to={s.value} suffix={s.suffix} /></p>
              <p className="mt-2 text-sm text-white/70">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container-page flex flex-col items-center gap-6 py-20 text-center">
        <h2 className="reveal text-3xl font-extrabold">{fil ? "Gusto ninyong makita ang ospital?" : "Want to see the hospital for yourself?"}</h2>
        <div className="reveal flex flex-wrap justify-center gap-3">
          <Link href="/contact" className="btn btn-primary"><Icon name="pin" size={18} /> {fil ? "Paano pumunta" : "How to get here"}</Link>
          <a href={settings.facebook} target="_blank" rel="noopener noreferrer" className="btn btn-ghost"><Icon name="facebook" size={18} /> Facebook</a>
        </div>
      </section>
    </>
  );
}
