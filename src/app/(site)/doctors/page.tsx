import type { Metadata } from "next";
import { parseHeadline, sectionText } from "@/lib/pageText";
import { getPageImages, getPageText } from "@/lib/pageTextServer";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Breadcrumb, PageHero, Section, Steps } from "@/components/site/Blocks";
import { DoctorDirectory } from "@/components/site/DoctorDirectory";
import { Icon } from "@/components/site/Icon";
import { Magnetic } from "@/components/site/motion/Magnetic";
import { acceptedPayers } from "@/components/site/HmoPartners";
import { HeroDoctors } from "@/components/site/pages/doctors/HeroDoctors";
import { getCondition } from "@/lib/conditions";
import { readDb } from "@/lib/db";
import { doctorSlug } from "@/lib/doctors";
import { DAY_ORDER } from "@/lib/format";
import { getLang, langMetadata } from "@/lib/lang";

export function generateMetadata(): Promise<Metadata> {
  return langMetadata(
    {
      title: "Find a doctor",
      description: "Find a doctor at Mindoro Medical Center-Calapan by name, department or specialty, and see clinic days and the HMOs they accept.",
    },
    {
      title: "Maghanap ng doktor",
      description: "Maghanap ng doktor sa Mindoro Medical Center-Calapan ayon sa pangalan, departamento o specialty, at tingnan ang araw ng klinika at ang tinatanggap na HMO.",
    },
  );
}

const str = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

export default async function DoctorsPage(props: PageProps<"/doctors">) {
  const fil = (await getLang()) === "fil";
  // Banner words: CMS edit (Website content > Page text) or the default.
  const pt = getPageText("doctors", fil ? "fil" : "en");
  const img = getPageImages("doctors", fil ? "fil" : "en");
  const head = parseHeadline(pt.title);
  const sp = await props.searchParams;
  const db = readDb();

  // Old links opened a dialog with /doctors?d=<id>; profiles now have their own page.
  const legacy = str(sp.d);
  if (legacy) {
    const doc = db.doctors.find((d) => d.id === legacy);
    if (doc) redirect(`/doctors/${doctorSlug(doc)}`);
  }

  const dayParam = str(sp.day);
  const day = DAY_ORDER.find((x) => x === dayParam);
  const hmo = str(sp.hmo) === "1";

  // Phone lines by number (verified in seed.ts): the clinic appointments line for doctor questions.
  const clinicLine = db.settings.phones.find((p) => p.tel === "+639175678412") ?? db.settings.phones.find((p) => !p.emergency) ?? db.settings.phones[0];

  // Counts describe the records on this page; the roster is sample data, and the labels say so.

  // Accepted payers' logos for the cards (verified only, PhilHealth first).
  const accepted = acceptedPayers(db.hmo).filter((h) => h.logo);
  const hmoLogos = [...accepted.filter((h) => h.kind === "government"), ...accepted.filter((h) => h.kind !== "government")].map((h) => ({ id: h.id, name: h.name, logo: h.logo as string }));

  // Condition names (EN + FIL) per doctor, so "asthma" or "hika" finds the right doctors.
  const searchExtra: Record<string, string> = {};
  for (const d of db.doctors) {
    const names = (d.conditionSlugs ?? []).flatMap((slug) => {
      const c = getCondition(slug);
      return c ? [c.name.en, c.name.fil] : [];
    });
    if (names.length) searchExtra[d.id] = names.join(" ");
  }

  const steps = fil
    ? [
        { title: "Hanapin ang doktor", body: "Maghanap ayon sa pangalan, espesyalidad o kondisyon, o i-filter ayon sa araw ng clinic.", icon: "search" },
        { title: "Mag-request", body: "Gamitin ang form para sa appointment request, o tumawag sa linya ng clinic.", icon: "send" },
        { title: "Tatawagan namin kayo", body: "Tatawagan kayo ng aming staff para kumpirmahin ang araw at oras.", icon: "phone" },
        { title: "Sa araw ng konsulta", body: "Dalhin ang valid ID, at ang HMO card kung mayroon.", icon: "card" },
      ]
    : [
        { title: "Find your doctor", body: "Search by name, specialty or condition, or filter by clinic day.", icon: "search" },
        { title: "Send a request", body: "Use the appointment request form, or call the clinic line.", icon: "send" },
        { title: "We call to confirm", body: "Our staff call you to confirm the day and time.", icon: "phone" },
        { title: "On the day", body: "Bring a valid ID, and your HMO card if you have one.", icon: "card" },
      ];

  return (
    <>
      <PageHero
        variant="directory"
        tight
        breadcrumb={<Breadcrumb fil={fil} items={[{ label: fil ? "Mga doktor" : "Doctors" }]} />}
        kicker={pt.kicker}
        titleText={head.text}
        accent={head.accent}
        lead={pt.lead}
        actions={
          <>
            <Magnetic>
              <Link href="/appointment" className="btn btn-primary group">
                <Icon name="calendar" size={18} /> {fil ? "Mag-request ng appointment" : "Request an appointment"}
                <Icon name="arrow" size={18} className="arrow-nudge" />
              </Link>
            </Magnetic>
            {clinicLine ? (
              <a href={`tel:${clinicLine.tel}`} className="btn btn-ghost">
                <Icon name="phone" size={18} />
                <span className="visually-hidden">{fil ? "Tumawag sa clinic:" : "Call the clinic:"} </span>
                <span className="tabular-nums">{clinicLine.display}</span>
              </a>
            ) : null}
          </>
        }
        // Two doctors in a blue panel beside the title (from 768px; on phones
        // the search panel comes right after the lead).
        media={
          <div className="max-md:hidden">
            <HeroDoctors fil={fil} left={img.doctorLeft} right={img.doctorRight} />
          </div>
        }
        watermark="MMCC"
        fil={fil}
      />

      <DoctorDirectory
        key={`${str(sp.q) ?? ""}|${str(sp.dept) ?? ""}|${str(sp.specialty) ?? ""}|${day ?? ""}|${hmo ? 1 : 0}`}
        doctors={db.doctors}
        departments={db.departments.map((d) => ({ id: d.id, name: d.name }))}
        lang={fil ? "fil" : "en"}
        hmoLogos={hmoLogos}
        clinic={clinicLine ? { tel: clinicLine.tel, display: clinicLine.display } : undefined}
        searchExtra={searchExtra}
        initialQuery={str(sp.q)}
        initialDepartment={str(sp.dept)}
        initialSpecialty={str(sp.specialty)}
        initialDay={day}
        initialHmo={hmo}
      />

      <Section
        id="how-to-see"
        {...sectionText(pt, "how-to-see")}
        tone="cloud"
        index="02"
        headLayout="split"
        actions={
          <Link href="/appointment" className="btn btn-ghost group">
            {fil ? "Buksan ang request form" : "Open the request form"} <Icon name="arrow" size={18} className="arrow-nudge" />
          </Link>
        }
        className="border-t border-line"
      >
        <Steps variant="cards" items={steps} accent="gold" />
      </Section>
    </>
  );
}
