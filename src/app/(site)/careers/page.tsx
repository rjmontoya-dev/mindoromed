import type { Metadata } from "next";
import Link from "next/link";
import { Bento, BentoItem, Breadcrumb, CtaSlab, EmptyState, FeatureCard, PageHero, Section, Steps, type HeroFact } from "@/components/site/Blocks";
import { payerCount } from "@/lib/hmoNames";
import { JobList, type JobCardData } from "@/components/site/Forms";
import { Icon, IconTile } from "@/components/site/Icon";
import { hostOf } from "@/components/site/pages/news-careers/careers";
import { currentAccreditations } from "@/lib/accreditations";
import { readDb } from "@/lib/db";
import { jobSlug } from "@/lib/doctors";
import { formatDate } from "@/lib/format";
import { getLang } from "@/lib/lang";
import { BUILDING, PHOTOS } from "@/lib/media";
import type { Job } from "@/lib/types";
import { NEW_TAB, LINK_HOVER } from "@/components/site/Links";

export async function generateMetadata(): Promise<Metadata> {
  const fil = (await getLang()) === "fil";
  return fil
    ? { title: "Trabaho", description: "Mga bukas na posisyon sa Mindoro Medical Center-Calapan sa Calapan City, Oriental Mindoro, at kung paano mag-apply." }
    : { title: "Careers", description: "Open positions at Mindoro Medical Center-Calapan in Calapan City, Oriental Mindoro, and how to apply." };
}


/** Server-side, language-ready data for one card in the openings list. */
function jobCardData(j: Job, fil: boolean): JobCardData {
  return {
    id: j.id,
    slug: jobSlug(j),
    title: fil && j.titleFil ? j.titleFil : j.title,
    titleAlt: j.title,
    department: j.department,
    type: j.type,
    typeLabel: j.type,
    postedAt: j.postedAt,
    postedLabel: formatDate(j.postedAt, { month: "long", day: "numeric", year: "numeric" }, fil ? "fil-PH" : "en-PH"),
    summary: (fil && j.summaryFil) || j.summary,
    sample: Boolean(j.sample),
    sourceUrl: !j.sample && j.sourceUrl ? j.sourceUrl : undefined,
    sourceName: !j.sample && j.sourceUrl ? hostOf(j.sourceUrl) : undefined,
  };
}

