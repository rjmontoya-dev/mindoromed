import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties, ReactNode } from "react";
import { Badge, Breadcrumb, Callout, ChipLink, CtaSlab, DoctorPortrait, InfoRow, PageHero, type HeroFact } from "@/components/site/Blocks";
import { ChatButton } from "@/components/site/ChatButton";
import { Icon, IconTile } from "@/components/site/Icon";
import { CopyNumber } from "@/components/site/motion/CopyNumber";
import { Magnetic } from "@/components/site/motion/Magnetic";
import { EyebrowNum, SectionTitle } from "@/components/site/motion/SectionTitle";
import { DoctorCard } from "@/components/site/pages/doctors/DoctorCard";
import { isStockPortrait, manilaToday, nextClinic } from "@/components/site/pages/doctors/schedule";
import { WeekStrip } from "@/components/site/pages/doctors/WeekStrip";
import { getCondition } from "@/lib/conditions";
import { readDb } from "@/lib/db";
import { DAY_LABELS, LANGUAGE_FIL, doctorPhoto, findDoctorBySlug } from "@/lib/doctors";
import { DAY_ORDER, time12 } from "@/lib/format";
import { getLang } from "@/lib/lang";
import { DOCTOR_PHOTO_NOTE } from "@/lib/media";
import type { Day } from "@/lib/types";
import { LINK_HOVER } from "@/components/site/Links";
import { deptName } from "@/lib/deptNames";

export async function generateMetadata(props: PageProps<"/doctors/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const fil = (await getLang()) === "fil";
  const doc = findDoctorBySlug(readDb(), slug);
  if (!doc) return { title: fil ? "Hindi makita ang doktor" : "Doctor not found" };
  const spec = fil && doc.specialtyFil ? doc.specialtyFil : doc.specialty;
  // Sample people must never read as real MMCC staff in link previews or search snippets.
  if (doc.sample) {
    return {
      title: fil ? `${doc.name} (sample na profile)` : `${doc.name} (sample profile)`,
      description: fil
        ? "Sample na profile ng doktor para sa preview ng website ng Mindoro Medical Center-Calapan, papalitan ng tunay na listahan ng MMCC."
        : "Sample doctor profile for the Mindoro Medical Center-Calapan website preview, to be replaced with MMCC's roster.",
      robots: { index: false, follow: false },
    };
  }
  return {
    title: `${doc.name}, ${spec}`,
    description: fil
      ? `${doc.name} (${doc.credentials}), ${spec} sa Mindoro Medical Center-Calapan. ${doc.bioFil || doc.bio}`
      : `${doc.name} (${doc.credentials}), ${doc.specialty} at Mindoro Medical Center-Calapan. ${doc.bio}`,
  };
}

/** One chapter of the profile body: numbered eyebrow + small masked heading, hairline between chapters. */
function Chapter({ id, index, kicker, title, children }: { id: string; index: string; kicker: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="min-w-0 scroll-mt-28 border-t border-line pt-10 first:border-t-0 first:pt-0">
      <SectionTitle id={`${id}-title`} index={index} kicker={kicker} title={title} size="sm" />
      <div className="mt-6">{children}</div>
    </section>
  );
}

