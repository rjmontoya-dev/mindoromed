import type { Metadata } from "next";
import Link from "next/link";
import { Accent, CardPhoto, PageHero, SampleNote, SectionHeading, heroChip } from "@/components/site/Blocks";
import { Icon } from "@/components/site/Icon";
import { readDb } from "@/lib/db";
import { getLang } from "@/lib/lang";
import { BUILDING, photoFor } from "@/lib/media";

export const metadata: Metadata = { title: "Services" };

export default async function ServicesPage() {
  const fil = (await getLang()) === "fil";
  const db = readDb();
  const info = db.settings.phones[1] ?? db.settings.phones[0];

  return (
    <>
      <PageHero
        kicker={fil ? "Mga serbisyo" : "Services"}
        title={fil ? <>Lahat ng kailangan, sa <Accent>iisang ospital</Accent></> : <>Everything you need, <Accent>under one roof</Accent></>}
        lead={fil ? "Mula sa emergency hanggang sa paggaling sa kuwarto, kasama namin kayo." : "From the emergency room to recovery in your room, we're with you every step."}
        photo={BUILDING.aerialWide}
        photoBadge={{ icon: "siren", title: fil ? "Bukas 24 oras" : "Open 24 hours", text: fil ? "Emergency room, araw-araw" : "Emergency room, every day" }}
      >
        <nav aria-label={fil ? "Mga serbisyo sa pahinang ito" : "Services on this page"}>
          <ul className="flex flex-wrap gap-2">
            {db.services.map((s) => (
              <li key={s.id}>
                <a href={`#${s.slug}`} className={heroChip}>{s.name}</a>
              </li>
            ))}
          </ul>
        </nav>
      </PageHero>

      <section aria-label={fil ? "Listahan ng serbisyo" : "Service list"} className="container-page grid gap-6 py-16 md:grid-cols-2 md:py-24 xl:grid-cols-3">
        {db.services.map((s, i) => (
          <div key={s.id} className="reveal flex rounded-3xl" style={{ ["--reveal-delay" as string]: `${(i % 3) * 70}ms` }}>
            <article id={s.slug} aria-labelledby={`${s.slug}-title`} className="card group flex w-full scroll-mt-28 flex-col overflow-hidden !rounded-3xl transition hover:-translate-y-0.5 hover:shadow-lift">
              <CardPhoto photo={photoFor(s.slug)} />
              <div className="flex flex-1 flex-col p-6 md:p-7">
                {/* Icon tile overlaps the photo edge; it sits on its own solid tile */}
                <span aria-hidden="true" className={`relative -mt-14 grid h-14 w-14 place-items-center rounded-2xl text-white shadow-soft ring-4 ring-surface ${i === 0 ? "bg-er" : "bg-action"}`}>
                  <Icon name={s.icon} size={26} />
                </span>
                <h2 id={`${s.slug}-title`} className="mt-4 text-2xl font-extrabold text-ink">{s.name}</h2>
                <p className="mt-3 inline-flex w-fit items-start gap-2 rounded-2xl bg-mist px-3 py-1.5 text-base font-semibold leading-snug text-blue">
                  <Icon name="clock" size={16} className="mt-0.5 shrink-0" /> <span className="visually-hidden">{fil ? "Oras:" : "Hours:"}</span>{s.hours}
                </p>
                <p className="mt-4 text-[17px] leading-relaxed text-muted">{s.summary}</p>
                <ul className="mt-5 grid content-start gap-2.5 border-t border-line pt-5" aria-label={fil ? `Kasama sa ${s.name}` : `${s.name} includes`}>
                  {s.details.map((d) => (
                    <li key={d} className="flex items-start gap-3 text-base font-medium text-ink">
                      <span aria-hidden="true" className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-mist text-blue">
                        <Icon name="check" size={14} strokeWidth={2.4} />
                      </span>
                      {d}
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          </div>
        ))}
      </section>

      <section className="surface-soft py-16 md:py-24">
        <div className="container-page">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHeading kicker={fil ? "Mga check-up package" : "Check-up packages"} title={fil ? <>Isang bisita, <Accent>kumpletong check-up</Accent></> : <>One visit, a <Accent>complete check-up</Accent></>} />
            <SampleNote />
          </div>
          <ul className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {db.packages.map((p) => (
              <li key={p.id} className="reveal card flex flex-col !rounded-3xl p-6 transition hover:-translate-y-0.5 hover:shadow-lift">
                <span aria-hidden="true" className="grid h-12 w-12 place-items-center rounded-2xl bg-mist text-blue">
                  <Icon name={p.icon} size={24} />
                </span>
                <h3 className="mt-4 text-xl font-bold text-ink">{p.name}</h3>
                <p className="mt-1 text-base text-muted">{p.forWho}</p>
                <ul className="mt-4 grid flex-1 gap-2.5 text-base text-ink">
                  {p.includes.map((x) => (
                    <li key={x} className="flex items-start gap-3">
                      <span aria-hidden="true" className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-mist text-blue">
                        <Icon name="check" size={14} strokeWidth={2.4} />
                      </span>
                      {x}
                    </li>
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
