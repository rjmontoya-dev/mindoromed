import type { Metadata } from "next";
import Link from "next/link";
import { PageHero, SampleNote, SectionHeading } from "@/components/site/Blocks";
import { Icon } from "@/components/site/Icon";
import { Tilt } from "@/components/site/Motion";
import { readDb } from "@/lib/db";
import { getLang } from "@/lib/lang";

export const metadata: Metadata = { title: "Services" };

export default async function ServicesPage() {
  const fil = (await getLang()) === "fil";
  const db = readDb();
  const info = db.settings.phones[1] ?? db.settings.phones[0];

  return (
    <>
      <PageHero
        kicker={fil ? "Mga serbisyo" : "Services"}
        title={fil ? "Lahat ng kailangan, sa iisang ospital" : "Everything you need, under one roof"}
        lead={fil ? "Mula sa emergency hanggang sa paggaling sa kuwarto, kasama namin kayo." : "From the emergency room to recovery in your room, we're with you every step."}
      >
        <div className="flex flex-wrap gap-2">
          {db.services.map((s) => (
            <a key={s.id} href={`#${s.slug}`} className="rounded-full border border-white/25 bg-white/10 px-4 py-2 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20">{s.name}</a>
          ))}
        </div>
      </PageHero>

      <section className="container-page grid gap-6 py-20">
        {db.services.map((s, i) => (
          <Tilt key={s.id} className="reveal rounded-[2rem]" max={3}>
            <article id={s.slug} className="grid scroll-mt-28 gap-8 rounded-[2rem] border border-line bg-white p-7 shadow-soft md:grid-cols-[auto_1fr_1fr] md:p-10">
              <span className={`grid h-16 w-16 place-items-center rounded-2xl ${i === 0 ? "bg-er text-white" : "bg-navy text-gold"}`}><Icon name={s.icon} size={30} /></span>
              <div>
                <h2 className="text-2xl font-extrabold">{s.name}</h2>
                <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-mist px-3 py-1 text-[13px] font-semibold text-blue"><Icon name="clock" size={14} /> {s.hours}</p>
                <p className="mt-4 text-[16px] leading-relaxed text-muted">{s.summary}</p>
              </div>
              <ul className="grid content-start gap-3">
                {s.details.map((d) => (
                  <li key={d} className="flex items-start gap-3 rounded-2xl bg-cloud px-4 py-3 text-[15px] font-medium">
                    <Icon name="check" size={18} className="mt-0.5 shrink-0 text-ok" /> {d}
                  </li>
                ))}
              </ul>
            </article>
          </Tilt>
        ))}
      </section>

      <section className="bg-white py-20">
        <div className="container-page">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHeading kicker={fil ? "Mga check-up package" : "Check-up packages"} title={fil ? "Isang bisita, kumpletong check-up" : "One visit, a complete check-up"} />
            <SampleNote />
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {db.packages.map((p) => (
              <div key={p.id} className="reveal card flex flex-col p-6">
                <Icon name={p.icon} size={28} className="text-blue" />
                <h3 className="mt-4 text-lg font-bold">{p.name}</h3>
                <p className="text-[13px] text-muted">{p.forWho}</p>
                <ul className="mt-4 grid flex-1 gap-1.5 text-[14px]">
                  {p.includes.map((x) => <li key={x} className="flex gap-2"><Icon name="check" size={16} className="mt-0.5 shrink-0 text-ok" />{x}</li>)}
                </ul>
                <a href={`tel:${info.tel}`} className="btn btn-ghost mt-6 !text-sm">{fil ? "Tumawag para sa presyo" : "Call for rates"}</a>
              </div>
            ))}
          </div>
          <div className="reveal mt-10 flex flex-wrap gap-3">
            <Link href="/appointment" className="btn btn-primary">{fil ? "Magpa-appointment" : "Request an appointment"} <Icon name="arrow" size={16} /></Link>
            <Link href="/departments" className="btn btn-ghost">{fil ? "Mga departamento" : "See departments"}</Link>
          </div>
        </div>
      </section>
    </>
  );
}
