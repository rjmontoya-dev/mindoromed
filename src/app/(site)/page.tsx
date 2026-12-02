import { acceptedPayers } from "@/components/site/HmoPartners";
import { Hero } from "@/components/site/home/Hero";
import { HmoSection } from "@/components/site/home/HmoSection";
import { PackagesSection } from "@/components/site/home/PackagesSection";
import { StartHere } from "@/components/site/home/StartHere";
import { StoryChapters } from "@/components/site/home/StoryChapters";
import { VisitSlab } from "@/components/site/home/VisitSlab";
import { currentAccreditations } from "@/lib/accreditations";
import { readDb } from "@/lib/db";
import { getDict } from "@/lib/lang";
import { getPageImages, getPageText } from "@/lib/pageTextServer";
import { clinicPhone } from "@/lib/phones";

export default async function HomePage() {
  const { lang, t } = await getDict();
  const fil = lang === "fil";
  const db = readDb();
  const s = db.settings;

  // Verified lines: ER / main 0917 567 8103 and clinic appointments 0917 567 8412.
  const er = s.phones.find((p) => p.emergency) ?? s.phones[0];
  const clinic = clinicPhone(s.phones);

  // Payers: verified only (unconfirmed entries such as Avega stay hidden).
  const accepted = acceptedPayers(db.hmo);
  const payerOptions = [
    ...accepted.filter((h) => h.kind === "government"),
    ...accepted.filter((h) => h.kind !== "government").sort((a, b) => a.name.localeCompare(b.name)),
  ].map((h) => ({ id: h.id, name: h.name, kind: h.kind, note: h.note, noteFil: h.noteFil }));
  const plateLogos = accepted.filter((h) => h.kind !== "government" && h.logo).slice(0, 5);

  // Only accreditations still inside their printed validity (Manila date): an expired one is no longer a verified fact.
  const accreditations = currentAccreditations(s.accreditations);
  const level2 = accreditations.some((a) => a.id === "philhealth-hospital");
  const facts = s.facts ?? [];
  const cacFact = facts.find((f) => f.id === "fact-cac-scoring");

  // Banner and section headings: CMS edits (Website content > Page text > Home) or the defaults.
  const pt = getPageText("home", lang);
  const img = getPageImages("home", lang);

  return (
    <>
      <Hero lang={lang} t={t} text={pt} photo={img.hero} er={er} />
      <StartHere
        fil={fil}
        t={t}
        er={er}
        clinic={clinic}
        payerOptions={payerOptions}
        level2={level2}
        pt={pt}
      />
      <StoryChapters
        fil={fil}
        t={t}
        er={er}
        clinic={clinic}
        departments={db.departments}
        cacFact={cacFact}
        accreditations={accreditations}
        plateLogos={plateLogos}
        pt={pt}
        photos={img}
      />
      <HmoSection fil={fil} t={t} hmo={db.hmo} er={er} pt={pt} />
      <PackagesSection fil={fil} t={t} packages={db.packages} clinic={clinic} pt={pt} />
      <VisitSlab fil={fil} t={t} er={er} address={s.address} landmark={s.landmark} mapQuery={s.mapQuery} pt={pt} />
    </>
  );
}