/** "Source: …" link under a fact card (external, new tab). */
function SourceLink({ href, name, fil }: { href: string; name: string; fil: boolean }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex min-h-11 items-center gap-1.5 text-[0.9375rem] font-semibold text-blue ${LINK_HOVER}`}
    >
      {fil ? "Pinagmulan" : "Source"}: {name}
      <Icon name="external" size={14} className="shrink-0" />
      <span className="sr-only"> {fil ? NEW_TAB.fil : NEW_TAB.en}</span>
    </a>
  );
}

export default async function CareersPage() {
  const fil = (await getLang()) === "fil";
  const db = readDb();
  const { settings } = db;
  const jobs = db.jobs.filter((j) => j.open).sort((a, b) => b.postedAt.localeCompare(a.postedAt));
  const cards = jobs.map((j) => jobCardData(j, fil));

  // "Why MMCC": only facts already verified in site data, each with its public source where there is one.
  // (The old "N clinical departments" card is gone: it counted sample departments.)
  const ph = currentAccreditations(settings.accreditations).find((a) => a.id === "philhealth-hospital");
  const bls = settings.facts?.find((f) => f.id === "fact-bls-training");
  const payers = payerCount(db.hmo);
  const er = settings.phones.find((p) => p.emergency) ?? settings.phones[0];

  type Small = { key: string; title: string; icon: string; body: string; tone?: "mist"; source?: { url: string; name: string } };
  const small: Small[] = [
    ...(ph
      ? [{ key: "ph", icon: "shield", title: fil ? ph.name.fil : ph.name.en, body: fil ? ph.detail.fil : ph.detail.en, source: { url: ph.evidenceUrl, name: fil ? "Listahan ng PhilHealth" : "PhilHealth list" } }]
      : []),
    {
      key: "hmo",
      icon: "card",
      tone: "mist" as const,
      title: fil ? "Sariling HMO department" : "Its own HMO department",
      body: fil
        ? `Tumutulong sa mga pasyenteng may PhilHealth at sa mga miyembro ng ${payers} HMO at insurer na may MMCC sa kanilang listahan ng provider.`
        : `Helps patients with PhilHealth and members of the ${payers} HMOs and insurers whose provider lists include MMCC.`,
    },
    ...(bls
      ? [{ key: "bls", icon: "badge", title: fil ? "Training sa loob ng ospital" : "Training on site", body: fil ? bls.text.fil : bls.text.en, source: { url: bls.sourceUrl, name: bls.sourceName } }]
      : []),
  ];
  const lgSpan = small.length === 3 ? "lg:col-span-4" : small.length === 2 ? "lg:col-span-6" : "lg:col-span-12";

  // Only real (non-sample) openings have an application form.
  const anyForm = jobs.some((j) => !j.sample);
  const steps = fil
    ? [
        anyForm
          ? { icon: "send", title: "Mag-apply online o mag-email", body: "Pumili ng bakante at gamitin ang form nito, o i-email ang inyong CV." }
          : { icon: "send", title: "Mag-apply sa email", body: "I-email ang inyong CV at ang posisyong gusto ninyo." },
        { icon: "clipboard", title: "Susuriin ng HR", body: "Binabasa ng HR ang mga aplikasyon at pinipili ang mga tugma sa posisyon." },
        { icon: "chat", title: "Interview", body: "Tatawagan o ie-email ang mga napili para sa interview." },
        { icon: "check", title: "Mga requirement", body: "Ipapaalam ng HR ang mga dokumento at pre-employment na pagsusuring kailangan, gaya ng lisensya at medical exam." },
        { icon: "users", title: "Onboarding", body: "Orientation sa ospital, sa inyong team at sa inyong mga gagawin." },
      ]
    : [
        anyForm
          ? { icon: "send", title: "Apply online or by email", body: "Pick an opening and use its form, or email your CV." }
          : { icon: "send", title: "Apply by email", body: "Email your CV and the position you are interested in." },
        { icon: "clipboard", title: "HR review", body: "HR reads each application and shortlists the ones that fit the role." },
        { icon: "chat", title: "Interview", body: "Shortlisted applicants are contacted by phone or email for an interview." },
        { icon: "check", title: "Requirements", body: "HR tells you which documents and pre-employment checks are needed, such as your licence and a medical exam." },
        { icon: "users", title: "Onboarding", body: "An orientation to the hospital, your team and your role." },
      ];

  const generalMail = `mailto:${settings.email}?subject=${encodeURIComponent("General application")}`;

  const facts: HeroFact[] = [
    { icon: "pin", label: fil ? "Lokasyon" : "Location", value: "Masipit, Calapan City" },
    { icon: "clock", label: "Emergency room", value: fil ? "Bukas 24 oras" : "Open 24 hours" },
    ...(ph ? [{ icon: "shield", label: "PhilHealth", value: fil ? "Level 2, 60 kama" : "Level 2, 60 beds" }] : []),
  ];

  return (
    <>
      <PageHero
        variant="photo"
        kicker={fil ? "Trabaho sa MMCC" : "Careers at MMCC"}
        titleText={fil ? "Dalhin ang inyong galing, palaguin ang karera" : "Bring your skills, grow your career"}
        accent={1}
        accentStyle="serif-mark"
        lead={
          fil
            ? "Sumali sa mga doktor, nars at kawani ng isang bagong pribadong ospital sa Calapan City na bukas 24 oras para sa mga taga-Mindoro."
            : "Join the doctors, nurses and staff of a new private hospital in Calapan City, open 24 hours for the people of Mindoro."
        }
        breadcrumb={<Breadcrumb fil={fil} items={[{ label: fil ? "Trabaho" : "Careers" }]} />}
        photo={PHOTOS["care-team"]}
        photoShape="notch"
        photoBadge={{ icon: "pin", title: "Calapan City", text: "Nautical Highway, Masipit" }}
        facts={facts}
        actions={
          <>
            <a href="#openings" className="btn btn-primary group">
              {fil ? "Tingnan ang bakante" : "See open positions"} <Icon name="down" size={18} className="arrow-nudge" />
            </a>
            <a href={generalMail} className="btn btn-ghost">
              <Icon name="mail" size={18} /> {fil ? "I-email ang CV" : "Email your CV"}
            </a>
          </>
        }
        jump={[
          { href: "#why", label: fil ? "Bakit MMCC" : "Why MMCC", icon: "sparkle" },
          { href: "#hiring", label: fil ? "Paano mag-apply" : "How hiring works", icon: "clipboard" },
          { href: "#openings", label: fil ? "Mga bakante" : "Open positions", icon: "briefcase" },
        ]}
        watermark="MMCC"
        fil={fil}
      />

      <Section
        id="why"
        tone="surface"
        index="01"
        kicker={fil ? "Bakit MMCC" : "Why work at MMCC"}
        title={fil ? "Ang ospital na inyong sasalihan" : "The hospital you'd be joining"}
        accent={fil ? 2 : 3}
        headLayout="split"
        lead={fil ? "Mga totoong detalye tungkol sa MMCC, may link sa pinagmulan kung mayroon." : "Facts about MMCC, with a link to the public source where there is one."}
      >
        <Bento>
          <FeatureCard
            title={fil ? "Bagong ospital sa Calapan" : "A new hospital in Calapan"}
            icon="sparkle"
            size="lg"
            photo={BUILDING.aerialFront}
            photoShape="side"
            photoSizes="(min-width: 1248px) 22rem, (min-width: 768px) 40vw, 100vw"
            className="md:col-span-6 lg:col-span-7"
            revealIndex={0}
          >
            {fil
              ? "Binasbasan at pormal na binuksan noong Marso 11, 2024 sa Masipit, Lungsod ng Calapan, sa Strong Republic Nautical Highway."
              : "Blessed and formally opened on March 11, 2024 in Masipit, Calapan City, on the Strong Republic Nautical Highway."}
          </FeatureCard>

          {/* No revealIndex: this card holds a Call ER button, which is never opacity-animated. */}
          <BentoItem span={{ lg: 5, md: 6 }} tone="navy" className="flex flex-col">
            <div className="flex items-start justify-between gap-4">
              <IconTile name="siren" size="lg" tone="dark" />
              <span aria-hidden="true" className="outline-num -mr-1 -mt-1 text-[clamp(3rem,5vw,4.5rem)]">
                24/7
              </span>
            </div>
            <h3 className="title-card mt-5 text-white">{fil ? "Emergency room na bukas 24 oras" : "A 24-hour emergency room"}</h3>
            <p className="mt-3 text-base leading-relaxed text-white/85">{fil ? "Bukas ang ER araw at gabi." : "The ER is open day and night."}</p>
            <div className="mt-auto pt-6">
              <a href={`tel:${er.tel}`} className="btn btn-er">
                <Icon name="phone" size={18} />
                <span>
                  {fil ? "Emergency at main line" : "Emergency and main line"} <span className="tabular-nums">{er.display}</span>
                </span>
              </a>
            </div>
          </BentoItem>

          {small.map((s, i) => (
            <FeatureCard
              key={s.key}
              title={s.title}
              icon={s.icon}
              tone={s.tone ?? "surface"}
              className={`${small.length % 2 === 1 && i === small.length - 1 ? "md:col-span-6" : "md:col-span-3"} ${lgSpan}`}
              revealIndex={i + 2}
              footer={s.source ? <SourceLink href={s.source.url} name={s.source.name} fil={fil} /> : undefined}
            >
              {s.body}
            </FeatureCard>
          ))}
        </Bento>
      </Section>

      <Section
        id="hiring"
        tone="navy"
        index="02"
        kicker={fil ? "Paano mag-apply" : "How hiring works"}
        title={fil ? "Mula aplikasyon hanggang unang araw" : "From application to your first day"}
        accent={fil ? 2 : 3}
        headLayout="split"
        lead={
          fil
            ? "Ito ang karaniwang proseso ng pag-hire sa ospital. Kukumpirmahin ng HR ng MMCC ang eksaktong hakbang para sa bawat posisyon."
            : "This is the typical hospital hiring process. MMCC's HR confirms the exact steps for each role."
        }
      >
        <Steps items={steps} variant="cards" tone="navy" />
      </Section>

      <Section
        id="openings"
        tone="cloud"
        index="03"
        kicker={fil ? "Bukas na posisyon" : "Open positions"}
        title={fil ? "Hanapin ang susunod ninyong posisyon" : "Find your next role"}
        accent={fil ? 1 : 2}
        headLayout="split"
        lead={
          fil
            ? "Hanapin ayon sa pangalan, departamento o uri ng trabaho, at buksan ang posisyon para sa buong detalye."
            : "Search by name, department or job type, then open a role for the full details."
        }
      >
        {cards.length ? (
          <JobList jobs={cards} fil={fil} />
        ) : (
          <EmptyState
            icon="briefcase"
            title={fil ? "Walang bukas na posisyon sa ngayon" : "There are no open positions at the moment"}
            body={fil ? "Bumalik ulit, o i-email ang inyong CV para sa mga susunod na bakante." : "Check back soon, or email your CV for future openings."}
            actions={
              <a href={generalMail} className="btn btn-primary">
                <Icon name="mail" size={18} /> {fil ? "I-email ang CV" : "Email your CV"}
              </a>
            }
          />
        )}
      </Section>

      <CtaSlab
        id="general-application"
        kicker={fil ? "Pangkalahatang aplikasyon" : "General application"}
        title={fil ? "Wala ang hinahanap ninyong posisyon?" : "Don't see your role?"}
        accent={2}
        lead={
          fil
            ? "Ipadala ang inyong CV na may subject na “General application” at isama kung anong posisyon ang gusto ninyo."
            : "Send your CV with the subject “General application” and tell us which kind of role you are looking for."
        }
        watermark="CV"
        actions={
          <>
            <a href={generalMail} className="btn btn-light group">
              <Icon name="mail" size={18} /> {fil ? "Ipadala ang CV" : "Send your CV"}
              <Icon name="arrow" size={18} className="arrow-nudge" />
            </a>
            <Link href="/contact" className="btn btn-glass">
              {fil ? "Makipag-ugnayan" : "Contact us"}
            </Link>
          </>
        }
        aside={
          <dl className="glass-dark grid gap-4 rounded-feature p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <IconTile name="mail" size="sm" tone="dark" />
              <div className="min-w-0">
                <dt className="text-[0.8125rem] font-bold uppercase tracking-[0.08em] text-white/85">Email</dt>
                <dd className="font-bold text-white [overflow-wrap:anywhere]">
                  <a href={generalMail} className={`inline-flex min-h-11 items-center ${LINK_HOVER}`}>
                    {settings.email}
                  </a>
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <IconTile name="clipboard" size="sm" tone="dark" />
              <div className="min-w-0">
                <dt className="text-[0.8125rem] font-bold uppercase tracking-[0.08em] text-white/85">{fil ? "Subject" : "Subject line"}</dt>
                <dd lang="en" className="font-bold text-white">General application</dd>
              </div>
            </div>
          </dl>
        }
      />
    </>
  );
}
