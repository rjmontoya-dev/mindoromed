import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Breadcrumb, CtaSlab, HeroFacts, PageHero, Section, Steps, type HeroFact } from "@/components/site/Blocks";
import { ChatButton } from "@/components/site/ChatButton";
import { DoctorDirectory } from "@/components/site/DoctorDirectory";
import { Icon } from "@/components/site/Icon";
import { CopyNumber } from "@/components/site/motion/CopyNumber";
import { Magnetic } from "@/components/site/motion/Magnetic";
import { manilaToday } from "@/components/site/pages/doctors/schedule";
import { getCondition } from "@/lib/conditions";
import { readDb } from "@/lib/db";
import { DAY_LABELS, doctorSlug } from "@/lib/doctors";
import { DAY_ORDER } from "@/lib/format";
import { getLang, langMetadata } from "@/lib/lang";

export function generateMetadata(): Promise<Metadata> {
  return langMetadata(
    {
      title: "Find a doctor",
      description: "Find a doctor at Mindoro Medical Center-Calapan by name, department or specialty, and see clinic days, hours and rooms.",
    },
    {
      title: "Maghanap ng doktor",
      description: "Maghanap ng doktor sa Mindoro Medical Center-Calapan ayon sa pangalan, departamento o specialty, at tingnan ang araw, oras at kuwarto ng klinika.",
    },
  );
}

const str = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

export default async function DoctorsPage(props: PageProps<"/doctors">) {
  const fil = (await getLang()) === "fil";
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
  const today = manilaToday();

  // Phone lines by number (verified in seed.ts): the clinic appointments line for doctor questions.
  const clinicLine = db.settings.phones.find((p) => p.tel === "+639175678412") ?? db.settings.phones.find((p) => !p.emergency) ?? db.settings.phones[0];

  // Counts describe the records on this page; the roster is sample data, and the labels say so.
  const allSample = db.doctors.length > 0 && db.doctors.every((d) => d.sample);
  const inClinicToday = db.doctors.filter((d) => d.schedule.some((s) => s.day === today)).length;
  const acceptHmo = db.doctors.filter((d) => d.acceptsHmo).length;
  const todayName = fil ? DAY_LABELS[today].fil : DAY_LABELS[today].en;
  const docWord = (n: number) => (fil ? "doktor" : n === 1 ? "doctor" : "doctors");
  const facts: HeroFact[] = [
    {
      icon: "stethoscope",
      label: allSample ? (fil ? "Halimbawang listahan" : "Sample roster") : fil ? "Mga doktor" : "Doctors",
      value: `${db.doctors.length} ${docWord(db.doctors.length)}`,
    },
    {
      icon: "calendar",
      tone: "ok",
      label: fil ? `May clinic ngayong ${todayName}` : `In clinic today, ${todayName}`,
      value: `${inClinicToday} ${docWord(inClinicToday)}`,
      href: `/doctors?day=${today}#doctor-results`,
    },
    {
      icon: "card",
      label: fil ? "Tumatanggap ng HMO" : "Accept HMO",
      value: `${acceptHmo} ${docWord(acceptHmo)}`,
      href: "/doctors?hmo=1#doctor-results",
    },
  ];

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
        breadcrumb={<Breadcrumb fil={fil} items={[{ label: fil ? "Mga doktor" : "Doctors" }]} />}
        kicker={fil ? "Mga doktor" : "Find a doctor"}
        titleText={fil ? "Hanapin ang tamang doktor" : "Find the right doctor"}
        accent={2}
        lead={
          fil
            ? "Maghanap ayon sa pangalan, departamento o espesyalidad. Tingnan ang profile, araw at oras ng clinic, at kung tumatanggap ng HMO."
            : "Search by name, department or specialty. See each doctor's profile, clinic days and hours, and whether they accept HMO."
        }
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
        // Facts sit beside the title from 768px; on phones the search panel comes right after the lead.
        media={<HeroFacts facts={facts} layout="grid" className="max-md:hidden lg:grid-cols-1 xl:grid-cols-1" />}
        watermark="MMCC"
        fil={fil}
      />

      <DoctorDirectory
        key={`${str(sp.q) ?? ""}|${str(sp.dept) ?? ""}|${str(sp.specialty) ?? ""}|${day ?? ""}|${hmo ? 1 : 0}`}
        doctors={db.doctors}
        departments={db.departments.map((d) => ({ id: d.id, name: d.name }))}
        lang={fil ? "fil" : "en"}
        today={today}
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
        tone="cloud"
        index="02"
        kicker={fil ? "Paano magpakonsulta" : "How it works"}
        title={fil ? "Mula paghahanap hanggang konsulta" : "From search to consultation"}
        accent={1}
        headLayout="split"
        lead={
          fil
            ? "Ipadala ang request online o tumawag, at tatawagan kayo ng aming staff para kumpirmahin ang araw at oras."
            : "Send a request online or call, and our staff call you back to confirm the day and time."
        }
        actions={
          <Link href="/appointment" className="btn btn-ghost group">
            {fil ? "Buksan ang request form" : "Open the request form"} <Icon name="arrow" size={18} className="arrow-nudge" />
          </Link>
        }
        className="border-t border-line"
      >
        <Steps variant="cards" items={steps} />
      </Section>

      <CtaSlab
        id="doctors-cta"
        kicker={fil ? "Kailangan ng tulong?" : "Need help choosing?"}
        title={fil ? "Tutulungan namin kayong pumili" : "Let us help you choose"}
        accent={1}
        lead={
          fil
            ? "Itanong sa aming assistant ang inyong alalahanin, o tumawag sa linya ng clinic para sa appointment."
            : "Ask our assistant about your concern, or call the clinic appointments line."
        }
        actions={
          <>
            <ChatButton className="btn btn-light">
              <Icon name="chat" size={18} /> {fil ? "Magtanong sa assistant" : "Ask our assistant"}
            </ChatButton>
            <Link href="/appointment" className="btn btn-glass group">
              {fil ? "Mag-request ng appointment" : "Request an appointment"} <Icon name="arrow" size={18} className="arrow-nudge" />
            </Link>
          </>
        }
        aside={
          clinicLine ? (
            <div className="glass-dark rounded-feature p-6 md:p-7">
              <p className="text-[0.8125rem] font-bold uppercase tracking-[0.08em] text-aqua">{fil ? clinicLine.labelFil ?? clinicLine.label : clinicLine.label}</p>
              <p className="mt-2 text-[clamp(1.75rem,1.3rem+1.6vw,2.5rem)] font-extrabold leading-none tracking-[-0.02em] text-white tabular-nums">{clinicLine.display}</p>
              <div className="mt-5 flex flex-wrap gap-2.5">
                <a href={`tel:${clinicLine.tel}`} className="btn btn-light">
                  <Icon name="phone" size={18} /> {fil ? "Tumawag" : "Call"}
                </a>
                <CopyNumber value={clinicLine.display} fil={fil} tone="dark" />
              </div>
            </div>
          ) : undefined
        }
        watermark="MMCC"
      />
    </>
  );
}
