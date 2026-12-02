import { parseHeadline, sectionText } from "@/lib/pageText";
import { getPageImages, getPageText } from "@/lib/pageTextServer";
import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumb, FeatureCard, PageHero, Section, Steps, type StepItem } from "@/components/site/Blocks";
import { Icon } from "@/components/site/Icon";
import { BuildingGallery } from "@/components/site/pages/about/BuildingGallery";
import { Mission } from "@/components/site/pages/about/Mission";
import { OnTheRecord } from "@/components/site/pages/about/OnTheRecord";
import { readDb } from "@/lib/db";
import { getLang } from "@/lib/lang";
import { LINK_HOVER } from "@/components/site/Links";

export async function generateMetadata(): Promise<Metadata> {
  const fil = (await getLang()) === "fil";
  return fil
    ? {
        title: "Tungkol sa MMCC",
        description: "Mindoro Medical Center-Calapan: pribadong Level 2 na ospital na accredited ng PhilHealth, sa Strong Republic Nautical Highway, Masipit, Calapan City, bukas 24 oras.",
      }
    : {
        title: "About MMCC",
        description: "Mindoro Medical Center-Calapan: a private, PhilHealth-accredited Level 2 hospital on the Strong Republic Nautical Highway in Masipit, Calapan City, open 24 hours.",
      };
}


