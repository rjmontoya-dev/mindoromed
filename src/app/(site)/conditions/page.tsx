import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";
import { Bento, Breadcrumb, Callout, ChipLink, CtaSlab, FeatureCard, PageHero, Section } from "@/components/site/Blocks";
import { ChatButton } from "@/components/site/ChatButton";
import { ConditionsBrowser } from "@/components/site/ConditionsBrowser";
import { Icon } from "@/components/site/Icon";
import { CATEGORY_ICON, toDept } from "@/components/site/pages/conditions/shared";
import { CONDITION_CATEGORIES, conditions, toConditionSummary } from "@/lib/conditions";
import { readDb } from "@/lib/db";
import { getLang, langMetadata } from "@/lib/lang";

export function generateMetadata(): Promise<Metadata> {
  return langMetadata(
    {
      title: "Conditions and treatments",
      description: "Plain-language guides to common conditions: symptoms, when to go to the ER, tests, treatment and where to get care at Mindoro Medical Center-Calapan.",
    },
    {
      title: "Mga sakit at gamutan",
      description: "Mga gabay sa simpleng salita tungkol sa mga karaniwang sakit: mga sintomas, kailan pupunta sa ER, mga pagsusuri, gamutan at kung saan magpapatingin sa Mindoro Medical Center-Calapan.",
    },
  );
}

