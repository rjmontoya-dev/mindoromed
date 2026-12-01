import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import { Breadcrumb, Callout, CtaSlab, InfoRow, ListRow, PageHero, Section, Steps, type HeroFact, type StepItem } from "@/components/site/Blocks";
import { ApplyForm } from "@/components/site/Forms";
import { Icon } from "@/components/site/Icon";
import { SectionTitle } from "@/components/site/motion/SectionTitle";
import { CheckGrid, hostOf } from "@/components/site/pages/news-careers/careers";
import { ShareLink } from "@/components/site/pages/news-careers/ShareLink";
import { readDb } from "@/lib/db";
import { findJobBySlug, jobSlug } from "@/lib/doctors";
import { formatDate } from "@/lib/format";
import { getLang } from "@/lib/lang";
import { NEW_TAB, LINK_HOVER } from "@/components/site/Links";

const DEFAULT_LOCATION = "Calapan City, Oriental Mindoro";

export async function generateMetadata(props: PageProps<"/careers/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const fil = (await getLang()) === "fil";
  const job = findJobBySlug(readDb(), slug);
  if (!job) return { title: fil ? "Trabaho" : "Careers" };
  const title = fil && job.titleFil ? job.titleFil : job.title;
  // A sample posting must never read as a real vacancy in link previews.
  if (job.sample) {
    return fil
      ? {
          title: `Halimbawang posting: ${title} · Trabaho`,
          description: `Halimbawang posting: ${title}, ${job.department}. Halimbawang pahina ng trabaho para sa preview ng website ng Mindoro Medical Center-Calapan, hindi kasalukuyang bakante.`,
        }
      : {
          title: `Sample posting: ${job.title} · Careers`,
          description: `Sample posting: ${job.title}, ${job.department}. Example job page for the Mindoro Medical Center-Calapan website preview, not a current vacancy.`,
        };
  }
  return {
    title: fil ? `${title} · Trabaho` : `${job.title} · Careers`,
    description: `${title}, ${job.department}, ${job.location || DEFAULT_LOCATION}. ${(fil && job.summaryFil) || job.summary}`,
  };
}

/** One chapter of the job body: numbered small head + content. */
function Chapter({ id, index, kicker, title, children }: { id: string; index: string; kicker: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-28">
      <SectionTitle id={`${id}-title`} index={index} kicker={kicker} title={title} size="sm" />
      <div className="mt-6">{children}</div>
    </section>
  );
}