export default async function AboutPage() {
  const fil = (await getLang()) === "fil";
  // Banner words: CMS edit (Website content > Page text) or the default.
  const pt = getPageText("about", fil ? "fil" : "en");
  const img = getPageImages("about", fil ? "fil" : "en");
  const head = parseHeadline(pt.title);
  const { settings, news } = readDb();

  // The real First Friday Holy Mass post (not sample), when it is still published.
  const massPost = news.find((p) => p.status === "published" && !p.sample && /holy-mass/i.test(p.slug));

  const values = fil
    ? [
        { icon: "heart", title: "Malasakit", body: "Inaalagaan namin ang bawat pasyente na parang sariling kapamilya, mula sa guwardiya hanggang sa doktor." },
        { icon: "clock", title: "Laging handa", body: "Bukas ang emergency room, laboratoryo at botika 24 oras, araw-araw, kahit pista opisyal." },
        { icon: "shield", title: "Ligtas at tapat", body: "Malinaw na paliwanag sa paggamot at sa bayarin. Walang sorpresa paglabas." },
        { icon: "users", title: "Para sa Mindoro", body: "Ospital na itinayo para sa komunidad ng Calapan at ng buong lalawigan." },
      ]
    : [
        { icon: "heart", title: "Malasakit", body: "We care for every patient as we would our own family, from the guard at the door to the doctor at the bedside." },
        { icon: "clock", title: "Always ready", body: "The emergency room, laboratory and pharmacy are open 24 hours, every day, holidays included." },
        { icon: "shield", title: "Safe and honest", body: "Clear explanations of treatment and of the bill. No surprises at discharge." },
        { icon: "users", title: "Made for Mindoro", body: "A hospital built for Calapan and the whole province, so families don't have to cross the sea for good care." },
      ];

  const timeline: StepItem[] = [
    {
      meta: fil ? "Marso 11, 2024" : "March 11, 2024",
      title: fil ? "Pagbabasbas at pagbubukas" : "Blessing and inauguration",
      body: fil ? "Binasbasan at pormal na binuksan ang ospital sa Masipit, Calapan." : "The hospital was blessed and formally opened in Masipit, Calapan.",
    },
    {
      meta: fil ? "Araw-araw" : "Every day",
      title: fil ? "24-oras na serbisyo" : "Round-the-clock care",
      body: fil ? "Emergency room, laboratoryo at botika na bukas anumang oras." : "Emergency room, laboratory and pharmacy open at any hour.",
    },
    {
      meta: fil ? "Tuwing unang Biyernes" : "Every first Friday",
      title: fil ? "Banal na Misa" : "First Friday Holy Mass",
      body: (
        <>
          <p>{fil ? "Para sa mga pasyente, pamilya at kawani, naka-live din sa Facebook." : "For patients, families and staff, also streamed live on Facebook."}</p>
          {massPost ? (
            <Link
              href={`/news/${massPost.slug}`}
              className={`group mt-2 inline-flex min-h-11 items-center gap-1.5 font-bold text-blue ${LINK_HOVER}`}
            >
              {fil ? "Basahin ang balita" : "Read the post"}
              <Icon name="arrow" size={16} className="arrow-nudge" />
            </Link>
          ) : null}
        </>
      ),
    },
    {
      meta: fil ? "Susunod" : "Next",
      title: fil ? "Online na serbisyo" : "Care online",
      body: fil ? "Appointment, HMO at feedback na magagawa mula sa cellphone." : "Appointments, HMO help and feedback from your phone, starting with this website.",
    },
  ];

  return (
    <>
      <PageHero
        variant="photo"
        kicker={pt.kicker}
        titleText={head.text}
        accent={head.accent}
        accentStyle="serif-mark"
        lead={pt.lead}
        breadcrumb={<Breadcrumb fil={fil} items={[{ label: fil ? "Tungkol sa amin" : "About" }]} />}
        photo={img.hero}
        photoShape="tilt"
        photoBadge={{ icon: "pin", title: "Masipit, Calapan City", text: "Strong Republic Nautical Highway" }}
        jump={[
          { href: "#record", label: fil ? "Nakatala" : "On the record", icon: "shield" },
          { href: "#mission", label: fil ? "Misyon" : "Mission", icon: "heart" },
          { href: "#promises", label: fil ? "Mga pangako" : "Promises", icon: "check" },
          { href: "#story", label: fil ? "Kuwento" : "Story", icon: "calendar" },
          { href: "#building", label: fil ? "Gusali" : "Building", icon: "building" },
        ]}
        watermark="MMCC"
        fil={fil}
      />

      <Section
        id="record"
        {...sectionText(pt, "record")}
        tone="surface"
        index="01"
        headLayout="split"
        actions={
          <Link href="/services#hmo-partners" className="btn btn-ghost group">
            <Icon name="card" size={18} /> {fil ? "Tingnan ang mga HMO" : "See accepted HMOs"}
            <Icon name="arrow" size={18} className="arrow-nudge" />
          </Link>
        }
      >
        <OnTheRecord settings={settings} fil={fil} />
      </Section>

      <Section
        id="mission"
        {...sectionText(pt, "mission")}
        tone="cloud"
        index="02"
      >
        <Mission fil={fil} />
      </Section>

      <Section
        id="promises"
        {...sectionText(pt, "promises")}
        tone="soft"
        index="03"
        headAlign="center"
      >
        <ul role="list" className="grid gap-4 sm:grid-cols-2 md:gap-5 lg:grid-cols-4 lg:pb-10">
          {values.map((v, i) => (
            // Cards 2 and 4 sit lower on wide screens (a static offset for rhythm, not an animation).
            <li key={v.title} className={`min-w-0 ${i % 2 === 1 ? "lg:translate-y-10" : ""}`}>
              <FeatureCard title={v.title} icon={v.icon} iconTone="gold" index={String(i + 1).padStart(2, "0")} revealIndex={i}>
                <p>{v.body}</p>
              </FeatureCard>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        id="story"
        {...sectionText(pt, "story")}
        tone="surface"
        index="04"
        headLayout="split"
      >
        <Steps items={timeline} variant="timeline" accent="gold" />
      </Section>

      <Section
        id="building"
        {...sectionText(pt, "building")}
        tone="navy"
        index="05"
        headLayout="split"
        watermark="05"
      >
        <BuildingGallery fil={fil} photos={img} />
      </Section>
    </>
  );
}