export default async function ConditionsPage(props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const fil = (await getLang()) === "fil";
  const sp = await props.searchParams;
  const db = readDb();
  const er = db.settings.phones.find((p) => p.emergency) ?? db.settings.phones[0];

  const depts = db.departments.map((d) => toDept(d, fil));
  const withConditions = depts.filter((d) => conditions.some((c) => c.departmentIds.includes(d.id)));
  const wanted = typeof sp.department === "string" ? sp.department : undefined;
  const active = wanted ? withConditions.find((d) => d.slug === wanted || d.id === wanted) : undefined;
  const initialQuery = typeof sp.q === "string" ? sp.q.slice(0, 80) : "";
  const categoryCount = new Set(conditions.map((c) => c.category)).size;

  // "Where to go" filter: plain links (?department=<slug>), so a filtered view can be shared.
  const deptNav = (
    <nav aria-labelledby="cond-where-label" className="grid min-w-0 gap-2 lg:grid-cols-[10.5rem_minmax(0,1fr)] lg:items-start">
      <p id="cond-where-label" className="eyebrow-num lg:pt-3">
        {fil ? "Saan pupunta" : "Where to go"}
      </p>
      <ul className="scroll-row scroll-row-inset min-w-0">
        <li>
          <ChipLink href="/conditions#conditions-list" active={!active}>
            {fil ? "Lahat ng departamento" : "All departments"}
          </ChipLink>
        </li>
        {withConditions.map((d) => (
          <li key={d.id}>
            <ChipLink href={`/conditions?department=${d.slug}#conditions-list`} active={active?.id === d.id} icon={d.icon} count={conditions.filter((c) => c.departmentIds.includes(d.id)).length}>
              {d.label}
            </ChipLink>
          </li>
        ))}
      </ul>
    </nav>
  );

  // Emergency strip: words, icon and number (never colour alone), never animated.
  const erStrip = (
    <Callout
      tone="er"
      title={fil ? "May emergency?" : "Having an emergency?"}
      action={
        <a href={`tel:${er.tel}`} className="btn btn-er">
          <Icon name="phone" size={18} /> {fil ? "Tawagan ang ER" : "Call the ER"}
          <span className="tabular-nums">{er.display}</span>
        </a>
      }
    >
      {fil ? (
        <>Huwag nang magbasa pa. Tumawag sa <span className="whitespace-nowrap font-bold tabular-nums">{er.display}</span> o pumunta agad sa aming ER, bukas 24 oras. Puwede ring tumawag sa 911.</>
      ) : (
        <>Don&apos;t wait to read up. Call <span className="whitespace-nowrap font-bold tabular-nums">{er.display}</span> or come straight to our ER, open 24 hours. You can also call 911.</>
      )}
    </Callout>
  );

  return (
    <>
      <PageHero
        variant="directory"
        breadcrumb={<Breadcrumb fil={fil} items={[{ label: fil ? "Mga sakit at gamutan" : "Conditions and treatments" }]} />}
        kicker={fil ? "Mga sakit at gamutan" : "Conditions and treatments"}
        titleText={fil ? "Unawain ang inyong kalusugan, sa simpleng salita" : "Understand your health, in plain words"}
        accent={3}
        lead={
          fil
            ? "Maikling gabay sa mga karaniwang sakit: mga sintomas, kailan dapat pumunta agad sa ER, mga pagsusuri at gamutan, at kung saan magpapatingin sa MMCC."
            : "Short guides to common conditions: the signs to watch for, when to go to the ER right away, the tests and treatments involved, and where to get care at MMCC."
        }
        facts={[
          { icon: "book", label: fil ? "Mga gabay" : "Guides", value: fil ? `${conditions.length} kondisyon` : `${conditions.length} conditions` },
          { icon: "layers", label: fil ? "Bahagi ng katawan" : "Body systems", value: fil ? `${categoryCount} kategorya` : `${categoryCount} categories` },
        ]}
        media={
          // Body-system icon cluster (decorative: the same categories are the filter chips below).
          <ul aria-hidden="true" className="hidden grid-cols-4 gap-2.5 lg:grid">
            {CONDITION_CATEGORIES.filter((c) => conditions.some((x) => x.category === c.id)).map((c, i) => (
              <li
                key={c.id}
                className={`intro-card grid aspect-square place-items-center rounded-2xl shadow-soft ${i % 5 === 0 ? "bg-action text-white" : i % 3 === 0 ? "bg-amber-soft text-gold-deep" : "glass text-blue"}`}
                style={{ "--d": `${240 + i * 40}ms` } as CSSProperties}
              >
                <Icon name={CATEGORY_ICON[c.id]} size={26} />
              </li>
            ))}
          </ul>
        }
        watermark="A–Z"
        fil={fil}
      />

      <ConditionsBrowser
        key={active?.id ?? "all"}
        items={conditions.map(toConditionSummary)}
        fil={fil}
        depts={depts}
        departmentId={active?.id}
        initialQuery={initialQuery}
        deptNav={deptNav}
        erStrip={erStrip}
      />

      <Section
        id="about-guides"
        tone="surface"
        index="02"
        kicker={fil ? "Tungkol sa mga gabay na ito" : "About these guides"}
        title={fil ? "Impormasyon, hindi diagnosis" : "Information, not a diagnosis"}
        accent={fil ? 2 : 3}
        headLayout="split"
        lead={
          fil
            ? "Pangkalahatang impormasyon lamang ang bawat gabay at hindi pamalit sa pagpapatingin. Kausapin ang doktor tungkol sa inyong sitwasyon."
            : "Each guide is general information only and does not replace a consultation. Talk to a doctor about your situation."
        }
        className="border-t border-line"
      >
        <Bento>
          <FeatureCard
            title={fil ? "Sa simpleng salita" : "In plain words"}
            icon="book"
            className="md:col-span-3 lg:col-span-4"
            revealIndex={0}
          >
            {fil
              ? "Isinulat mula sa mga pampublikong pahina ng WHO, US CDC, UK NHS at MedlinePlus. Nakalista ang mga sanggunian sa bawat gabay."
              : "Written from public pages by WHO, the US CDC, the UK NHS and MedlinePlus. The sources are listed on every guide."}
          </FeatureCard>
          <FeatureCard
            title={fil ? "Emergency muna" : "Emergencies first"}
            icon="siren"
            iconTone="er"
            className="md:col-span-3 lg:col-span-4"
            revealIndex={1}
          >
            {fil
              ? "Nasa itaas ng bawat gabay ang mga senyales na dapat na kayong pumunta agad sa ER."
              : "Every guide opens with the signs that mean you should go to the ER right away."}
          </FeatureCard>
          <FeatureCard
            title={fil ? "Saan magpapatingin" : "Where to get care"}
            icon="stethoscope"
            className="md:col-span-6 lg:col-span-4"
            revealIndex={2}
          >
            {fil
              ? "May link ang bawat gabay sa mga kaugnay na departamento at profile ng doktor sa MMCC, at sa request ng appointment."
              : "Each guide links to the related MMCC departments and doctor profiles, and to the appointment request."}
          </FeatureCard>
        </Bento>
        <Callout tone="sample" className="mt-6">
          {fil
            ? "Halimbawang nilalaman para sa preview na ito ang mga pangalan ng departamento at profile ng doktor. Ang mga gabay ay mula sa mga pampublikong sanggunian na nakalista sa bawat pahina."
            : "Department names and doctor profiles are sample content for this preview. The guides are written from the public sources listed on each page."}
        </Callout>
      </Section>

      <CtaSlab
        id="conditions-cta"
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
            <Link href="/doctors" className="btn btn-glass">
              <Icon name="stethoscope" size={18} /> {fil ? "Hanapin ang doktor" : "Find a doctor"}
            </Link>
          </>
        }
        watermark="MMCC"
      />
    </>
  );
}