export default async function JobPage(props: PageProps<"/careers/[slug]">) {
  const { slug } = await props.params;
  const fil = (await getLang()) === "fil";
  const db = readDb();
  const { settings } = db;
  const job = findJobBySlug(db, slug);
  if (!job) notFound();
  // Old links by id (or a differently cased slug) go to the one canonical address.
  const canonical = jobSlug(job);
  if (decodeURIComponent(slug) !== canonical) permanentRedirect(`/careers/${canonical}`);

  const title = fil && job.titleFil ? job.titleFil : job.title;
  const summary = (fil && job.summaryFil) || job.summary;
  const pick = (en?: string[], fl?: string[]) => (fil && fl?.length ? fl : (en ?? []));
  const responsibilities = pick(job.responsibilities, job.responsibilitiesFil);
  const requirements = pick(job.requirements, job.requirementsFil);
  const benefits = pick(job.benefits, job.benefitsFil);
  const location = job.location || DEFAULT_LOCATION;
  const posted = formatDate(job.postedAt, { month: "long", day: "numeric", year: "numeric" }, fil ? "fil-PH" : "en-PH");
  // Sample postings take no applications: no form, no "Apply now", and no copy pointing to a form.
  const accepting = job.open && !job.sample;
  // A sample posting is not a vacancy, so its email goes out as a general application.
  const subject = job.sample ? "General application" : `Application: ${job.title}`;
  const mailto = `mailto:${settings.email}?subject=${encodeURIComponent(subject)}`;
  const others = db.jobs
    .filter((j) => j.open && j.id !== job.id)
    .sort((a, b) => b.postedAt.localeCompare(a.postedAt))
    .slice(0, 3);

  const status = job.sample
    ? fil
      ? "Halimbawang posting"
      : "Sample posting"
    : job.open
      ? fil
        ? "Bukas na posisyon"
        : "Open position"
      : fil
        ? "Saradong posisyon"
        : "Closed position";

  const facts: HeroFact[] = [
    { icon: "briefcase", label: fil ? "Departamento" : "Department", value: job.department },
    { icon: "clock", label: fil ? "Uri" : "Job type", value: job.type },
    { icon: "pin", label: fil ? "Lokasyon" : "Location", value: location },
    { icon: "calendar", label: fil ? "Na-post" : "Posted", value: <time dateTime={job.postedAt}>{posted}</time> },
  ];

  // How to apply: the steps match what this page actually offers.
  const applySteps: StepItem[] = accepting
    ? [
        { icon: "clipboard", title: fil ? "Punan ang form sa ibaba" : "Fill in the form below", body: fil ? "Ilakip ang inyong CV (PDF o Word)." : "Attach your CV (PDF or Word)." },
        { icon: "users", title: fil ? "Susuriin ng HR" : "HR reviews it", body: fil ? "Binabasa ng HR ang bawat aplikasyon." : "HR reads each application." },
        { icon: "chat", title: fil ? "Kokontakin kayo" : "We contact you", body: fil ? "Tatawagan o ie-email ang mga napili para sa interview." : "Shortlisted applicants are contacted by phone or email for an interview." },
      ]
    : [
        { icon: "clipboard", title: fil ? "Ihanda ang inyong CV" : "Prepare your CV", body: fil ? "PDF o Word file ang pinakamadaling buksan." : "A PDF or Word file is easiest to open." },
        {
          icon: "mail",
          title: fil ? "I-email ito sa amin" : "Email it to us",
          body: (
            <>
              {fil ? "Ipadala sa " : "Send it to "}
              <a href={mailto} className="inline-flex items-center gap-1 font-bold text-blue decoration-2 underline-offset-[5px] [overflow-wrap:anywhere] hover:underline focus-visible:underline">
                <Icon name="mail" size={15} className="shrink-0" />
                {settings.email}
              </a>
              {fil ? ` na may subject na “${subject}”.` : ` with the subject “${subject}”.`}
            </>
          ),
        },
        { icon: "chat", title: fil ? "Kokontakin kayo" : "We contact you", body: fil ? "Tatawagan o ie-email ang mga napili para sa interview." : "Shortlisted applicants are contacted by phone or email for an interview." },
      ];

  const chapters: { id: string; kicker: string; title: string; body: ReactNode }[] = [
    {
      id: "role-about",
      kicker: fil ? "Ang posisyon" : "The role",
      title: fil ? "Tungkol sa posisyon" : "About the role",
      body: <p className="lead !max-w-[62ch] !text-ink">{summary}</p>,
    },
    ...(responsibilities.length
      ? [{ id: "role-duties", kicker: fil ? "Araw-araw" : "Day to day", title: fil ? "Mga gagawin" : "What you'll do", body: <CheckGrid items={responsibilities} icon="check" label={fil ? "Mga responsibilidad" : "Responsibilities"} /> }]
      : []),
    ...(requirements.length
      ? [{ id: "role-reqs", kicker: fil ? "Kailangan" : "You bring", title: fil ? "Mga kwalipikasyon" : "Qualifications", body: <CheckGrid items={requirements} icon="user-check" label={fil ? "Mga kwalipikasyon" : "Qualifications"} /> }]
      : []),
    // Only benefits the hospital itself has published; nothing is shown otherwise.
    ...(benefits.length
      ? [{ id: "role-benefits", kicker: fil ? "Para sa inyo" : "For you", title: fil ? "Mga benepisyo" : "Benefits", body: <CheckGrid items={benefits} icon="heart" label={fil ? "Mga benepisyo" : "Benefits"} /> }]
      : []),
    {
      id: "role-how",
      kicker: fil ? "Susunod na hakbang" : "Next steps",
      title: fil ? "Paano mag-apply" : "How to apply",
      body: (
        <div className="grid gap-6">
          {job.sample ? (
            // The page's one sample note (the hero eyebrow says "Sample posting" too).
            <Callout tone="sample">
              {fil
                ? "Halimbawang posting ito para sa preview na ito, hindi kasalukuyang bakante, kaya walang tinatanggap na aplikasyon dito. Para mag-apply sa MMCC, sundin ang mga hakbang sa ibaba."
                : "This is a sample posting for this preview, not a current vacancy, so no applications are taken here. To apply to MMCC, follow the steps below."}
            </Callout>
          ) : job.howToApply ? (
            <p className="max-w-[62ch] text-[1.0625rem] leading-relaxed text-ink">{fil ? job.howToApply.fil : job.howToApply.en}</p>
          ) : null}
          <Steps items={applySteps} variant="rail" />
          {accepting ? (
            <p className="max-w-[62ch] text-base leading-relaxed text-muted">
              {fil ? "Maaari ring i-email ang inyong CV sa " : "You can also email your CV to "}
              <a href={mailto} className="inline-flex items-center gap-1 font-bold text-blue decoration-2 underline-offset-[5px] [overflow-wrap:anywhere] hover:underline focus-visible:underline">
                <Icon name="mail" size={15} className="shrink-0" />
                {settings.email}
              </a>
              {fil ? ` na may subject na “${subject}”.` : ` with the subject “${subject}”.`}
            </p>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <>
      <article aria-labelledby="page-hero-title">
        <PageHero
          variant="profile"
          kicker={status}
          titleText={title}
          breadcrumb={<Breadcrumb fil={fil} items={[{ label: fil ? "Trabaho" : "Careers", href: "/careers" }, { label: title }]} />}
          facts={facts}
          actions={
            <>
              {accepting ? (
                <a href="#apply" className="btn btn-primary group">
                  {fil ? "Mag-apply ngayon" : "Apply now"} <Icon name="down" size={18} className="arrow-nudge" />
                </a>
              ) : (
                <a href={mailto} className="btn btn-primary">
                  <Icon name="mail" size={18} /> {fil ? "I-email ang CV" : "Email your CV"}
                </a>
              )}
              <ShareLink title={`${job.title} · Mindoro Medical Center-Calapan`} fil={fil} />
            </>
          }
          watermark="CV"
          fil={fil}
        >
          {!job.sample && job.sourceUrl ? (
            <a
              href={job.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex min-h-11 items-center gap-1.5 text-base font-semibold text-blue ${LINK_HOVER}`}
            >
              <Icon name="globe" size={16} /> {fil ? "Pinagmulan" : "Source"}: {hostOf(job.sourceUrl)}
              <Icon name="external" size={14} className="shrink-0" />
              <span className="sr-only"> {fil ? NEW_TAB.fil : NEW_TAB.en}</span>
            </a>
          ) : null}
        </PageHero>

        <div className="container-page section-pad-sm grid gap-12 lg:grid-cols-12 lg:gap-14">
          <div className="grid min-w-0 content-start gap-14 md:gap-16 lg:col-span-8">
            {chapters.map((c, i) => (
              <Chapter key={c.id} id={c.id} index={String(i + 1).padStart(2, "0")} kicker={c.kicker} title={c.title}>
                {c.body}
              </Chapter>
            ))}

            {accepting ? (
              <section id="apply" aria-label={fil ? "Form ng aplikasyon" : "Application form"} className="scroll-mt-28">
                <ApplyForm jobId={job.id} jobTitle={title} fil={fil} />
              </section>
            ) : !job.sample ? (
              <Callout tone="info" title={fil ? "Sarado na ang posisyong ito" : "This position is closed"}>
                {fil ? "Hindi na ito tumatanggap ng aplikasyon. Tingnan ang iba pang bakante sa ibaba." : "It is no longer taking applications. See the other openings below."}
              </Callout>
            ) : null}
          </div>

          <aside aria-labelledby="job-aside-title" className="min-w-0 lg:col-span-4 lg:sticky lg:top-28 lg:self-start">
            <div className="glass grid gap-5 rounded-panel p-6 md:p-7">
              <div>
                <p className="eyebrow-num">
                  <span>{fil ? "Sa isang tingin" : "At a glance"}</span>
                </p>
                <h2 id="job-aside-title" className="title-sm mt-2 text-ink">
                  {accepting ? (fil ? "Interesado sa posisyong ito?" : "Interested in this role?") : fil ? "Gustong mag-apply sa MMCC?" : "Want to apply to MMCC?"}
                </h2>
              </div>
              <div className="grid gap-4">
                <InfoRow icon="briefcase" label={fil ? "Departamento" : "Department"}>
                  {job.department}
                </InfoRow>
                <InfoRow icon="clock" label={fil ? "Uri" : "Job type"}>
                  {job.type}
                </InfoRow>
                <InfoRow icon="mail" label="Email">
                  <a href={mailto} className={`inline-flex min-h-11 items-center text-[0.9375rem] text-blue ${LINK_HOVER}`}>
                    {settings.email}
                  </a>
                </InfoRow>
              </div>
              {accepting ? (
                <a href="#apply" className="btn btn-primary w-full">
                  {fil ? "Mag-apply ngayon" : "Apply now"}
                </a>
              ) : (
                <a href={mailto} className="btn btn-primary w-full">
                  <Icon name="mail" size={18} /> {fil ? "I-email ang CV" : "Email your CV"}
                </a>
              )}
              <Link href="/careers#openings" className="group inline-flex min-h-11 items-center gap-2 font-bold text-blue">
                <Icon name="arrow-left" size={18} className="shrink-0" /> {fil ? "Lahat ng bakante" : "All openings"}
              </Link>
            </div>
          </aside>
        </div>
      </article>

      {others.length ? (
        <Section
          id="other-openings"
          tone="cloud"
          pad="sm"
          kicker={fil ? "Iba pang posisyon" : "Keep looking"}
          title={fil ? "Iba pang bakante" : "Other openings"}
          accent={1}
          headLayout="split"
          actions={
            <Link href="/careers#openings" className="btn btn-ghost group">
              {fil ? "Tingnan lahat" : "View all"} <Icon name="arrow" size={18} className="arrow-nudge" />
            </Link>
          }
          className="border-t border-line"
        >
          {!job.sample && others.some((o) => o.sample) ? (
            <Callout tone="sample" className="mb-5">
              {fil ? "Mga halimbawang bakante para sa preview na ito ang ilan sa mga ito." : "Some of these are sample openings for this preview."}
            </Callout>
          ) : null}
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {others.map((o, i) => (
              <li key={o.id} className="flex min-w-0">
                <ListRow
                  className="w-full"
                  href={`/careers/${jobSlug(o)}`}
                  icon="briefcase"
                  title={fil && o.titleFil ? o.titleFil : o.title}
                  meta={`${o.department} · ${o.type}`}
                  revealIndex={i}
                >
                  {fil ? "Na-post " : "Posted "}
                  <time dateTime={o.postedAt}>{formatDate(o.postedAt, undefined, fil ? "fil-PH" : "en-PH")}</time>
                </ListRow>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      <CtaSlab
        id="job-questions"
        kicker={fil ? "May tanong?" : "Questions?"}
        title={fil ? "May tanong tungkol sa trabaho sa MMCC?" : "Questions about working at MMCC?"}
        accent={2}
        lead={
          fil
            ? `Mag-email sa ${settings.email}, o makipag-ugnayan sa ospital.`
            : `Email ${settings.email}, or get in touch with the hospital.`
        }
        watermark="MMCC"
        actions={
          <>
            <a href={mailto} className="btn btn-light group">
              <Icon name="mail" size={18} /> {fil ? "Mag-email sa amin" : "Email us"}
              <Icon name="arrow" size={18} className="arrow-nudge" />
            </a>
            <Link href="/contact" className="btn btn-glass">
              {fil ? "Makipag-ugnayan" : "Contact us"}
            </Link>
          </>
        }
      />
    </>
  );
}
