import type { Metadata } from "next";
import Image from "next/image";
import { Accent, PageHero } from "@/components/site/Blocks";
import { AppointmentForm } from "@/components/site/Forms";
import { Icon } from "@/components/site/Icon";
import { readDb } from "@/lib/db";
import { getLang } from "@/lib/lang";
import { PHOTOS } from "@/lib/media";

export const metadata: Metadata = { title: "Request an appointment" };

export default async function AppointmentPage(props: PageProps<"/appointment">) {
  const fil = (await getLang()) === "fil";
  const sp = await props.searchParams;
  const db = readDb();
  const info = db.settings.phones[1] ?? db.settings.phones[0];
  const photo = PHOTOS["care-consult"];

  const steps = fil
    ? ["Ipadala ang request", "Tatawagan kayo ng staff para kumpirmahin", "Dumating 15 minuto bago ang oras, dala ang ID at HMO card"]
    : ["Send your request", "Our staff call you to confirm", "Arrive 15 minutes early with your ID and HMO card"];

  return (
    <>
      <PageHero
        kicker={fil ? "Appointment" : "Appointments"}
        title={fil ? <>Magpa-appointment <Accent>sa loob ng isang minuto</Accent></> : <>Request an appointment <Accent>in a minute</Accent></>}
        lead={fil ? "Sabihin kung sino at kailan. Kami na ang tatawag para kumpirmahin." : "Tell us who and when. We'll call you to confirm."}
      />
      <section aria-label={fil ? "Form ng request" : "Request form"} className="container-page grid items-start gap-8 py-16 md:py-24 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-10">
        <AppointmentForm
          departments={db.departments.map((d) => ({ id: d.id, name: d.name }))}
          doctors={db.doctors.map((d) => ({ id: d.id, name: d.name, specialty: d.specialty, departmentId: d.departmentId }))}
          initialDoctor={typeof sp.doctor === "string" ? sp.doctor : undefined}
          fil={fil}
        />
        <aside aria-labelledby="ap-how" className="grid content-start gap-4 lg:sticky lg:top-24">
          <div className="card overflow-hidden">
            {/* Illustrative stock photo; the heading below carries the meaning. */}
            <div className="relative aspect-[16/9] bg-mist">
              <Image src={photo.src} alt="" fill sizes="(min-width: 1024px) 340px, 100vw" className="object-cover" />
            </div>
            <div className="p-6">
              <h2 id="ap-how" className="text-lg font-extrabold">{fil ? "Paano ito gumagana" : "How it works"}</h2>
              <ol className="mt-5 grid gap-4">
                {steps.map((s, i) => (
                  <li key={s} className="flex gap-3">
                    <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-mist text-sm font-extrabold text-blue ring-1 ring-line">{i + 1}</span>
                    <span className="pt-1 text-[17px] font-medium text-ink">{s}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
          <a href={`tel:${info.tel}`} className="card group flex min-h-20 items-center gap-4 p-5 transition hover:-translate-y-0.5 hover:border-blue hover:shadow-lift">
            <span aria-hidden="true" className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-mist text-blue"><Icon name="phone" size={22} /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[16px] text-subtle">{fil ? "Mas gusto tumawag?" : "Prefer to call?"}</span>
              <span className="text-lg font-bold tabular-nums text-ink">{info.display}</span>
            </span>
            <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-action text-white transition-transform group-hover:translate-x-0.5"><Icon name="arrow" size={18} /></span>
          </a>
        </aside>
      </section>
    </>
  );
}
