import { payerCount } from "@/lib/hmoNames";
import { acceptedPayers } from "@/components/site/HmoPartners";
import { ConditionsTeaser } from "@/components/site/home/ConditionsTeaser";
import { Hero } from "@/components/site/home/Hero";
import { HmoSection } from "@/components/site/home/HmoSection";
import { OnTheRecord } from "@/components/site/home/OnTheRecord";
import { PackagesSection } from "@/components/site/home/PackagesSection";
import { PromiseFigures } from "@/components/site/home/PromiseFigures";
import { StartHere } from "@/components/site/home/StartHere";
import { StatusTicker } from "@/components/site/home/StatusTicker";
import { StoriesSection } from "@/components/site/home/StoriesSection";
import { StoryChapters } from "@/components/site/home/StoryChapters";
import { VisitSlab } from "@/components/site/home/VisitSlab";
import { currentAccreditations } from "@/lib/accreditations";
import { readDb } from "@/lib/db";
import { getDict } from "@/lib/lang";
import { clinicPhone } from "@/lib/phones";
import { manilaToday } from "@/components/site/pages/doctors/schedule";

export default async function HomePage() {
  const { lang, t } = await getDict();
  const fil = lang === "fil";
  const db = readDb();
  const s = db.settings;

  // Verified lines: ER / main 0917 567 8103 and clinic appointments 0917 567 8412.
  const er = s.phones.find((p) => p.emergency) ?? s.phones[0];
  const clinic = clinicPhone(s.phones);
  const today = manilaToday();
  const onToday = db.doctors.filter((d) => d.schedule.some((x) => x.day === today && d.departmentId !== "dep-er"));

  // Payers: verified only (unconfirmed entries such as Avega stay hidden).
  const payers = payerCount(db.hmo);
  const accepted = acceptedPayers(db.hmo);
  const payerOptions = [
    ...accepted.filter((h) => h.kind === "government"),
    ...accepted.filter((h) => h.kind !== "government").sort((a, b) => a.name.localeCompare(b.name)),
  ].map((h) => ({ id: h.id, name: h.name, kind: h.kind, note: h.note, noteFil: h.noteFil }));
  const plateLogos = accepted.filter((h) => h.kind !== "government" && h.logo).slice(0, 4);

  const hours = s.stats.find((x) => /hours/i.test(x.label))?.value;
  const beds = s.stats.find((x) => /beds/i.test(x.label))?.value;
  // Only accreditations still inside their printed validity (Manila date): an expired one is no longer a verified fact.
  const accreditations = currentAccreditations(s.accreditations);
  const level2 = accreditations.some((a) => a.id === "philhealth-hospital");
  const facts = s.facts ?? [];
  const cacFact = facts.find((f) => f.id === "fact-cac-scoring");
  // Only the real (sourced) post on home; sample posts stay on /news under their own note.
  const realPost = db.news
    .filter((n) => n.status === "published" && !n.sample)
    .sort((a, b) => b.date.localeCompare(a.date))[0];

  return (
    <>
      <Hero lang={lang} t={t} er={er} beds={beds} payers={payers} level2={level2} />
      <StartHere
        fil={fil}
        t={t}
        er={er}
        clinic={clinic}
        address={s.address}
        landmark={s.landmark}
        mapQuery={s.mapQuery}
        payerOptions={payerOptions}
        level2={level2}
      />
      <StatusTicker fil={fil} beds={beds} payers={payers} accreditations={accreditations} />
      <StoryChapters
        fil={fil}
        t={t}
        er={er}
        clinic={clinic}
        onToday={onToday}
        today={today}
        departments={db.departments}
        cacFact={cacFact}
        accreditations={accreditations}
        plateLogos={plateLogos}
      />
      <HmoSection fil={fil} t={t} hmo={db.hmo} er={er} />
      <PromiseFigures fil={fil} t={t} hours={hours} beds={beds} payers={payers} accreditationCount={accreditations.length} />
      <ConditionsTeaser fil={fil} er={er} departments={db.departments} />
      <PackagesSection fil={fil} t={t} packages={db.packages} clinic={clinic} />
      <StoriesSection fil={fil} t={t} stories={db.stories} />
      <OnTheRecord fil={fil} t={t} facts={facts} realPost={realPost} facebook={s.facebook} />
      <VisitSlab fil={fil} t={t} er={er} clinic={clinic} address={s.address} landmark={s.landmark} mapQuery={s.mapQuery} />
    </>
  );
}
