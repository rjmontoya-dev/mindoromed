import type { Metadata } from "next";
import { PageHero } from "@/components/site/Blocks";
import { AppointmentForm } from "@/components/site/Forms";
import { Icon } from "@/components/site/Icon";
import { readDb } from "@/lib/db";
import { getLang } from "@/lib/lang";

export const metadata: Metadata = { title: "Request an appointment" };

export default async function AppointmentPage(props: PageProps<"/appointment">) {
  const fil = (await getLang()) === "fil";
  const sp = await props.searchParams;
  const db = readDb();
  const info = db.settings.phones[1] ?? db.settings.phones[0];

  const steps = fil
    ? ["Ipadala ang request", "Tatawagan kayo ng staff para kumpirmahin", "Dumating 15 minuto bago ang oras, dala ang ID at HMO card"]
    : ["Send your request", "Our staff call you to confirm", "Arrive 15 minutes early with your ID and HMO card"];

  return (
    <>
      <PageHero
        kicker={fil ? "Appointment" : "Appointments"}
        title={fil ? "Magpa-appointment sa loob ng isang minuto" : "Request an appointment in a minute"}
        lead={fil ? "Sabihin kung sino at kailan. Kami na ang tatawag para kumpirmahin." : "Tell us who and when. We'll call you to confirm."}
      />
      <section aria-label={fil ? "Form ng request" : "Request form"} className="container-page grid gap-10 py-16 md:py-24 lg:grid-cols-[minmax(0,1fr)_340px]">
        <AppointmentForm
          departments={db.departments.map((d) => ({ id: d.id, name: d.name }))}
          doctors={db.doctors.map((d) => ({ id: d.id, name: d.name, specialty: d.specialty, departmentId: d.departmentId }))}
          initialDoctor={typeof sp.doctor === "string" ? sp.doctor : undefined}
          fil={fil}
        />
        <aside aria-labelledby="ap-how" className="grid content-start gap-4">
          <div className="card p-6">
            <h2 id="ap-how" className="text-lg font-extrabold">{fil ? "Paano ito gumagana" : "How it works"}</h2>
            <ol className="mt-5 grid gap-5">
              {steps.map((s, i) => (
                <li key={s} className="flex gap-3">
                  <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-action text-sm font-extrabold text-white">{i + 1}</span>
                  <span className="pt-1 text-[17px] font-medium text-ink">{s}</span>
                </li>
              ))}
            </ol>
          </div>
          <a href={`tel:${info.tel}`} className="card flex items-center gap-4 p-6 transition hover:border-blue">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-mist text-blue"><Icon name="phone" size={22} /></span>
            <span>
              <span className="block text-sm text-subtle">{fil ? "Mas gusto tumawag?" : "Prefer to call?"}</span>
              <span className="text-lg font-bold tabular-nums text-ink">{info.display}</span>
            </span>
          </a>
        </aside>
      </section>
    </>
  );
}
