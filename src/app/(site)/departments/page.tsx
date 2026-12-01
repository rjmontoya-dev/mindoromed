import type { Metadata } from "next";
import Link from "next/link";
import { Accent, CardPhoto, DoctorAvatar, PageHero, heroChip } from "@/components/site/Blocks";
import { Icon } from "@/components/site/Icon";
import { readDb } from "@/lib/db";
import { getLang } from "@/lib/lang";
import { BUILDING, photoFor } from "@/lib/media";

export const metadata: Metadata = { title: "Departments" };

export default async function DepartmentsPage() {
  const fil = (await getLang()) === "fil";
  const db = readDb();
  const navLabel = fil ? "Mga departamento sa pahinang ito" : "Departments on this page";

  return (
    <>
      <PageHero
        kicker={fil ? "Mga departamento" : "Departments"}
        title={fil ? <>Anim na departamento, <Accent>iisang pangako</Accent></> : <>Six departments, <Accent>one promise of care</Accent></>}
        lead={fil ? "Alamin kung ano ang saklaw ng bawat departamento at kailan sila bukas." : "See what each department covers, where to find it, and when it is open."}
        photo={BUILDING.wing}
        photoBadge={{
          icon: "stethoscope",
          title: fil ? `${db.departments.length} na departamento` : `${db.departments.length} departments`,
          text: fil ? "Bukas 24 oras ang emergency room" : "Emergency room open 24 hours",
        }}
      >
        {/* Jump links for phones and tablets; large screens get the side list. */}
        <nav aria-label={navLabel} className="lg:hidden">
          <ul className="flex flex-wrap gap-2">
            {db.departments.map((d) => (
              <li key={d.id}>
                <a href={`#${d.slug}`} className={heroChip}>
                  <Icon name={d.icon} size={16} className="text-blue" /> {d.name}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </PageHero>

      <div className="container-page grid gap-10 py-16 md:py-24 lg:grid-cols-[250px_1fr]">
        <nav className="hidden lg:block" aria-label={navLabel}>
          <ul className="card sticky top-28 grid gap-1 !rounded-3xl p-2">
            {db.departments.map((d) => (
              <li key={d.id}>
                <a href={`#${d.slug}`} className="group flex min-h-12 items-center gap-3 rounded-2xl px-3 py-2.5 text-base font-semibold text-muted transition hover:bg-mist hover:text-blue">
                  <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-mist text-blue transition group-hover:bg-surface">
                    <Icon name={d.icon} size={18} />
                  </span>
                  {d.name}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="grid min-w-0 gap-8">
          {db.departments.map((d) => {
            const doctors = db.doctors.filter((doc) => doc.departmentId === d.id);
            const titleId = `${d.slug}-title`;
            const isEr = d.id === "dep-er";
            return (
              <section key={d.id} id={d.slug} aria-labelledby={titleId} className="reveal card group scroll-mt-28 overflow-hidden !rounded-3xl">
                <CardPhoto photo={photoFor(d.slug)} aspect="aspect-[16/9] sm:aspect-[21/9]" sizes="(min-width: 1248px) 54rem, (min-width: 1024px) 70vw, 100vw" />
                <div className="border-b border-line px-6 pb-6 md:px-9 md:pb-8">
                  {/* Icon tile overlaps the photo edge; it sits on its own solid tile */}
                  <span aria-hidden="true" className={`relative -mt-8 grid h-16 w-16 place-items-center rounded-2xl text-white shadow-soft ring-4 ring-surface ${isEr ? "bg-er" : "bg-action"}`}>
                    <Icon name={d.icon} size={28} />
                  </span>
                  <h2 id={titleId} className="mt-4 text-2xl font-extrabold text-ink md:text-3xl">{d.name}</h2>
                  <p className="prose-width mt-1.5 text-[17px] leading-relaxed text-muted">{d.summary}</p>
                </div>
                <div className="grid gap-8 p-6 md:grid-cols-2 md:p-9">
                  <div>
                    <h3 className="text-sm font-bold uppercase tracking-[0.12em] text-blue">{fil ? "Saklaw" : "What it covers"}</h3>
                    <ul className="mt-4 grid gap-2.5">
                      {d.covers.map((c) => (
                        <li key={c} className="flex items-start gap-3 text-base text-ink">
                          <span aria-hidden="true" className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-mist text-blue">
                            <Icon name="check" size={14} strokeWidth={2.4} />
                          </span>
                          {c}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <dl className="grid content-start gap-3">
                    <div className="flex items-start gap-3 rounded-2xl border border-line bg-mist p-4">
                      <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-surface text-blue"><Icon name="clock" size={18} /></span>
                      <div className="min-w-0">
                        <dt className="text-sm font-bold uppercase tracking-wider text-blue">{fil ? "Oras" : "Hours"}</dt>
                        <dd className="mt-0.5 text-base font-semibold text-ink">{d.hours}</dd>
                      </div>
                    </div>
                    <div className="flex items-start gap-3 rounded-2xl border border-line bg-mist p-4">
                      <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-surface text-blue"><Icon name="pin" size={18} /></span>
                      <div className="min-w-0">
                        <dt className="text-sm font-bold uppercase tracking-wider text-blue">{fil ? "Lokasyon" : "Where"}</dt>
                        <dd className="mt-0.5 text-base font-semibold text-ink">{d.location}</dd>
                      </div>
                    </div>
                  </dl>
                </div>
                {doctors.length ? (
                  <div className="border-t border-line bg-cloud/60 px-6 py-6 md:px-9">
                    <h3 className="flex flex-wrap items-center gap-2 text-sm font-bold uppercase tracking-[0.12em] text-subtle">
                      {fil ? "Mga doktor" : "Doctors"} <span className="sample-tag">{fil ? "Halimbawa" : "Sample"}</span>
                    </h3>
                    <ul className="mt-4 flex flex-wrap gap-3">
                      {doctors.map((doc) => (
                        <li key={doc.id}>
                          <Link href={`/doctors?d=${doc.id}`} className="flex min-h-12 items-center gap-3 rounded-full border-[1.5px] border-field bg-surface py-1.5 pl-1.5 pr-4 text-ink transition hover:border-blue hover:bg-mist hover:text-blue">
                            <span aria-hidden="true" className="flex shrink-0"><DoctorAvatar doctor={doc} size={36} /></span>
                            <span className="text-base font-semibold">{doc.name}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </section>
            );
          })}
        </div>
      </div>
    </>
  );
}
