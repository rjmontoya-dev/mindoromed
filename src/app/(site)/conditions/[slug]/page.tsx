import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Breadcrumb, Callout, CtaSlab, DoctorPortrait, GuideCover, PageHero, Section, type JumpLink } from "@/components/site/Blocks";
import { ChatButton } from "@/components/site/ChatButton";
import { NEW_TAB, LINK_HOVER } from "@/components/site/Links";
import { Icon, IconTile } from "@/components/site/Icon";
import { ConditionCard } from "@/components/site/pages/conditions/ConditionCard";
import { CATEGORY_ICON, toDept, type ConditionDept } from "@/components/site/pages/conditions/shared";
import { CONDITION_CATEGORIES, conditions, getCondition } from "@/lib/conditions";
import { readDb } from "@/lib/db";
import { doctorSlug } from "@/lib/doctors";
import { getLang } from "@/lib/lang";
import { DOCTOR_PHOTO_NOTE } from "@/lib/media";
import { clinicPhone } from "@/lib/phones";

type Props = { params: Promise<{ slug: string }> };

/** Specialties that support care (anesthesia, imaging, lab) but are not who a patient consults for a condition. */
const SUPPORT_SPECIALTIES = ["Anesthesiology", "Radiology", "Clinical Pathology"];
/** Doctors listed in the sticky aside (kept short so the aside fits the screen); the rest are one link away. */
const ASIDE_DOCTORS = 4;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const c = getCondition(slug);
  if (!c) return { title: "Condition not found" };
  const fil = (await getLang()) === "fil";
  return {
    title: fil ? c.name.fil : c.name.en,
    description: fil ? c.summary.fil : c.summary.en,
  };
}

/** One numbered chapter of the guide: icon tile, number, h2, then its own layout. */
function Chapter({ id, num, icon, title, tone = "card", children }: { id: string; num: string; icon: string; title: string; tone?: "card" | "ring"; children: ReactNode }) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={`reveal scroll-mt-28 rounded-panel p-5 sm:p-7 md:p-8 lg:scroll-mt-40 ${tone === "ring" ? "ring-grad shadow-float" : "border border-line bg-surface shadow-soft"}`}
    >
      <div className="flex items-center gap-4">
        <IconTile name={icon} size="lg" />
        <div className="min-w-0">
          <span aria-hidden="true" className="block text-[0.8125rem] font-extrabold tabular-nums tracking-[0.1em] text-blue">
            {num}
          </span>
          <h2 id={`${id}-title`} className="text-[clamp(1.375rem,0.825rem_+_1.32vw,1.75rem)] font-extrabold leading-[1.15] tracking-[-0.02em] text-ink text-balance [overflow-wrap:anywhere]">
            {title}
          </h2>
        </div>
      </div>
      <div className="mt-6">{children}</div>
    </section>
  );
}