/** Vertical mini timeline (education, training). */
function Timeline({ heading, items }: { heading: string; items: { key: string; title: string; meta: string }[] }) {
  return (
    <div className="min-w-0">
      <h3 className="text-[0.8125rem] font-bold uppercase tracking-[0.1em] text-blue">{heading}</h3>
      <ol className="mt-4 grid gap-5 border-l-2 border-line pl-6">
        {items.map((e) => (
          <li key={e.key} className="relative">
            <span aria-hidden="true" className="absolute -left-[1.95rem] top-1 h-3.5 w-3.5 rounded-full border-[3px] border-surface bg-action ring-1 ring-sky/40" />
            <p className="font-bold leading-snug text-ink">{e.title}</p>
            <p className="mt-0.5 text-[0.9375rem] text-muted">{e.meta}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default async function DoctorProfilePage(props: PageProps<"/doctors/[slug]">) {
  const { slug } = await props.params;
  const fil = (await getLang()) === "fil";
  const db = readDb();
  const d = findDoctorBySlug(db, slug);
  if (!d) notFound();

  const s = db.settings;
  const dept = db.departments.find((x) => x.id === d.departmentId);
  const today = manilaToday();
  const next = nextClinic(d.schedule, today);
  const todaySlot = next?.isToday ? next : null;

  // Phone lines by number (verified in seed.ts): the clinic appointments line for schedule questions,
  // the emergency line for the ER. Nothing here books a visit.
  const erLine = s.phones.find((p) => p.emergency) ?? s.phones.find((p) => p.tel === "+639175678103") ?? s.phones[0];
  const clinicLine = s.phones.find((p) => p.tel === "+639175678412") ?? s.phones.find((p) => !p.emergency) ?? erLine;
  // Diagnostic and support specialties take part in care but are not the doctor a patient consults for a condition.
  const supportRole = ["Anesthesiology", "Radiology", "Clinical Pathology"].includes(d.specialty);

  const specialty = fil && d.specialtyFil ? d.specialtyFil : d.specialty;
  const title = fil ? d.titleFil || d.title : d.title;
  const bio = d.bioLong ? (fil ? d.bioLong.fil : d.bioLong.en) : fil && d.bioFil ? d.bioFil : d.bio;
  const languages = (d.languages ?? []).map((l) => (fil ? LANGUAGE_FIL[l] ?? l : l));
  const expertise = (fil && d.expertiseFil?.length ? d.expertiseFil : d.expertise) ?? [];
  const conditions = (d.conditionSlugs ?? []).map((c) => getCondition(c)).filter((c) => c !== undefined);
  // Sample (fictional) people get no memberships or education timeline: real societies and
  // schools must not be claimed for invented doctors. Real records show them once MMCC supplies them.
  const memberships = d.sample ? [] : (d.memberships ?? []);
  const education = d.sample ? [] : (d.education ?? []);
  const training = d.sample ? [] : (d.training ?? []);
  const stock = isStockPortrait(d);
  const hasPhoto = Boolean(doctorPhoto(d));
  const portraitAlt = stock
    ? fil
      ? `Stock photo na ginamit para sa sample na profile ni ${d.name}`
      : `Stock photo used for ${d.name}'s sample profile`
    : !hasPhoto
      ? fil
        ? `Guhit na larawan para kay ${d.name}`
        : `Illustration for ${d.name}`
      : fil
        ? `Larawan ni ${d.name}`
        : `Portrait of ${d.name}`;
  const others = db.doctors.filter((x) => x.departmentId === d.departmentId && x.id !== d.id).slice(0, 4);
  const appointmentHref = `/appointment?doctor=${encodeURIComponent(d.id)}`;
  const dayName = (day: Day) => (fil ? DAY_LABELS[day].fil : DAY_LABELS[day].en);
  const todayWord = fil ? "Ngayon" : "Today";
  const hmoText = d.acceptsHmo ? (fil ? "Tumatanggap ng HMO" : "Accepts HMO") : fil ? "Hindi tumatanggap ng HMO" : "HMO not accepted";

  const facts: HeroFact[] = [
    { icon: "stethoscope", label: fil ? "Espesyalidad" : "Specialty", value: specialty },
    dept
      ? { icon: dept.icon || "heart-pulse", label: fil ? "Departamento" : "Department", value: deptName(dept.name, fil), href: `/departments#${dept.slug}` }
      : { icon: "heart-pulse", label: fil ? "Departamento" : "Department", value: "—" },
    { icon: "globe", label: fil ? "Wika sa konsulta" : "Languages", value: languages.length ? languages.join(", ") : "—" },
    { icon: "pin", label: fil ? "Klinika" : "Clinic", value: d.room },
  ];

  // Chapter numbers follow the chapters that this record actually has.
  let n = 0;
  const idx = () => String(++n).padStart(2, "0");

  return (
    <article aria-labelledby="doctor-name">
      {/* ---------------- Profile hero ---------------- */}
      <PageHero
        variant="profile"
        id="doctor-name"
        breadcrumb={<Breadcrumb fil={fil} items={[{ label: fil ? "Mga doktor" : "Doctors", href: "/doctors" }, { label: d.name }]} />}
        kicker={dept?.name ?? specialty}
        title={d.name}
        lead={
          <>
            <p className="text-[clamp(1.125rem,1rem+0.5vw,1.375rem)] font-bold leading-snug text-blue">{title || specialty}</p>
            <p className="mt-1">{d.credentials}</p>
          </>
        }
        media={
          <div className="relative mx-auto w-full max-w-[25rem]">
            <span aria-hidden="true" className="dot-grid absolute -right-10 -top-10 -z-10 h-56 w-56" />
            <span aria-hidden="true" className="absolute -bottom-6 -left-6 -z-10 aspect-square w-[45%] rounded-full border-2 border-aqua/60" />
            <span aria-hidden="true" className="absolute -left-2 top-16 z-10 h-5 w-5 rounded-full bg-amber shadow-soft" />
            <DoctorPortrait
              doctor={d}
              shape="arch"
              alt={portraitAlt}
              preload
              className="intro-photo aspect-[4/5]"
              sizes="(min-width: 1248px) 25rem, (min-width: 1024px) 34vw, 1px"
              position="50% 25%"
            />
          </div>
        }
        mediaMobile={<DoctorPortrait doctor={d} shape="circle" size={88} alt={portraitAlt} className="glow-ring" position="50% 22%" />}
        facts={facts}
        actions={
          <>
            <Magnetic className="w-full sm:w-auto">
              <Link href={appointmentHref} className="btn btn-primary group w-full !whitespace-normal sm:w-auto">
                <Icon name="calendar" size={18} /> {fil ? "Mag-request ng appointment" : "Request an appointment"}
                <Icon name="arrow" size={18} className="arrow-nudge" />
              </Link>
            </Magnetic>
            {clinicLine ? (
              <a href={`tel:${clinicLine.tel}`} className="btn btn-ghost w-full !whitespace-normal sm:w-auto">
                <Icon name="phone" size={18} /> {fil ? "Tumawag sa clinic" : "Call the clinic"} <span className="tabular-nums">{clinicLine.display}</span>
              </a>
            ) : null}
          </>
        }
        fil={fil}
      >
        <ul className="flex flex-wrap gap-2" aria-label={fil ? "Katayuan" : "Status"}>
          {todaySlot ? (
            <li>
              <Badge tone="ok" icon="check">
                {fil ? "May clinic ngayon" : "In clinic today"}, {time12(todaySlot.start)} – {time12(todaySlot.end)}
              </Badge>
            </li>
          ) : next ? (
            <li>
              <Badge tone="neutral" icon="calendar">
                {fil ? "Susunod na clinic" : "Next clinic"}: {dayName(next.day)}, {time12(next.start)}
              </Badge>
            </li>
          ) : null}
          <li>
            <Badge tone={d.acceptsHmo ? "teal" : "neutral"} icon={d.acceptsHmo ? "card" : "info"}>
              {hmoText}
            </Badge>
          </li>
        </ul>
      </PageHero>

      {/* ---------------- Body: chapters + consult card ---------------- */}
      <div className="bg-surface">
        <div className="container-page grid items-start gap-12 section-pad-sm lg:grid-cols-12 lg:gap-12">
          <div className="grid min-w-0 gap-10 lg:col-span-8">
            <Chapter id="doc-about" index={idx()} kicker={fil ? "Tungkol" : "Profile"} title={fil ? `Tungkol kay ${d.name}` : `About ${d.name}`}>
              <p className="max-w-[62ch] text-[clamp(1.0625rem,1rem+0.3vw,1.1875rem)] leading-[1.7] text-ink text-pretty">{bio}</p>
            </Chapter>

            {education.length || training.length ? (
              <Chapter id="doc-education" index={idx()} kicker={fil ? "Pinagmulan" : "Background"} title={fil ? "Edukasyon at pagsasanay" : "Education and training"}>
                <div className="grid gap-8 md:grid-cols-2">
                  {education.length ? (
                    <Timeline
                      heading={fil ? "Edukasyon" : "Education"}
                      items={education.map((e) => ({
                        key: `${e.degree}-${e.school}`,
                        title: fil && e.degreeFil ? e.degreeFil : e.degree,
                        meta: `${fil && e.schoolFil ? e.schoolFil : e.school}${e.year ? ` · ${e.year}` : ""}`,
                      }))}
                    />
                  ) : null}
                  {training.length ? (
                    <Timeline
                      heading={fil ? "Pagsasanay" : "Training"}
                      items={training.map((t) => ({
                        key: `${t.program}-${t.place}`,
                        title: fil && t.programFil ? t.programFil : t.program,
                        meta: fil && t.placeFil ? t.placeFil : t.place,
                      }))}
                    />
                  ) : null}
                </div>
              </Chapter>
            ) : null}

            {expertise.length ? (
              <Chapter id="doc-expertise" index={idx()} kicker={fil ? "Pokus" : "Focus"} title={fil ? "Mga larangan ng kadalubhasaan" : "Areas of expertise"}>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {expertise.map((x, i) => (
                    <li
                      key={x}
                      className="reveal pop flex min-h-16 items-center gap-3 rounded-2xl border border-line bg-cloud p-3 pr-4"
                      style={{ "--reveal-delay": `${Math.min(i * 60, 300)}ms` } as CSSProperties}
                    >
                      <IconTile name="check" size="sm" />
                      <span className="min-w-0 font-semibold leading-snug text-ink">{x}</span>
                    </li>
                  ))}
                </ul>
              </Chapter>
            ) : null}

            {conditions.length ? (
              <Chapter
                id="doc-conditions"
                index={idx()}
                kicker={fil ? "Mga kondisyon" : "Conditions"}
                title={supportRole ? (fil ? "Kasama sa pangangalaga para sa" : "Involved in care for") : fil ? "Mga kondisyong ginagamot" : "Conditions treated"}
              >
                <ul className="flex flex-wrap gap-2">
                  {conditions.map((c) => (
                    <li key={c.slug}>
                      <ChipLink href={`/conditions/${c.slug}`} icon="book">
                        {fil ? c.name.fil : c.name.en}
                      </ChipLink>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-[0.9375rem] text-muted">
                  {fil
                    ? "Pindutin ang isang kondisyon para sa pangkalahatang impormasyon tungkol sa sintomas at gamutan."
                    : "Select a condition for general information on symptoms and treatment."}
                </p>
              </Chapter>
            ) : null}

            <Chapter id="doc-schedule" index={idx()} kicker={fil ? "Oras ng clinic" : "Clinic hours"} title={fil ? "Iskedyul ng clinic" : "Clinic schedule"}>
              <WeekStrip schedule={d.schedule} today={today} fil={fil} />
              <div className="mt-6 overflow-x-auto rounded-2xl border border-line">
                <table className="w-full border-collapse text-left text-base">
                  <caption className="visually-hidden">{fil ? `Lingguhang iskedyul ng clinic ni ${d.name}` : `Weekly clinic schedule for ${d.name}`}</caption>
                  <thead className="bg-mist">
                    <tr>
                      <th scope="col" className="px-4 py-3 text-[0.8125rem] font-bold uppercase tracking-[0.08em] text-blue">{fil ? "Araw" : "Day"}</th>
                      <th scope="col" className="px-4 py-3 text-[0.8125rem] font-bold uppercase tracking-[0.08em] text-blue">{fil ? "Oras" : "Hours"}</th>
                      <th scope="col" className="px-4 py-3 text-[0.8125rem] font-bold uppercase tracking-[0.08em] text-blue">{fil ? "Kuwarto" : "Room"}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {DAY_ORDER.map((day) => {
                      const slot = d.schedule.find((x) => x.day === day);
                      const isToday = day === today;
                      return (
                        <tr key={day} aria-current={isToday ? "date" : undefined} className={`border-t border-line ${isToday ? "bg-mist/70" : ""}`}>
                          <th scope="row" className="px-4 py-3 align-top font-semibold text-ink">
                            <span className={isToday ? "font-extrabold" : ""}>{dayName(day)}</span>
                            {isToday ? (
                              <span className="ml-2 inline-flex items-center rounded-full border border-blue px-2 py-0.5 text-[0.8125rem] font-bold text-blue">{todayWord}</span>
                            ) : null}
                          </th>
                          <td className={`px-4 py-3 align-top tabular-nums ${slot ? "font-semibold text-ink" : "text-muted"}`}>
                            {slot ? `${time12(slot.start)} – ${time12(slot.end)}` : fil ? "Walang clinic" : "No clinic"}
                          </td>
                          <td className="px-4 py-3 align-top text-muted">{slot ? d.room : "—"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="mt-4 flex items-start gap-2 text-[0.9375rem] text-muted">
                <Icon name="info" size={18} className="mt-0.5 shrink-0 text-blue" />
                {fil ? "Maaaring magbago ang iskedyul. Mainam na tumawag para makumpirma bago pumunta." : "Schedules can change. Please call to confirm before your visit."}
              </p>
            </Chapter>

            {memberships.length ? (
              <Chapter id="doc-memberships" index={idx()} kicker={fil ? "Mga samahan" : "Societies"} title={fil ? "Mga samahang propesyonal" : "Memberships"}>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {memberships.map((m) => (
                    <li key={m} className="flex min-h-16 items-center gap-3 rounded-2xl border border-line bg-cloud p-3 pr-4">
                      <IconTile name="shield" size="sm" />
                      <span className="min-w-0 font-semibold leading-snug text-ink">{m}</span>
                    </li>
                  ))}
                </ul>
              </Chapter>
            ) : null}

            {d.sample || stock ? <Callout tone="sample">{fil ? DOCTOR_PHOTO_NOTE.fil : DOCTOR_PHOTO_NOTE.en}</Callout> : null}
          </div>

          {/* ---------------- Consult card (sticky on large, tall screens) ---------------- */}
          <aside
            aria-labelledby="doc-consult"
            className="min-w-0 lg:col-span-4 [@media(min-width:1024px)_and_(min-height:880px)]:sticky [@media(min-width:1024px)_and_(min-height:880px)]:top-24"
          >
            <div className="glass overflow-hidden rounded-panel !shadow-float">
              <div className="p-6 md:p-7">
                <EyebrowNum>{fil ? "Magpakonsulta" : "Consult"}</EyebrowNum>
                <h2 id="doc-consult" className="title-card mt-2 text-ink [overflow-wrap:anywhere]">
                  {fil ? `Magpakonsulta kay ${d.name}` : `See ${d.name}`}
                </h2>
                <p className="mt-2 text-base leading-relaxed text-muted">
                  {fil
                    ? "Ipadala ang request at tatawagan kayo ng aming staff para kumpirmahin ang araw at oras."
                    : "Send a request and our staff will call you to confirm the day and time."}
                </p>
                <Link href={appointmentHref} className="btn btn-primary group mt-5 w-full !whitespace-normal">
                  <Icon name="calendar" size={18} /> {fil ? "Mag-request ng appointment" : "Request an appointment"}
                  <Icon name="arrow" size={18} className="arrow-nudge" />
                </Link>
              </div>

              <div className="grid gap-5 border-t border-line p-6 md:p-7">
                {clinicLine ? (
                  <div>
                    <InfoRow icon="phone" label={fil ? "Magtanong tungkol sa iskedyul" : "Ask about clinic schedules"}>
                      <a href={`tel:${clinicLine.tel}`} className="inline-flex min-h-11 items-center text-lg font-extrabold tabular-nums text-ink decoration-2 underline-offset-[5px] hover:text-blue hover:underline focus-visible:underline">
                        {clinicLine.display}
                      </a>
                    </InfoRow>
                    <div className="mt-2 pl-[3.25rem]">
                      <CopyNumber value={clinicLine.display} fil={fil} className="!min-h-11 !px-4 !py-2 text-[0.9375rem]" />
                    </div>
                  </div>
                ) : null}
                <InfoRow icon={d.acceptsHmo ? "card" : "info"} label="HMO">
                  {d.acceptsHmo ? (fil ? "Tumatanggap ng HMO" : "Accepts HMO") : fil ? "Hindi tumatanggap ng HMO sa clinic" : "HMO not accepted at this clinic"}
                  <span className="mt-0.5 block text-[0.9375rem] font-normal text-muted">
                    {d.acceptsHmo
                      ? fil
                        ? "Dalhin ang HMO card at valid ID. Titingnan ng aming HMO desk kung sakop ng inyong plan."
                        : "Bring your HMO card and a valid ID. Our HMO desk will check what your plan covers."
                      : fil
                        ? "Pakitanong sa aming HMO desk ang ibang paraan ng pagbabayad."
                        : "Please ask our HMO desk about other ways to pay."}
                  </span>
                  <Link
                    href="/services#hmo-partners"
                    className={`group mt-1 inline-flex min-h-11 items-center gap-1.5 text-[0.9375rem] font-bold text-blue ${LINK_HOVER}`}
                  >
                    {fil ? "Mga HMO partner" : "HMO partners"} <Icon name="arrow" size={14} className="arrow-nudge" />
                  </Link>
                </InfoRow>
                <InfoRow icon="pin" label={fil ? "Lokasyon" : "Location"}>
                  {d.room}
                  <span className="mt-0.5 block text-[0.9375rem] font-normal text-muted">{s.name}</span>
                </InfoRow>
                <InfoRow icon="clock" label={todayWord}>
                  {todaySlot
                    ? `${time12(todaySlot.start)} – ${time12(todaySlot.end)}`
                    : next
                      ? `${fil ? "Walang clinic. Susunod" : "No clinic. Next"}: ${dayName(next.day)}, ${time12(next.start)}`
                      : fil
                        ? "Tumawag para sa iskedyul"
                        : "Call for the schedule"}
                </InfoRow>
              </div>

              {erLine ? (
                <div className="border-t-[1.5px] border-er-text bg-er-soft p-6 md:p-7">
                  <p className="flex items-center gap-2 font-extrabold text-er-text">
                    <Icon name="alert" size={20} className="shrink-0" /> {fil ? "Emergency?" : "An emergency?"}
                  </p>
                  <p className="mt-1 text-[0.9375rem] leading-relaxed text-ink">
                    {fil ? "Huwag nang hintayin ang araw ng clinic. Bukas ang ER nang 24 oras." : "Don't wait for a clinic day. The ER is open 24 hours."}
                  </p>
                  <a href={`tel:${erLine.tel}`} className="btn btn-er mt-4 w-full !whitespace-normal">
                    <Icon name="phone" size={18} /> {fil ? "Tumawag sa ER" : "Call ER"} <span className="tabular-nums">{erLine.display}</span>
                  </a>
                </div>
              ) : null}
            </div>
          </aside>
        </div>
      </div>

      {/* ---------------- Other doctors in the department ---------------- */}
      {others.length && dept ? (
        <section aria-labelledby="doc-others-title" className="section-pad-sm overflow-x-clip border-t border-line bg-cloud">
          <div className="container-page">
            <SectionTitle
              id="doc-others-title"
              kicker={fil ? "Parehong departamento" : "Same department"}
              title={fil ? `Iba pang doktor sa ${deptName(dept.name, true)}` : `Other doctors in ${dept.name}`}
              accent={deptName(dept.name, fil).split(/\s+/).filter(Boolean).length}
              accentStyle="mark"
              layout="split"
              actions={
                <Link href={`/doctors?dept=${encodeURIComponent(dept.id)}#doctor-results`} className="btn btn-ghost group">
                  {fil ? "Lahat ng doktor dito" : "All doctors here"} <Icon name="arrow" size={18} className="arrow-nudge" />
                </Link>
              }
            />
            <ul className="scroll-row mt-8 lg:mt-10 lg:grid lg:grid-cols-4 lg:gap-5">
              {others.map((o, i) => (
                <li key={o.id} className="flex w-[15.5rem] sm:w-[17rem] lg:w-auto">
                  <DoctorCard
                    doctor={o}
                    fil={fil}
                    department={deptName(dept.name, fil)}
                    next={nextClinic(o.schedule, today)}
                    scheduleKnown
                    layout="stack"
                    revealIndex={i}
                    sizes="(min-width: 1024px) 17rem, 16rem"
                  />
                </li>
              ))}
              {/* Fewer than four colleagues: a closing tile fills the row (no half-empty grid). */}
              {others.length < 4 ? (
                <li className={`flex w-[15.5rem] sm:w-[17rem] lg:w-auto ${others.length === 1 ? "lg:col-span-3" : others.length === 2 ? "lg:col-span-2" : ""}`}>
                  <Link
                    href="/doctors#doctor-results"
                    className="navy-band on-dark group flex w-full flex-col justify-between gap-6 rounded-feature p-6 shadow-soft md:p-7"
                  >
                    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/15 text-aqua">
                      <Icon name="stethoscope" size={24} />
                    </span>
                    <span>
                      <span className="block text-[1.375rem] font-extrabold leading-tight text-white">
                        {fil ? `Tingnan ang lahat ng ${db.doctors.length} doktor` : `See all ${db.doctors.length} doctors`}
                      </span>
                      <span className="mt-2 block text-base text-white/85">
                        {fil ? "Hanapin ayon sa pangalan, espesyalidad o araw ng clinic." : "Search by name, specialty or clinic day."}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-bold text-aqua">
                      {fil ? "Maghanap ng doktor" : "Find a doctor"} <Icon name="arrow" size={18} className="arrow-nudge" />
                    </span>
                  </Link>
                </li>
              ) : null}
            </ul>
          </div>
        </section>
      ) : null}

      <CtaSlab
        id="doctor-cta"
        kicker={fil ? "Kailangan ng tulong?" : "Need help choosing?"}
        title={fil ? "Hindi sigurado kung sino ang lalapitan?" : "Not sure who to see?"}
        accent={1}
        lead={
          fil
            ? "Itanong sa aming assistant ang inyong alalahanin, o tingnan ang lahat ng doktor ayon sa espesyalidad at araw ng clinic."
            : "Ask our assistant about your concern, or browse every doctor by specialty and clinic day."
        }
        actions={
          <>
            <ChatButton className="btn btn-light">
              <Icon name="chat" size={18} /> {fil ? "Magtanong sa assistant" : "Ask our assistant"}
            </ChatButton>
            <Link href="/doctors" className="btn btn-glass group">
              {fil ? "Lahat ng doktor" : "All doctors"} <Icon name="arrow" size={18} className="arrow-nudge" />
            </Link>
          </>
        }
        watermark="MMCC"
      />
    </article>
  );
}
