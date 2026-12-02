import type { Metadata } from "next";
import { parseHeadline, sectionText } from "@/lib/pageText";
import { getPageText } from "@/lib/pageTextServer";
import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { Bento, Breadcrumb, Callout, ChipLink, FeatureCard, PageHero, Section } from "@/components/site/Blocks";
import { ConditionsBrowser } from "@/components/site/ConditionsBrowser";
import { CATEGORY_ICON_3D, toDept } from "@/components/site/pages/conditions/shared";
import { CONDITION_CATEGORIES, conditions, toConditionSummary } from "@/lib/conditions";
import { categoryFromSlug, categorySlug } from "@/lib/conditionCategories";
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
  // Banner words: CMS edit (Website content > Page text) or the default.
  const pt = getPageText("conditions", fil ? "fil" : "en");
  const head = parseHeadline(pt.title);
  const sp = await props.searchParams;
  const db = readDb();

  const depts = db.departments.map((d) => toDept(d, fil));
  const withConditions = depts.filter((d) => conditions.some((c) => c.departmentIds.includes(d.id)));
  const wanted = typeof sp.department === "string" ? sp.department : undefined;
  const active = wanted ? withConditions.find((d) => d.slug === wanted || d.id === wanted) : undefined;
  const initialCategory = categoryFromSlug(typeof sp.category === "string" ? sp.category : undefined);
  const initialQuery = typeof sp.q === "string" ? sp.q.slice(0, 80) : "";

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

  return (
    <>
      <PageHero
        variant="directory"
        breadcrumb={<Breadcrumb fil={fil} items={[{ label: fil ? "Mga sakit at gamutan" : "Conditions and treatments" }]} />}
        kicker={pt.kicker}
        titleText={head.text}
        accent={head.accent}
        lead={pt.lead}
        media={
          // Body-system 3D icon tiles: each links to the list filtered to that category
          // (?category=<slug>#conditions-list, so a filtered view can be shared). Desktop only; the
          // same categories are the filter chips below.
          <ul aria-label={fil ? "Mga bahagi ng katawan" : "Body systems"} className="hidden grid-cols-4 gap-2.5 lg:grid">
            {CONDITION_CATEGORIES.filter((c) => conditions.some((x) => x.category === c.id)).map((c, i) => (
              <li key={c.id} className="intro-card" style={{ "--d": `${240 + i * 40}ms` } as CSSProperties}>
                <Link
                  href={`/conditions?category=${categorySlug(c.id)}#conditions-list`}
                  title={fil ? c.fil : c.en}
                  aria-current={initialCategory === c.id ? "true" : undefined}
                  className={`group grid aspect-square place-items-center rounded-2xl shadow-soft transition-[transform,box-shadow] duration-200 hover:shadow-lift focus-visible:outline-offset-4 motion-safe:hover:-translate-y-1 ${
                    initialCategory === c.id ? "ring-4 ring-amber" : ""
                  } ${i % 5 === 0 ? "bg-action" : i % 3 === 0 ? "bg-amber-soft" : "glass"}`}
                >
                  <Image src={CATEGORY_ICON_3D[c.id]} alt="" width={192} height={192} sizes="4rem" className="h-[62%] w-[62%] drop-shadow-[0_6px_8px_rgba(5,63,92,0.2)] transition-transform duration-200 motion-safe:group-hover:scale-110" />
                  <span className="sr-only">{fil ? c.fil : c.en}</span>
                </Link>
              </li>
            ))}
          </ul>
        }
        watermark="A–Z"
        fil={fil}
      />

      <ConditionsBrowser
        key={`${active?.id ?? "all"}-${initialCategory ?? "all"}`}
        items={conditions.map(toConditionSummary)}
        fil={fil}
        depts={depts}
        departmentId={active?.id}
        initialQuery={initialQuery}
        initialCategory={initialCategory}
        deptNav={deptNav}
      />

      <Section
        id="about-guides"
        {...sectionText(pt, "about-guides")}
        tone="surface"
        index="02"
        headLayout="split"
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
    </>
  );
}
