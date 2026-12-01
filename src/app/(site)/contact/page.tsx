import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/site/Blocks";
import { ChatButton } from "@/components/site/ChatButton";
import { Icon } from "@/components/site/Icon";
import { readDb } from "@/lib/db";
import { getLang } from "@/lib/lang";

export const metadata: Metadata = { title: "Find us and contact" };

export default async function ContactPage() {
  const fil = (await getLang()) === "fil";
  const { settings: s, hmo } = readDb();
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(s.mapQuery)}`;

  return (
    <>
      <PageHero
        kicker={fil ? "Lokasyon at contact" : "Find us and contact"}
        title={fil ? <>Katapat ng <span className="font-serif font-normal italic text-blue">MinSU</span>, bukas 24 oras</> : <>Across <span className="font-serif font-normal italic text-blue">MinSU</span>, open 24 hours</>}
        lead={s.address}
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

      <section aria-labelledby="contact-ways" className="container-page grid gap-8 py-16 md:py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="grid content-start gap-4">
          <h2 id="contact-ways" className="text-2xl font-extrabold md:text-3xl">{fil ? "Tumawag o mag-message" : "Call or message us"}</h2>
          <ul className="grid gap-4">
            {s.phones.map((p) => (
              <li key={p.tel}>
                <a
                  href={`tel:${p.tel}`}
                  className={`card flex min-h-20 items-center gap-4 p-5 transition hover:border-blue hover:shadow-lift ${p.emergency ? "!border-er-text/50 !bg-er-soft" : ""}`}
                >
                  <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${p.emergency ? "bg-er text-white" : "bg-mist text-blue"}`}><Icon name={p.emergency ? "siren" : "phone"} size={22} /></span>
                  <span className="min-w-0 flex-1">
                    <span className={`block text-[16px] font-semibold ${p.emergency ? "text-er-text" : "text-muted"}`}>
                      <span className="visually-hidden">{fil ? "Tumawag sa " : "Call "}</span>
                      {p.label}
                    </span>
                    <span className="block text-xl font-extrabold tabular-nums text-ink md:text-2xl">{p.display}</span>
                  </span>
                  <span className="hidden text-sm font-bold text-blue sm:inline" aria-hidden="true">{fil ? "Tumawag" : "Call"}</span>
                  <Icon name="arrow" size={20} className="shrink-0 text-blue" />
                </a>
              </li>
            ))}
            <li>
              <a href={`mailto:${s.email}`} className="card flex min-h-20 items-center gap-4 p-5 transition hover:border-blue hover:shadow-lift">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-mist text-blue"><Icon name="mail" size={22} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[16px] font-semibold text-muted">Email</span>
                  <span className="block break-all font-bold text-ink">{s.email}</span>
                </span>
              </a>
            </li>
            <li>
              <a href={s.facebook} target="_blank" rel="noopener noreferrer" className="card flex min-h-20 items-center gap-4 p-5 transition hover:border-blue hover:shadow-lift">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-mist text-blue"><Icon name="facebook" size={22} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[16px] font-semibold text-muted">Facebook</span>
                  <span className="block break-words font-bold text-ink">facebook.com/mindoromed</span>
                  <span className="visually-hidden"> {fil ? "(magbubukas sa bagong tab)" : "(opens in a new tab)"}</span>
                </span>
              </a>
            </li>
          </ul>
          <div className="hero-bg reveal rounded-3xl p-6 text-white shadow-lift">
            <h3 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-[0.12em] text-white"><Icon name="clock" size={18} /> {fil ? "Oras" : "Hours"}</h3>
            <p className="mt-3 text-lg font-bold">{fil ? "ER, laboratoryo at botika: 24 oras, araw-araw" : "ER, laboratory and pharmacy: 24 hours, every day"}</p>
            <p className="mt-2 text-[16px] text-white/85">{fil ? "Oras ng dalaw:" : "Visiting hours:"} {s.visitingHours}</p>
          </div>
        </div>

        <div className="reveal grid content-start gap-4">
          <h2 className="visually-hidden">{fil ? "Mapa at direksyon" : "Map and directions"}</h2>
          <div className="overflow-hidden rounded-3xl border border-line bg-surface shadow-soft">
            <iframe
              title="Map to Mindoro Medical Center-Calapan"
              src={`https://www.google.com/maps?q=${encodeURIComponent(s.mapQuery)}&output=embed`}
              className="block h-[360px] w-full sm:h-[420px] lg:h-[560px]"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
          <div className="card grid gap-3 p-6 text-[17px] text-ink">
            <p className="flex items-start gap-3"><Icon name="pin" size={20} className="mt-1 shrink-0 text-blue" /> <span><b>{s.landmark}.</b> {fil ? "Nasa Strong Republic Nautical Highway, Masipit, Calapan City." : "On the Strong Republic Nautical Highway in Masipit, Calapan City."}</span></p>
            <p className="flex items-start gap-3"><Icon name="car" size={20} className="mt-1 shrink-0 text-blue" /> <span>{fil ? "Sabihin lang sa tricycle o jeep: “Mindoro Med, tapat ng MinSU.”" : "By tricycle or jeepney, just say: “Mindoro Med, across MinSU.”"}</span></p>
          </div>
        </div>
      </section>

      <section aria-labelledby="contact-hmo" className="border-t border-line bg-surface py-16 md:py-24">
        <div className="container-page grid gap-8 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <h2 id="contact-hmo" className="eyebrow">{fil ? "Mga HMO partner" : "HMO partners"}</h2>
            <ul className="mt-4 flex flex-wrap gap-2">
              {hmo.map((h) => (
                <li
                  key={h.id}
                  className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-4 text-sm font-bold ${h.verified ? "border-blue bg-mist text-blue" : "border-dashed border-field text-muted"}`}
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
      </section>
    </>
  );
}
