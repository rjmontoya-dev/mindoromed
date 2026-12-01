import type { Metadata } from "next";
import { PageHero, SectionHeading } from "@/components/site/Blocks";
import { JobList } from "@/components/site/Forms";
import { Icon } from "@/components/site/Icon";
import { readDb } from "@/lib/db";
import { getLang } from "@/lib/lang";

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
        title={fil ? "Sumali sa pamilya ng MMCC" : "Join the MMCC family"}
        lead={fil ? "Naghahanap kami ng mga taong may malasakit at galing." : "We're looking for people with skill and malasakit."}
      />
      <section className="container-page grid gap-4 py-14 md:grid-cols-3">
        {perks.map(([icon, title, body], i) => (
          <div key={title} className="reveal card flex gap-4 p-6" style={{ ["--reveal-delay" as string]: `${i * 70}ms` }}>
            <Icon name={icon} size={26} className="shrink-0 text-blue" />
            <div>
              <p className="font-bold">{title}</p>
              <p className="text-[14px] text-muted">{body}</p>
            </div>
          </div>
        ))}
      </section>
      <section className="container-page max-w-4xl pb-24">
        <SectionHeading kicker={fil ? "Bukas na posisyon" : "Open positions"} title={fil ? `${jobs.length} bakante ngayon` : `${jobs.length} positions open now`} />
        <div className="mt-8">
          {jobs.length ? <JobList jobs={jobs} fil={fil} /> : <p className="card p-8 text-center text-muted">{fil ? "Walang bakante ngayon." : "No open positions right now."}</p>}
        </div>
        <p className="mt-8 text-sm text-muted">
          {fil ? "Maaari ring magpadala ng CV sa" : "You can also email your CV to"} <a className="font-semibold text-blue" href={`mailto:${db.settings.email}`}>{db.settings.email}</a>.
        </p>
      </section>
    </>
  );
}
