import type { Metadata } from "next";
import { parseHeadline } from "@/lib/pageText";
import { getPageText } from "@/lib/pageTextServer";
import { Accent, Breadcrumb, PageHero } from "@/components/site/Blocks";
import { AppointmentForm } from "@/components/site/Forms";
import { CallCard, ErNotice, SideSteps } from "@/components/site/pages/forms-search/FormSide";
import { readDb } from "@/lib/db";
import { getLang, langMetadata } from "@/lib/lang";
import { clinicPhone, mainPhone } from "@/lib/phones";

export function generateMetadata(): Promise<Metadata> {
  return langMetadata({ title: "Request an appointment" }, { title: "Humiling ng appointment" });
}

/**
 * Appointment request (site-spec 5.7): `form` hero. Left = title, lead, how it works and the clinic
 * line; right = the ER notice and the form card itself. The ER notice lives in the media column on
 * purpose: PageHero fades its left-column extras in, and Call ER must never be opacity-animated.
 * Nothing else before the footer, so the page stays on its one task. Copy never says "book".
 */
export default async function AppointmentPage(props: PageProps<"/appointment">) {
  const fil = (await getLang()) === "fil";
  // Banner words: CMS edit (Website content > Page text) or the default.
  const pt = getPageText("appointment", fil ? "fil" : "en");
  const head = parseHeadline(pt.title);
  const headWords = head.text.split(" ");
  const headPlain = headWords.slice(0, headWords.length - head.accent).join(" ");
  const headAccent = headWords.slice(headWords.length - head.accent).join(" ");
  const sp = await props.searchParams;
  const db = readDb();
  const clinic = clinicPhone(db.settings.phones);
  const er = mainPhone(db.settings.phones);

  const callLabel = fil ? "Mas gustong tumawag? Klinika" : "Prefer to call? Clinic line";
  const callNote = fil ? "Para sa appointment at iskedyul ng doktor." : "For appointments and doctors' schedules.";

  return (
    <PageHero
      variant="form"
      fil={fil}
      kicker={pt.kicker}
      // "appointment" is one long word in a 5/12 column, so the title runs a step smaller than
      // display-lg (it would otherwise break mid-word at 1024-1440px). Same weight, tracking and gradient.
      title={
        <span className="block text-[clamp(2.25rem,1.35rem_+_2.34vw,3.75rem)]">
          {headPlain} {headAccent ? <Accent>{headAccent}</Accent> : null}
        </span>
      }
      lead={pt.lead}
      breadcrumb={<Breadcrumb fil={fil} items={[{ label: fil ? "Magpa-appointment" : "Request an appointment" }]} />}
      watermark="MMCC"
      media={
        <div className="grid gap-5">
          <ErNotice fil={fil} tel={er.tel} display={er.display} title={fil ? "Emergency? Huwag gamitin ang form na ito." : "Emergency? Don't use this form."} />
          <AppointmentForm
            departments={db.departments.map((d) => ({ id: d.id, name: d.name }))}
            doctors={db.doctors.map((d) => ({ id: d.id, name: d.name, specialty: d.specialty, departmentId: d.departmentId }))}
            initialDoctor={typeof sp.doctor === "string" ? sp.doctor : undefined}
            fil={fil}
          />
          {/* Phones: the clinic line follows the form (on desktop it sits in the left column). */}
          <CallCard fil={fil} label={callLabel} tel={clinic.tel} display={clinic.display} note={callNote} className="lg:hidden" />
        </div>
      }
    >
      <div className="grid gap-4">
        <SideSteps
          id="ap-how"
          title={fil ? "Paano ito gumagana" : "How it works"}
          items={[
            { icon: "send", title: fil ? "Ipadala ang request" : "Send the request", text: fil ? "Pangalan, numero, departamento at petsa." : "Name, number, department and date." },
            { icon: "phone", title: fil ? "Tatawagan kayo ng staff" : "Staff call to confirm", text: fil ? "Kukumpirmahin namin ang araw at oras." : "We confirm the day and time with you." },
            { icon: "clock", title: fil ? "Dumating 15 minuto nang maaga" : "Arrive 15 minutes early", text: fil ? "Dalhin ang ID at HMO card." : "Bring your ID and HMO card." },
          ]}
        />
        <CallCard fil={fil} label={callLabel} tel={clinic.tel} display={clinic.display} note={callNote} className="max-lg:hidden" />
      </div>
    </PageHero>
  );
}
