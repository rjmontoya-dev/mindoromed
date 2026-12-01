import type { Metadata } from "next";
import Link from "next/link";
import { DoctorAvatar, PageHero } from "@/components/site/Blocks";
import { Icon } from "@/components/site/Icon";
import { readDb } from "@/lib/db";
import { getLang } from "@/lib/lang";

export const metadata: Metadata = { title: "Departments" };

export default async function DepartmentsPage() {
  const fil = (await getLang()) === "fil";
  const db = readDb();
  const navLabel = fil ? "Mga departamento sa pahinang ito" : "Departments on this page";

  return (
    <>
      <PageHero
        kicker={fil ? "Mga departamento" : "Departments"}
        title={fil ? "Anim na departamento, iisang pangako" : "Six departments, one promise of care"}
        lead={fil ? "Alamin kung ano ang saklaw ng bawat departamento at kailan sila bukas." : "See what each department covers, where to find it, and when it is open."}
      >
        {/* Jump links for phones and tablets; large screens get the side list. */}
        <nav aria-label={navLabel} className="lg:hidden">
          <ul className="flex flex-wrap gap-2">
            {db.departments.map((d) => (
              <li key={d.id}>
                <a href={`#${d.slug}`} className="chip hover:!border-blue hover:!text-blue">
                  <Icon name={d.icon} size={16} className="text-blue" /> {d.name}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </PageHero>

      <div className="container-page grid gap-10 py-16 md:py-24 lg:grid-cols-[240px_1fr]">
        <nav className="hidden lg:block" aria-label={navLabel}>
          <ul className="sticky top-28 grid gap-1">
            {db.departments.map((d) => (
              <li key={d.id}>
                <a href={`#${d.slug}`} className="flex min-h-12 items-center gap-3 rounded-2xl px-4 py-3 text-base font-semibold text-muted transition hover:bg-surface hover:text-blue hover:shadow-soft">
                  <Icon name={d.icon} size={18} className="shrink-0" /> {d.name}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="grid min-w-0 gap-8">
          {db.departments.map((d) => {
            const doctors = db.doctors.filter((doc) => doc.departmentId === d.id);
            const titleId = `${d.slug}-title`;
            return (
              <section key={d.id} id={d.slug} aria-labelledby={titleId} className="reveal card scroll-mt-28 overflow-hidden">
                <div className="flex items-center gap-4 border-b border-line bg-gradient-to-br from-surface via-mist to-glass/60 p-6 md:gap-5 md:p-9">
                  <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-white shadow-soft md:h-16 md:w-16 ${d.id === "dep-er" ? "bg-er" : "bg-action"}`}>
                    <Icon name={d.icon} size={28} />
                  </span>
                  <div className="min-w-0">
                    <h2 id={titleId} className="text-2xl font-extrabold text-ink md:text-3xl">{d.name}</h2>
                    <p className="prose-width mt-1.5 text-[17px] leading-relaxed text-muted">{d.summary}</p>
                  </div>
                </div>
                <div className="grid gap-8 p-6 md:grid-cols-2 md:p-9">
                  <div>
                    <h3 className="text-sm font-bold uppercase tracking-[0.12em] text-blue">{fil ? "Saklaw" : "What it covers"}</h3>
                    <ul className="mt-4 grid gap-2.5">
                      {d.covers.map((c) => (
                        <li key={c} className="flex items-start gap-3 text-base text-ink">
                          <span aria-hidden="true" className="mt-[0.6rem] h-2 w-2 shrink-0 rounded-full bg-blue" />
                          {c}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <dl className="grid content-start gap-4">
                    <div className="rounded-2xl bg-mist p-4">
                      <dt className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-blue"><Icon name="clock" size={15} /> {fil ? "Oras" : "Hours"}</dt>
                      <dd className="mt-1 text-base font-semibold text-ink">{d.hours}</dd>
                    </div>
                    <div className="rounded-2xl bg-mist p-4">
                      <dt className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-blue"><Icon name="pin" size={15} /> {fil ? "Lokasyon" : "Where"}</dt>
                      <dd className="mt-1 text-base font-semibold text-ink">{d.location}</dd>
                    </div>
                  </dl>
                </div>
                {doctors.length ? (
                  <div className="border-t border-line px-6 py-6 md:px-9">
                    <h3 className="flex flex-wrap items-center gap-2 text-sm font-bold uppercase tracking-[0.12em] text-subtle">
                      {fil ? "Mga doktor" : "Doctors"} <span className="sample-tag">Sample</span>
                    </h3>
                    <ul className="mt-4 flex flex-wrap gap-3">
                      {doctors.map((doc) => (
                        <li key={doc.id}>
                          <Link href={`/doctors?d=${doc.id}`} className="flex min-h-12 items-center gap-3 rounded-full border-[1.5px] border-field bg-surface py-1.5 pl-1.5 pr-4 text-ink transition hover:border-blue hover:bg-mist hover:text-blue">
                            <span aria-hidden="true" className="flex shrink-0"><DoctorAvatar doctor={doc} size={36} /></span>
                            <span className="text-[15px] font-semibold">{doc.name}</span>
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
