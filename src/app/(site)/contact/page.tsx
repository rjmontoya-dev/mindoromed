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
        title={fil ? <>Katapat ng <span className="font-serif font-normal italic text-gold">MinSU</span>, bukas 24 oras</> : <>Across <span className="font-serif font-normal italic text-gold">MinSU</span>, open 24 hours</>}
        lead={s.address}
      >
        <div className="flex flex-wrap gap-3">
          <a href={directions} target="_blank" rel="noopener noreferrer" className="btn btn-gold"><Icon name="car" size={18} /> {fil ? "Kumuha ng direksyon" : "Get directions"}</a>
          <a href={`tel:${s.phones[0].tel}`} className="btn btn-glass"><Icon name="phone" size={18} /> {s.phones[0].display}</a>
        </div>
      </PageHero>

      <section className="container-page grid gap-8 py-16 lg:grid-cols-[1fr_1.2fr]">
        <div className="grid content-start gap-4">
          {s.phones.map((p) => (
            <a key={p.tel} href={`tel:${p.tel}`} className={`reveal flex items-center gap-4 rounded-3xl border p-5 transition hover:shadow-lift ${p.emergency ? "border-er/30 bg-er-soft" : "border-line bg-white"}`}>
              <span className={`grid h-12 w-12 place-items-center rounded-2xl ${p.emergency ? "bg-er text-white" : "bg-mist text-blue"}`}><Icon name={p.emergency ? "siren" : "phone"} size={22} /></span>
              <span className="flex-1">
                <span className="block text-[13px] text-muted">{p.label}</span>
                <span className="text-xl font-extrabold tabular-nums">{p.display}</span>
              </span>
              <Icon name="arrow" size={18} className="text-muted" />
            </a>
          ))}
          <a href={`mailto:${s.email}`} className="reveal flex items-center gap-4 rounded-3xl border border-line bg-white p-5 transition hover:shadow-lift">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-mist text-blue"><Icon name="mail" size={22} /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] text-muted">Email</span>
              <span className="break-all font-bold">{s.email}</span>
            </span>
          </a>
          <a href={s.facebook} target="_blank" rel="noopener noreferrer" className="reveal flex items-center gap-4 rounded-3xl border border-line bg-white p-5 transition hover:shadow-lift">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-mist text-blue"><Icon name="facebook" size={22} /></span>
            <span className="flex-1">
              <span className="block text-[13px] text-muted">Facebook</span>
              <span className="font-bold">facebook.com/mindoromed</span>
            </span>
          </a>
          <div className="reveal rounded-3xl bg-navy p-6 text-white">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-sky"><Icon name="clock" size={14} /> {fil ? "Oras" : "Hours"}</p>
            <p className="mt-3 text-lg font-bold">{fil ? "ER, laboratoryo at botika: 24 oras, araw-araw" : "ER, laboratory and pharmacy: 24 hours, every day"}</p>
            <p className="mt-2 text-sm text-white/70">{fil ? "Oras ng dalaw:" : "Visiting hours:"} {s.visitingHours}</p>
          </div>
        </div>

        <div className="reveal grid gap-4">
          <div className="overflow-hidden rounded-[2rem] border border-line shadow-soft">
            <iframe
              title="Map to Mindoro Medical Center-Calapan"
              src={`https://www.google.com/maps?q=${encodeURIComponent(s.mapQuery)}&output=embed`}
              className="h-[420px] w-full lg:h-[560px]"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
          <div className="card grid gap-3 p-6">
            <p className="flex items-start gap-3"><Icon name="pin" size={20} className="mt-0.5 shrink-0 text-blue" /> <span><b>{s.landmark}.</b> {fil ? "Nasa Strong Republic Nautical Highway, Masipit, Calapan City." : "On the Strong Republic Nautical Highway in Masipit, Calapan City."}</span></p>
            <p className="flex items-start gap-3"><Icon name="car" size={20} className="mt-0.5 shrink-0 text-blue" /> {fil ? "Sabihin lang sa tricycle o jeep: “Mindoro Med, tapat ng MinSU.”" : "By tricycle or jeepney, just say: “Mindoro Med, across MinSU.”"}</p>
          </div>
        </div>
      </section>

      <section className="border-t border-line bg-white py-14">
        <div className="container-page grid gap-8 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <p className="eyebrow">{fil ? "Mga HMO partner" : "HMO partners"}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {hmo.map((h) => <span key={h.id} className={`rounded-full px-4 py-2 text-sm font-bold ${h.verified ? "bg-mist text-navy" : "border border-dashed border-line text-muted"}`}>{h.name}</span>)}
            </div>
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