export default async function ConditionPage({ params }: Props) {
  const { slug } = await params;
  const c = getCondition(slug);
  if (!c) notFound();

  const fil = (await getLang()) === "fil";
  const db = readDb();
  const er = db.settings.phones.find((p) => p.emergency) ?? db.settings.phones[0];
  const clinicLine = clinicPhone(db.settings.phones);

  const L = <T,>(x: { en: T; fil: T }) => (fil ? x.fil : x.en);
  const name = L(c.name);
  const cat = CONDITION_CATEGORIES.find((x) => x.id === c.category);
  const catLabel = cat ? L(cat) : c.category;
  const allDepts = db.departments.map((d) => toDept(d, fil));
  const depts = c.departmentIds.map((id) => allDepts.find((d) => d.id === id)).filter((d): d is ConditionDept => Boolean(d));
  // Doctors a patient consults for this condition: listed on their profile (conditionSlugs) or by
  // specialty. Diagnostic and support specialties are left out (the department list covers testing).
  const doctors = db.doctors
    .filter((d) => !SUPPORT_SPECIALTIES.includes(d.specialty))
    .filter((d) => (d.conditionSlugs ?? []).includes(c.slug) || c.specialties.includes(d.specialty))
    .slice(0, 6);
  const shownDoctors = doctors.slice(0, ASIDE_DOCTORS);
  const anySampleDoctor = shownDoctors.some((d) => d.sample);
  const related = conditions.filter((x) => x.category === c.category && x.slug !== c.slug).slice(0, 3);
  const aka = (L(c.aka ?? { en: [], fil: [] }) as string[]).filter((a) => !name.toLowerCase().includes(a.toLowerCase()));

  // pregnancy-care is not an illness: its `symptoms` are what is checked at visits and `causes` is why care matters.
  const isCare = c.slug === "pregnancy-care";
  const primaryDept = depts.find((d) => d.id !== "dep-lab") ?? depts[0];

  const symptoms = L(c.symptoms);
  const tests = L(c.diagnosis);
  const treatments = L(c.treatments);
  const prevention = c.prevention ? L(c.prevention) : [];

  const T = {
    symptoms: isCare ? (fil ? "Ano ang ginagawa sa check-up" : "What happens at check-ups") : fil ? "Mga sintomas" : "Symptoms",
    causes: isCare ? (fil ? "Bakit ito mahalaga" : "Why it matters") : fil ? "Mga sanhi at panganib" : "Causes and risk factors",
    tests: fil ? "Mga pagsusuring maaaring ipagawa ng doktor" : "Tests your doctor may ask for",
    treatment: isCare ? (fil ? "Pangangalaga" : "Care") : fil ? "Paano ito ginagamot" : "How it is treated",
    prevention: fil ? "Pag-iwas" : "Prevention",
  };

  const jump: JumpLink[] = [
    { href: "#er-now", label: fil ? "Kailan sa ER" : "When to go to the ER", icon: "alert" },
    { href: "#symptoms", label: isCare ? (fil ? "Check-up" : "Check-ups") : fil ? "Sintomas" : "Symptoms" },
    { href: "#causes", label: isCare ? (fil ? "Bakit mahalaga" : "Why it matters") : fil ? "Mga sanhi" : "Causes" },
    { href: "#tests", label: fil ? "Pagsusuri" : "Tests" },
    { href: "#treatment", label: isCare ? (fil ? "Pangangalaga" : "Care") : fil ? "Gamutan" : "Treatment" },
    ...(prevention.length ? [{ href: "#prevention" as const, label: fil ? "Pag-iwas" : "Prevention" }] : []),
    { href: "#care-at-mmcc", label: fil ? "Sa MMCC" : "Care at MMCC" },
    { href: "#sources", label: fil ? "Sanggunian" : "Sources" },
  ];
  let n = 0;
  const num = () => String(++n).padStart(2, "0");

  return (
    <>
      <PageHero
        variant="profile"
        breadcrumb={<Breadcrumb fil={fil} items={[{ label: fil ? "Mga sakit at gamutan" : "Conditions and treatments", href: "/conditions" }, { label: name }]} />}
        kicker={fil ? "Gabay sa kondisyon" : "Condition guide"}
        titleText={name}
        lead={L(c.summary)}
        media={
          // Body-system cover, not a stock photo: a department photo (e.g. the ambulance for dengue)
          // would not fit most guides.
          <GuideCover icon={CATEGORY_ICON[c.category]} title={catLabel} text={fil ? "Gabay sa simpleng salita" : "Plain-language guide"} className="intro-photo" />
        }
        facts={[
          { icon: primaryDept?.icon ?? "pin", label: fil ? "Saan pupunta" : "Where to go", value: depts.length
              ? depts.slice(0, 2).map((d) => d.label).join(" · ") + (depts.length > 2 ? (fil ? ` +${depts.length - 2} pa` : ` +${depts.length - 2} more`) : "")
              : fil ? "Tanungin ang staff" : "Ask our staff",
            href: "#care-at-mmcc",
          },
          { icon: "siren", label: "Emergency", value: fil ? "Bukas ang ER 24 oras" : "ER open 24 hours", href: "#er-now" },
          { icon: CATEGORY_ICON[c.category], label: fil ? "Bahagi ng katawan" : "Body system", value: catLabel },
          { icon: "book", label: fil ? "Batay sa" : "Based on", value: fil ? `${c.sources.length} pampublikong sanggunian` : `${c.sources.length} public ${c.sources.length === 1 ? "source" : "sources"}`, href: "#sources" },
        ]}
        actions={
          <>
            <Link href="/appointment" className="btn btn-primary group">
              {fil ? "Magpa-appointment" : "Request an appointment"} <Icon name="arrow" size={18} className="arrow-nudge" />
            </Link>
            <a href="#care-at-mmcc" className="btn btn-ghost">
              <Icon name="stethoscope" size={18} /> {fil ? "Saan magpapatingin" : "Where to get care"}
            </a>
          </>
        }
        jump={jump}
        fil={fil}
      >
        {aka.length ? (
          <p className="text-base leading-relaxed text-muted">
            <span className="font-bold text-ink">{fil ? "Kilala rin bilang" : "Also called"}:</span> {aka.join(", ")}
          </p>
        ) : null}
      </PageHero>

      <div className="container-page grid items-start gap-8 pb-[clamp(3rem,6vw,5rem)] pt-[clamp(2rem,4vw,3rem)] lg:grid-cols-12 lg:gap-10">
        <div className="grid min-w-0 gap-6 lg:col-span-8 lg:gap-8">
          <Callout tone="info" size="sm" title={fil ? "Pangkalahatang impormasyon lamang, hindi diagnosis." : "General information only, not a diagnosis."}>
            {fil ? "Kausapin ang doktor tungkol sa inyong sitwasyon." : "Talk to a doctor about your situation."}
          </Callout>

          {/* Emergency signs: red border, alert icons and the heading in words (never colour alone). Never animated. */}
          <section id="er-now" aria-labelledby="er-now-title" className="scroll-mt-28 rounded-panel border-2 border-er-text bg-er-soft p-5 shadow-soft sm:p-7 md:p-8 lg:scroll-mt-40">
            <div className="flex items-start gap-4">
              <span aria-hidden="true" className="grid h-14 w-14 shrink-0 place-items-center rounded-[1.125rem] bg-er text-white shadow-soft sm:h-[4.5rem] sm:w-[4.5rem] sm:rounded-[1.25rem]">
                <Icon name="alert" size={30} />
              </span>
              <div className="min-w-0 pt-1">
                <p className="eyebrow-num !text-er-text">{fil ? "Mga senyales ng emergency" : "Emergency signs"}</p>
                <h2 id="er-now-title" className="mt-1 text-[clamp(1.5rem,0.9rem_+_1.56vw,2.125rem)] font-extrabold leading-[1.1] tracking-[-0.025em] text-er-text text-balance">
                  {fil ? "Pumunta agad sa ER kung…" : "Go to the ER right away if…"}
                </h2>
              </div>
            </div>
            <ul className="mt-6 grid gap-2.5 md:grid-cols-2">
              {L(c.emergencySigns).map((s) => (
                <li key={s} className="flex items-start gap-3 rounded-2xl bg-surface p-3.5 text-[1.0625rem] font-medium leading-snug text-ink ring-1 ring-inset ring-er-text/25">
                  <Icon name="alert" size={20} className="mt-0.5 shrink-0 text-er-text" />
                  <span className="min-w-0">{s}</span>
                </li>
              ))}
            </ul>
            {c.erNotes || c.seeDoctor ? (
              <div className={`mt-4 grid gap-3 ${c.erNotes && c.seeDoctor ? "md:grid-cols-2" : ""}`}>
                {c.erNotes ? (
                  <div className="rounded-2xl bg-surface p-4 md:p-5">
                    <h3 className="flex items-center gap-2 text-lg font-extrabold text-ink">
                      <Icon name="info" size={20} className="shrink-0 text-blue" /> {fil ? "Mahalaga rin" : "Also important"}
                    </h3>
                    <ul className="mt-3 grid gap-2.5">
                      {L(c.erNotes).map((s) => (
                        <li key={s} className="flex items-start gap-2.5 text-base leading-relaxed text-ink">
                          <span aria-hidden="true" className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue" />
                          {s}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {c.seeDoctor ? (
                  <div className="rounded-2xl bg-surface p-4 md:p-5">
                    <h3 className="flex items-center gap-2 text-lg font-extrabold text-ink">
                      <Icon name="stethoscope" size={20} className="shrink-0 text-blue" /> {fil ? "Magpatingin agad sa doktor kung…" : "See a doctor soon if…"}
                    </h3>
                    <ul className="mt-3 grid gap-2.5">
                      {L(c.seeDoctor).map((s) => (
                        <li key={s} className="flex items-start gap-2.5 text-base leading-relaxed text-ink">
                          <span aria-hidden="true" className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue" />
                          {s}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            ) : null}
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-er-text/30 pt-5">
              <a href={`tel:${er.tel}`} className="btn btn-er !whitespace-normal text-left">
                <Icon name="phone" size={18} /> {fil ? "Tawagan ang MMCC ER" : "Call MMCC ER"}: <span className="tabular-nums">{er.display}</span>
              </a>
              <p className="text-base font-semibold text-ink">{fil ? "Bukas 24 oras. Puwede ring tumawag sa 911." : "Open 24 hours. You can also call 911."}</p>
            </div>
          </section>

          <Chapter id="symptoms" num={num()} icon={isCare ? "clipboard" : "heart-pulse"} title={T.symptoms}>
            <ul className="grid gap-3 md:grid-cols-2">
              {symptoms.map((item) => (
                <li key={item} className="flex items-start gap-3 text-[1.0625rem] leading-relaxed text-ink">
                  <span aria-hidden="true" className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-mist text-blue">
                    <Icon name="check" size={15} strokeWidth={2.4} />
                  </span>
                  <span className="min-w-0">{item}</span>
                </li>
              ))}
            </ul>
          </Chapter>

          <Chapter id="causes" num={num()} icon="info" title={T.causes} tone="ring">
            <p className="max-w-[62ch] text-[clamp(1.0625rem,0.638rem_+_0.84vw,1.25rem)] leading-[1.65] text-ink text-pretty">{L(c.causes)}</p>
          </Chapter>

          <Chapter id="tests" num={num()} icon="microscope" title={T.tests}>
            <ul className="grid gap-3 sm:grid-cols-2">
              {tests.map((item) => (
                <li key={item} className="flex min-w-0 items-start gap-3 rounded-2xl border border-line bg-cloud p-4 text-base leading-relaxed text-ink">
                  <Icon name="flask" size={20} className="mt-0.5 shrink-0 text-blue" />
                  <span className="min-w-0">{item}</span>
                </li>
              ))}
            </ul>
          </Chapter>

          <Chapter id="treatment" num={num()} icon="stethoscope" title={T.treatment}>
            {/* A rail of options (not an order of steps), so it is an unordered list. */}
            <ul className="relative grid gap-4 before:absolute before:bottom-3 before:left-[0.9375rem] before:top-3 before:w-0.5 before:rounded-full before:bg-line">
              {treatments.map((item) => (
                <li key={item} className="relative flex items-start gap-4 text-[1.0625rem] leading-relaxed text-ink">
                  <span aria-hidden="true" className="relative z-[1] mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-surface text-blue ring-2 ring-sky/40">
                    <Icon name="check" size={16} strokeWidth={2.4} />
                  </span>
                  <span className="min-w-0 pt-0.5">{item}</span>
                </li>
              ))}
            </ul>
          </Chapter>

          {prevention.length ? (
            <Chapter id="prevention" num={num()} icon="shield" title={T.prevention}>
              <ul className="grid gap-3 sm:grid-cols-2">
                {prevention.map((item) => (
                  <li key={item} className="flex min-w-0 items-start gap-3 rounded-2xl border border-line bg-surface p-4 text-base leading-relaxed text-ink shadow-soft">
                    <IconTile name="shield" size="sm" tone="ok" />
                    <span className="min-w-0 pt-1.5">{item}</span>
                  </li>
                ))}
              </ul>
            </Chapter>
          ) : null}

          <section id="sources" aria-labelledby="sources-title" className="scroll-mt-28 rounded-panel border border-line bg-cloud p-5 sm:p-7 lg:scroll-mt-40">
            <div className="flex items-center gap-4">
              <IconTile name="book" size="md" />
              <div className="min-w-0">
                <span aria-hidden="true" className="block text-[0.8125rem] font-extrabold tabular-nums tracking-[0.1em] text-blue">{num()}</span>
                <h2 id="sources-title" className="text-xl font-extrabold leading-tight text-ink">{fil ? "Mga sanggunian" : "Sources"}</h2>
              </div>
            </div>
            <p className="mt-3 text-base leading-relaxed text-muted">
              {fil ? "Isinulat ang gabay na ito sa simpleng salita mula sa mga pahinang ito (sa Ingles):" : "This guide is written in plain language from these pages:"}
            </p>
            <ul className="mt-4 grid gap-2">
              {c.sources.map((s) => (
                <li key={s.url}>
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    lang="en"
                    className="group flex min-h-12 items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-2.5 text-base font-semibold text-blue transition-colors hover:border-blue"
                  >
                    <span className="min-w-0 flex-1 decoration-2 underline-offset-[5px] group-hover:underline">{s.title}</span>
                    <Icon name="external" size={16} className="shrink-0" />
                    <span className="sr-only" lang={fil ? "fil" : "en"}>
                      {fil ? NEW_TAB.fil : NEW_TAB.en}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Where to get care at MMCC (sticky beside the guide on large screens). */}
        <aside id="care-at-mmcc" aria-labelledby="care-title" className="min-w-0 scroll-mt-28 lg:col-span-4 lg:self-stretch lg:scroll-mt-40">
          <div className="glass rounded-panel p-5 sm:p-6 lg:sticky lg:top-[9rem]">
            <p className="eyebrow-num">{fil ? "Sa MMCC" : "At MMCC"}</p>
            <h2 id="care-title" className="title-card mt-2 text-ink">{fil ? "Saan magpapatingin" : "Where to get care"}</h2>

            {depts.length ? (
              <>
                <h3 className="mt-5 text-[0.8125rem] font-bold uppercase tracking-[0.1em] text-muted">{fil ? "Mga departamento" : "Departments"}</h3>
                <ul className="mt-2.5 grid gap-2">
                  {depts.map((d) => (
                    <li key={d.id}>
                      <Link
                        href={`/departments#${d.slug}`}
                        className="group flex min-h-14 items-center gap-3 rounded-2xl border border-line bg-surface p-2 pr-3 text-base font-semibold text-ink transition-colors hover:border-blue hover:text-blue"
                      >
                        <IconTile name={d.icon} size="sm" tone={d.id === "dep-er" ? "er" : "teal"} />
                        <span className="min-w-0 flex-1">{d.label}</span>
                        <Icon name="chevron" size={16} className="shrink-0 text-muted group-hover:text-blue" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}

            {shownDoctors.length ? (
              <>
                <h3 className="mt-6 text-[0.8125rem] font-bold uppercase tracking-[0.1em] text-muted">{fil ? "Mga doktor" : "Doctors"}</h3>
                <ul className="mt-2.5 grid gap-2">
                  {shownDoctors.map((d) => (
                    <li key={d.id}>
                      <Link href={`/doctors/${doctorSlug(d)}`} className="group flex min-h-14 items-center gap-3 rounded-2xl border border-line bg-surface p-2 pr-3 transition-colors hover:border-blue">
                        <DoctorPortrait doctor={d} shape="circle" size={44} />
                        <span className="min-w-0 flex-1">
                          <span className="block text-base font-bold leading-snug text-ink group-hover:text-blue">{d.name}</span>
                          <span className="block text-[0.9375rem] leading-snug text-muted">{fil && d.specialtyFil ? d.specialtyFil : d.specialty}</span>
                        </span>
                        <Icon name="chevron" size={16} className="shrink-0 text-muted group-hover:text-blue" />
                      </Link>
                    </li>
                  ))}
                </ul>
                {doctors.length > shownDoctors.length ? (
                  <Link href="/doctors" className={`group mt-2 inline-flex min-h-11 items-center gap-1.5 text-base font-bold text-blue ${LINK_HOVER}`}>
                    {fil ? "Tingnan ang lahat ng doktor" : "See all doctors"} <Icon name="arrow" size={16} className="arrow-nudge" />
                  </Link>
                ) : null}
                {anySampleDoctor ? <Callout tone="sample" className="mt-3">{L(DOCTOR_PHOTO_NOTE)}</Callout> : null}
              </>
            ) : null}

            <div className="mt-6 grid gap-3 border-t border-line pt-5">
              <Link href="/appointment" className="btn btn-primary group w-full">
                {fil ? "Magpa-appointment" : "Request an appointment"} <Icon name="arrow" size={16} className="arrow-nudge" />
              </Link>
              <a href={`tel:${clinicLine.tel}`} className="group flex min-h-14 items-center gap-3 rounded-2xl px-1 text-ink transition-colors hover:text-blue">
                <IconTile name="phone" size="sm" />
                <span className="min-w-0">
                  <span className="block text-[0.9375rem] text-muted">{fil ? (clinicLine.labelFil ?? clinicLine.label) : clinicLine.label}</span>
                  <span className="block text-lg font-bold tabular-nums">{clinicLine.display}</span>
                </span>
              </a>
            </div>
          </div>
        </aside>
      </div>

      {related.length ? (
        <Section
          id="related"
          tone="surface"
          pad="sm"
          kicker={fil ? "Kaugnay na gabay" : "Related guides"}
          title={fil ? `Iba pa sa ${catLabel}` : `More in ${catLabel}`}
          accent={catLabel.split(/\s+/).length}
          headLayout="split"
          actions={
            <Link href="/conditions" className="btn btn-ghost group">
              {fil ? "Lahat ng kondisyon" : "All conditions"} <Icon name="arrow" size={18} className="arrow-nudge" />
            </Link>
          }
          className="border-t border-line"
        >
          <ul className="scroll-row lg:!gap-5">
            {related.map((r, i) => (
              <li key={r.slug} className="flex w-[min(20rem,82vw)] lg:w-[calc((100%-2.5rem)/3)]">
                <ConditionCard c={r} fil={fil} depts={allDepts} revealIndex={i} />
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      <CtaSlab
        id="condition-cta"
        kicker={fil ? "Susunod na hakbang" : "Next step"}
        title={fil ? "May tanong tungkol sa inyong kalusugan?" : "Questions about your health?"}
        accent={2}
        lead={fil ? "Magpadala ng request at tatawagan kayo ng aming staff para kumpirmahin ang oras." : "Send a request and our staff will call you to confirm a time."}
        actions={
          <>
            <Link href="/appointment" className="btn btn-light group">
              {fil ? "Magpa-appointment" : "Request an appointment"} <Icon name="arrow" size={18} className="arrow-nudge" />
            </Link>
            <ChatButton className="btn btn-glass">
              <Icon name="chat" size={18} /> {fil ? "Magtanong sa MMCC" : "Ask MMCC"}
            </ChatButton>
          </>
        }
        watermark="MMCC"
      />
    </>
  );
}
