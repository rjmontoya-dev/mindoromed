import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Accent, PageHero } from "@/components/site/Blocks";
import { ChatButton } from "@/components/site/ChatButton";
import { Icon } from "@/components/site/Icon";
import { readDb } from "@/lib/db";
import { getLang } from "@/lib/lang";
import { BUILDING } from "@/lib/media";

export const metadata: Metadata = { title: "Find us and contact" };

/** Contact rows: white card, tinted icon tile, round arrow at the right. */
const row = "card group flex min-h-20 items-center gap-4 p-4 transition hover:-translate-y-0.5 hover:border-blue hover:shadow-lift sm:p-5";
const tile = "grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-mist text-blue";
const roundArrow = "grid h-10 w-10 shrink-0 place-items-center rounded-full bg-action text-white transition-transform group-hover:translate-x-0.5";

export default async function ContactPage() {
  const fil = (await getLang()) === "fil";
  const { settings: s, hmo } = readDb();
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(s.mapQuery)}`;
  const findPhoto = BUILDING.aerialFront;

  return (
    <>
      <PageHero
        kicker={fil ? "Lokasyon at contact" : "Find us and contact"}
        title={fil ? <>Katapat ng <Accent>MinSU</Accent>, bukas 24 oras</> : <>Across <Accent>MinSU</Accent>, open 24 hours</>}
        lead={s.address}
        photo={BUILDING.frontRamp}
        photoBadge={{ icon: "clock", title: fil ? "Bukas 24 oras" : "Open 24 hours", text: fil ? "ER, laboratoryo at botika" : "ER, laboratory and pharmacy" }}
      >
        <div className="flex flex-wrap gap-3">
          <a href={directions} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
            <Icon name="car" size={18} /> {fil ? "Kumuha ng direksyon" : "Get directions"}
            <span className="visually-hidden"> {fil ? "(magbubukas sa bagong tab)" : "(opens in a new tab)"}</span>
          </a>
          <a href={`tel:${s.phones[0].tel}`} className="btn btn-ghost">
            <Icon name="phone" size={18} /> <span className="visually-hidden">{fil ? "Tumawag sa" : "Call"} </span>
            <span className="tabular-nums">{s.phones[0].display}</span>
          </a>
        </div>
      </PageHero>

      <section aria-labelledby="contact-ways" className="container-page grid grid-cols-[minmax(0,1fr)] gap-10 py-16 md:py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-12">
        <div className="grid min-w-0 content-start gap-5">
          <div>
            <p className="eyebrow">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-blue" /> {fil ? "Makipag-ugnayan" : "Get in touch"}
            </p>
            <h2 id="contact-ways" className="mt-2 text-2xl font-extrabold md:text-3xl">{fil ? "Tumawag o mag-message" : "Call or message us"}</h2>
          </div>
          <ul className="grid gap-3">
            {s.phones.map((p) => (
              <li key={p.tel}>
                <a href={`tel:${p.tel}`} className={`${row} ${p.emergency ? "!border-er-text/50 !bg-er-soft" : ""}`}>
                  <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${p.emergency ? "bg-er text-white" : "bg-mist text-blue"}`}><Icon name={p.emergency ? "siren" : "phone"} size={22} /></span>
                  <span className="min-w-0 flex-1">
                    <span className={`block text-[16px] font-semibold ${p.emergency ? "text-er-text" : "text-muted"}`}>
                      <span className="visually-hidden">{fil ? "Tumawag sa " : "Call "}</span>
                      {p.label}
                    </span>
                    <span className="block text-xl font-extrabold tabular-nums text-ink md:text-2xl">{p.display}</span>
                  </span>
                  <span className="hidden text-sm font-bold text-blue sm:inline" aria-hidden="true">{fil ? "Tumawag" : "Call"}</span>
                  <span aria-hidden="true" className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-white transition-transform group-hover:translate-x-0.5 ${p.emergency ? "bg-er" : "bg-action"}`}>
                    <Icon name="arrow" size={18} />
                  </span>
                </a>
              </li>
            ))}
            <li>
              <a href={`mailto:${s.email}`} className={row}>
                <span className={tile}><Icon name="mail" size={22} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[16px] font-semibold text-muted">Email</span>
                  <span className="block break-all font-bold text-ink">{s.email}</span>
                </span>
                <span aria-hidden="true" className={roundArrow}><Icon name="arrow" size={18} /></span>
              </a>
            </li>
            <li>
              <a href={s.facebook} target="_blank" rel="noopener noreferrer" className={row}>
                <span className={tile}><Icon name="facebook" size={22} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[16px] font-semibold text-muted">Facebook</span>
                  <span className="block font-bold text-ink [overflow-wrap:anywhere]">facebook.com/mindoromed</span>
                  <span className="visually-hidden"> {fil ? "(magbubukas sa bagong tab)" : "(opens in a new tab)"}</span>
                </span>
                <span aria-hidden="true" className={roundArrow}><Icon name="arrow" size={18} /></span>
              </a>
            </li>
          </ul>
          <div className="hero-bg reveal flex gap-4 rounded-3xl p-6 text-white shadow-lift">
            <span aria-hidden="true" className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/10"><Icon name="clock" size={22} /></span>
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold uppercase tracking-[0.12em] text-white">{fil ? "Oras" : "Hours"}</h3>
              <p className="mt-2 text-lg font-bold">{fil ? "ER, laboratoryo at botika: 24 oras, araw-araw" : "ER, laboratory and pharmacy: 24 hours, every day"}</p>
              <p className="mt-2 text-[16px] text-white/85">{fil ? "Oras ng dalaw:" : "Visiting hours:"} {s.visitingHours}</p>
            </div>
          </div>
        </div>

        <div className="reveal grid min-w-0 content-start gap-5">
          <div>
            <p className="eyebrow">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-blue" /> {fil ? "Paano kami puntahan" : "Find us"}
            </p>
            <h2 className="mt-2 text-2xl font-extrabold md:text-3xl">{fil ? "Mapa at direksyon" : "Map and directions"}</h2>
          </div>

          {/* Real building photo with the address card overlapping its lower edge (text stays on the card, never on the photo). */}
          <figure className="relative">
            <div className="relative aspect-[16/9] overflow-hidden rounded-3xl border border-line bg-mist shadow-soft">
              <Image
                src={findPhoto.src}
                alt={findPhoto.alt}
                fill
                sizes="(min-width: 1248px) 660px, (min-width: 1024px) 53vw, 100vw"
                className="object-cover"
              />
            </div>
            <figcaption className="card relative z-10 mx-3 -mt-10 grid gap-3 p-5 text-[17px] text-ink sm:mx-6 sm:p-6">
              <p className="flex items-start gap-3">
                <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-mist text-blue"><Icon name="pin" size={20} /></span>
                <span className="pt-1.5"><b>{s.landmark}.</b> {fil ? "Nasa Strong Republic Nautical Highway, Masipit, Calapan City." : "On the Strong Republic Nautical Highway in Masipit, Calapan City."}</span>
              </p>
              <p className="flex items-start gap-3">
                <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-mist text-blue"><Icon name="car" size={20} /></span>
                <span className="pt-1.5">{fil ? "Sabihin lang sa tricycle o jeep: “Mindoro Med, tapat ng MinSU.”" : "By tricycle or jeepney, just say: “Mindoro Med, across MinSU.”"}</span>
              </p>
            </figcaption>
          </figure>

          <div className="overflow-hidden rounded-3xl border border-line bg-surface shadow-soft">
            <iframe
              title="Map to Mindoro Medical Center-Calapan"
              src={`https://www.google.com/maps?q=${encodeURIComponent(s.mapQuery)}&output=embed`}
              className="block h-[340px] w-full sm:h-[400px]"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </section>

      <section aria-labelledby="contact-hmo" className="border-t border-line bg-surface py-16 md:py-20">
        <div className="container-page">
          <div className="grid gap-8 rounded-3xl border border-line bg-mist p-6 md:grid-cols-[1fr_auto] md:items-center md:p-10">
            <div>
              <h2 id="contact-hmo" className="eyebrow">{fil ? "Mga HMO partner" : "HMO partners"}</h2>
              <ul className="mt-4 flex flex-wrap gap-2">
                {hmo.map((h) => (
                  <li
                    key={h.id}
                    className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-4 text-sm font-bold ${h.verified ? "border-blue bg-surface text-blue" : "border-dashed border-field bg-surface text-muted"}`}
                  >
                    {h.verified ? <Icon name="check" size={16} /> : null}
                    {h.name}
                    {h.verified ? <span className="visually-hidden"> ({fil ? "nakalistang provider" : "listed provider"})</span> : null}
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-wrap gap-3">
              <ChatButton className="btn btn-primary"><Icon name="chat" size={18} /> {fil ? "Magtanong" : "Ask MMCC"}</ChatButton>
              <Link href="/feedback" className="btn btn-ghost">{fil ? "Magpadala ng feedback" : "Send feedback"}</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
