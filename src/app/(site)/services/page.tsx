import type { Metadata } from "next";
import Link from "next/link";
import { PageHero, SampleNote, SectionHeading } from "@/components/site/Blocks";
import { Icon } from "@/components/site/Icon";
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
        <nav aria-label={fil ? "Mga serbisyo sa pahinang ito" : "Services on this page"}>
          <ul className="flex flex-wrap gap-2">
            {db.services.map((s) => (
              <li key={s.id}>
                <a href={`#${s.slug}`} className="chip hover:!border-blue hover:!text-blue">{s.name}</a>
              </li>
            ))}
          </ul>
        </nav>
      </PageHero>

      <section aria-label={fil ? "Listahan ng serbisyo" : "Service list"} className="container-page grid gap-6 py-16 md:py-24">
        {db.services.map((s, i) => (
          <div key={s.id} className="reveal rounded-3xl">
            <article id={s.slug} aria-labelledby={`${s.slug}-title`} className="card grid scroll-mt-28 gap-6 p-6 md:grid-cols-[auto_1fr_1fr] md:gap-8 md:p-10">
              <span className={`grid h-16 w-16 place-items-center rounded-2xl text-white shadow-soft ${i === 0 ? "bg-er" : "bg-action"}`}><Icon name={s.icon} size={30} /></span>
              <div>
                <h2 id={`${s.slug}-title`} className="text-2xl font-extrabold text-ink md:text-[1.75rem]">{s.name}</h2>
                <p className="relative mt-3 inline-flex items-center gap-2 rounded-full bg-mist px-3 py-1 text-sm font-semibold text-blue">
                  <Icon name="clock" size={15} /> <span className="visually-hidden">{fil ? "Oras:" : "Hours:"}</span>{s.hours}
                </p>
                <p className="prose-width mt-4 text-[17px] leading-relaxed text-muted">{s.summary}</p>
              </div>
              <ul className="grid content-start gap-2.5" aria-label={fil ? `Kasama sa ${s.name}` : `${s.name} includes`}>
                {s.details.map((d) => (
                  <li key={d} className="flex items-start gap-3 rounded-2xl bg-cloud px-4 py-3 text-base font-medium text-ink">
                    <Icon name="check" size={18} className="mt-1 shrink-0 text-ok" /> {d}
                  </li>
                ))}
              </ul>
            </article>
          </div>
        ))}
      </section>

      <section className="surface-soft py-16 md:py-24">
        <div className="container-page">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHeading kicker={fil ? "Mga check-up package" : "Check-up packages"} title={fil ? "Isang bisita, kumpletong check-up" : "One visit, a complete check-up"} />
            <SampleNote />
          </div>
          <ul className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {db.packages.map((p) => (
              <li key={p.id} className="reveal card flex flex-col p-6">
                <Icon name={p.icon} size={28} className="text-blue" />
                <h3 className="mt-4 text-xl font-bold text-ink">{p.name}</h3>
                <p className="mt-1 text-[15px] text-muted">{p.forWho}</p>
                <ul className="mt-4 grid flex-1 gap-2 text-base text-ink">
                  {p.includes.map((x) => (
                    <li key={x} className="flex items-start gap-2"><Icon name="check" size={16} className="mt-1 shrink-0 text-ok" />{x}</li>
                  ))}
                </ul>
                <a href={`tel:${info.tel}`} className="btn btn-ghost mt-6 relative">
                  <Icon name="phone" size={16} /> {fil ? "Tumawag para sa presyo" : "Call for rates"}
                  <span className="visually-hidden">: {p.name}</span>
                </a>
              </li>
            ))}
          </ul>
          <div className="reveal mt-10 flex flex-wrap gap-3">
            <Link href="/appointment" className="btn btn-primary">{fil ? "Magpa-appointment" : "Request an appointment"} <Icon name="arrow" size={16} /></Link>
            <Link href="/departments" className="btn btn-ghost">{fil ? "Mga departamento" : "See departments"}</Link>
          </div>
        </div>
      </section>
    </>
  );
}
