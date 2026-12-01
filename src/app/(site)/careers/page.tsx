import type { Metadata } from "next";
import { Accent, PageHero, SectionHeading } from "@/components/site/Blocks";
import { JobList } from "@/components/site/Forms";
import { Icon } from "@/components/site/Icon";
import { readDb } from "@/lib/db";
import { getLang } from "@/lib/lang";
import { PHOTOS } from "@/lib/media";

export const metadata: Metadata = { title: "Careers" };

export default async function CareersPage() {
  const fil = (await getLang()) === "fil";
  const db = readDb();
  const jobs = db.jobs.filter((j) => j.open);

  const perks = fil
    ? [["badge", "Training", "Regular na BLS, ACLS at skills training"], ["users", "Team na nagtutulungan", "Mga doktor at nars na magkakasama"], ["pin", "Malapit sa bahay", "Magtrabaho sa Mindoro, hindi na kailangang lumuwas"]]
    : [["badge", "Training", "Regular BLS, ACLS and skills training"], ["users", "A team that helps", "Doctors and nurses who work side by side"], ["pin", "Close to home", "Build your career in Mindoro, no need to move away"]];

  return (
    <>
      <PageHero
        kicker={fil ? "Trabaho" : "Careers"}
        title={fil ? <>Sumali sa <Accent>pamilya ng MMCC</Accent></> : <>Join the <Accent>MMCC family</Accent></>}
        lead={fil ? "Naghahanap kami ng mga taong may malasakit at galing." : "We're looking for people with skill and malasakit."}
        photo={PHOTOS["care-team"]}
        photoBadge={{ icon: "pin", title: fil ? "Malapit sa bahay" : "Close to home", text: fil ? "Magtrabaho sa Mindoro" : "Build your career in Mindoro" }}
      />
      <section aria-labelledby="why-mmcc" className="container-page pt-16 md:pt-24">
        <h2 id="why-mmcc" className="visually-hidden">{fil ? "Bakit MMCC" : "Why work at MMCC"}</h2>
        <ul className="grid gap-4 md:grid-cols-3">
          {perks.map(([icon, title, body], i) => (
            <li key={title} className="reveal card flex gap-4 p-6 transition hover:-translate-y-0.5 hover:shadow-lift" style={{ ["--reveal-delay" as string]: `${i * 70}ms` }}>
              <span aria-hidden="true" className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-mist text-blue ring-1 ring-line"><Icon name={icon} size={24} /></span>
              <div>
                <h3 className="text-lg font-bold text-ink">{title}</h3>
                <p className="mt-1 text-[17px] text-muted">{body}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="open-positions" className="container-page max-w-4xl py-16 md:py-24">
        <div id="open-positions">
          <SectionHeading kicker={fil ? "Bukas na posisyon" : "Open positions"} title={fil ? `${jobs.length} bakante ngayon` : `${jobs.length} positions open now`} />
        </div>
        <div className="mt-8">
          {jobs.length ? <JobList jobs={jobs} fil={fil} /> : <p className="card p-8 text-center text-[17px] text-muted">{fil ? "Walang bakante ngayon." : "No open positions right now."}</p>}
        </div>
        <div className="mt-8 flex flex-wrap items-center gap-4 rounded-3xl border border-line bg-mist p-5 md:p-6">
          <span aria-hidden="true" className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-surface text-blue ring-1 ring-line"><Icon name="mail" size={22} /></span>
          <p className="prose-width min-w-0 flex-1 text-[17px] text-muted">
            {fil ? "Maaari ring magpadala ng CV sa" : "You can also email your CV to"}{" "}
            <a className="inline-block break-all py-2 font-semibold text-blue underline underline-offset-4" href={`mailto:${db.settings.email}`}>{db.settings.email}</a>.
          </p>
        </div>
      </section>
    </>
  );
}
