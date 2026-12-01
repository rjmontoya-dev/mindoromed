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

  return (
    <>
      <PageHero
        kicker={fil ? "Mga departamento" : "Departments"}
        title={fil ? "Anim na departamento, iisang pangako" : "Six departments, one promise of care"}
        lead={fil ? "Alamin kung ano ang saklaw ng bawat departamento at kailan sila bukas." : "See what each department covers, where to find it, and when it is open."}
      />

      <div className="container-page grid gap-10 py-16 lg:grid-cols-[240px_1fr]">
        <nav className="hidden lg:block" aria-label="Departments">
          <ul className="sticky top-28 grid gap-1">
            {db.departments.map((d) => (
              <li key={d.id}>
                <a href={`#${d.slug}`} className="flex items-center gap-3 rounded-2xl px-4 py-3 text-[15px] font-semibold text-muted transition hover:bg-white hover:text-navy hover:shadow-soft">
                  <Icon name={d.icon} size={18} /> {d.name}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="grid gap-8">
          {db.departments.map((d) => {
            const doctors = db.doctors.filter((doc) => doc.departmentId === d.id);
            return (
              <section key={d.id} id={d.slug} className="reveal scroll-mt-28 overflow-hidden rounded-[2rem] border border-line bg-white shadow-soft">
                <div className="hero-bg relative flex items-center gap-5 p-7 text-white md:p-9">
                  <div className="petal-pattern absolute inset-0 opacity-40" />
                  <span className={`relative grid h-16 w-16 shrink-0 place-items-center rounded-2xl ${d.id === "dep-er" ? "bg-er" : "bg-white/15"} text-white`}><Icon name={d.icon} size={30} /></span>
                  <div className="relative">
                    <h2 className="text-2xl font-extrabold md:text-3xl">{d.name}</h2>
                    <p className="mt-1 text-white/75">{d.summary}</p>
                  </div>
                </div>
                <div className="grid gap-8 p-7 md:grid-cols-2 md:p-9">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-blue">{fil ? "Saklaw" : "What it covers"}</h3>
                    <ul className="mt-4 grid gap-2.5">
                      {d.covers.map((c) => (
                        <li key={c} className="flex items-center gap-3 text-[15px]"><span className="h-2 w-2 rounded-full bg-gold" />{c}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="grid content-start gap-4">
                    <div className="rounded-2xl bg-mist p-4">
                      <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue"><Icon name="clock" size={14} /> {fil ? "Oras" : "Hours"}</p>
                      <p className="mt-1 font-semibold">{d.hours}</p>
                    </div>
                    <div className="rounded-2xl bg-mist p-4">
                      <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue"><Icon name="pin" size={14} /> {fil ? "Lokasyon" : "Where"}</p>
                      <p className="mt-1 font-semibold">{d.location}</p>
                    </div>
                  </div>
                </div>
                {doctors.length ? (
                  <div className="border-t border-line px-7 py-6 md:px-9">
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">{fil ? "Mga doktor" : "Doctors"} <span className="sample-tag ml-2 align-middle">Sample</span></p>
                    <div className="mt-4 flex flex-wrap gap-3">
                      {doctors.map((doc) => (
                        <Link key={doc.id} href={`/doctors?d=${doc.id}`} className="flex items-center gap-3 rounded-full border border-line py-1.5 pl-1.5 pr-4 transition hover:border-sky hover:bg-mist">
                          <DoctorAvatar doctor={doc} size={36} />
                          <span className="text-sm font-semibold">{doc.name}</span>
                        </Link>
                      ))}
                    </div>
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
