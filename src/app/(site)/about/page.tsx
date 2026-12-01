import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumb, CtaSlab, FeatureCard, PageHero, Section, Steps, type HeroFact, type StepItem } from "@/components/site/Blocks";
import { payerCount } from "@/lib/hmoNames";
import { CubeIcon } from "@/components/site/HeroBits";
import { Icon, IconTile } from "@/components/site/Icon";
import { TourButton } from "@/components/site/motion/TourButton";
import { BuildingGallery } from "@/components/site/pages/about/BuildingGallery";
import { Mission } from "@/components/site/pages/about/Mission";
import { OnTheRecord } from "@/components/site/pages/about/OnTheRecord";
import { readDb } from "@/lib/db";
import { getLang } from "@/lib/lang";
import { localLandmark } from "@/lib/landmark";
import { BUILDING } from "@/lib/media";
import { NEW_TAB, LINK_HOVER } from "@/components/site/Links";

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
  const { settings, hmo, news } = readDb();

  const beds = settings.stats.find((s) => /bed/i.test(s.label))?.value;
  const landmark = localLandmark(settings.landmark, fil);
  // The real First Friday Holy Mass post (not sample), when it is still published.
  const massPost = news.find((p) => p.status === "published" && !p.sample && /holy-mass/i.test(p.slug));

  const facts: HeroFact[] = [
    { icon: "calendar", label: fil ? "Binuksan" : "Opened", value: fil ? "Marso 11, 2024" : "March 11, 2024" },
    { icon: "shield", label: "PhilHealth", value: beds ? (fil ? `Level 2 · ${beds} kama` : `Level 2 · ${beds} beds`) : "Level 2" },
    { icon: "clock", label: fil ? "Bukas" : "Open", value: fil ? "24 oras" : "24 hours" },
  ];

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
        kicker={fil ? "Tungkol sa MMCC" : "About MMCC"}
        title={
          fil ? (
            <>
              Ospital na <span className="accent-serif accent-grad">tahanan</span> ng malasakit
            </>
          ) : (
            <>
              A hospital that feels like <span className="accent-serif accent-grad">home</span>
            </>
          )
        }
        lead={
          fil
            ? "Ang Mindoro Medical Center-Calapan ay isang pribadong ospital sa Strong Republic Nautical Highway, Masipit, Lungsod ng Calapan. Bukas kami 24 oras na may emergency room, mga specialist clinic, laboratoryo at imaging, at sariling HMO department."
            : "Mindoro Medical Center-Calapan is a private hospital on the Strong Republic Nautical Highway in Masipit, Calapan City. We are open 24 hours, with an emergency room, specialist clinics, laboratory and imaging, and our own HMO department."
        }
        breadcrumb={<Breadcrumb fil={fil} items={[{ label: fil ? "Tungkol sa amin" : "About" }]} />}
        photo={BUILDING.aerialFront}
        photoShape="tilt"
        photoBadge={{ icon: "pin", title: "Masipit, Calapan City", text: "Strong Republic Nautical Highway" }}
        facts={facts}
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
        tone="surface"
        index="01"
        kicker={fil ? "Nakatala" : "On the record"}
        title={fil ? "Mga datos na masusuri ninyo" : "Facts you can check"}
        accent={fil ? 2 : 1}
        headLayout="split"
        lead={
          fil
            ? "Mga datos mula sa pampublikong pinagmulan: mga listahan ng PhilHealth, listahan ng provider ng bawat HMO, mga balita at ang sariling mga post ng ospital. May link sa pinagmulan kung mayroon."
            : "Figures from public sources: PhilHealth's lists, each HMO's provider list, news reports and the hospital's own posts. Each one links to its source where there is one."
        }
        actions={
          <Link href="/services#hmo-partners" className="btn btn-ghost group">
            <Icon name="card" size={18} /> {fil ? "Tingnan ang mga HMO" : "See accepted HMOs"}
            <Icon name="arrow" size={18} className="arrow-nudge" />
          </Link>
        }
      >
        <OnTheRecord settings={settings} payers={payerCount(hmo)} fil={fil} />
      </Section>

      <Section
        id="mission"
        tone="cloud"
        index="02"
        kicker={fil ? "Aming misyon" : "Our mission"}
        title={fil ? "Ang aming misyon at sagisag" : "Our mission and emblem"}
        accent={1}
      >
        <Mission fil={fil} />
      </Section>

      <Section
        id="promises"
        tone="soft"
        index="03"
        kicker={fil ? "Ang nagpapaiba sa amin" : "What makes us different"}
        title={fil ? "Apat na pangako sa bawat pasyente" : "Four promises to every patient"}
        accent={2}
        headAlign="center"
      >
        <ul role="list" className="grid gap-4 sm:grid-cols-2 md:gap-5 lg:grid-cols-4 lg:pb-10">
          {values.map((v, i) => (
            // Cards 2 and 4 sit lower on wide screens (a static offset for rhythm, not an animation).
            <li key={v.title} className={`min-w-0 ${i % 2 === 1 ? "lg:translate-y-10" : ""}`}>
              <FeatureCard title={v.title} icon={v.icon} index={String(i + 1).padStart(2, "0")} revealIndex={i}>
                <p>{v.body}</p>
              </FeatureCard>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        id="story"
        tone="surface"
        index="04"
        kicker={fil ? "Aming kuwento" : "Our story"}
        title={fil ? "Mula sa pagbabasbas hanggang ngayon" : "From blessing day to today"}
        accent={2}
        headLayout="split"
        lead={
          fil
            ? "Bagong ospital sa Nautical Highway, at ang mga nagawa nito mula nang magbukas noong Marso 11, 2024."
            : "A young hospital on the Nautical Highway, and what it has done since opening on March 11, 2024."
        }
      >
        <Steps items={timeline} variant="timeline" />
      </Section>

      <Section
        id="building"
        tone="navy"
        index="05"
        kicker={fil ? "Ang aming gusali" : "Our building"}
        title={fil ? "Ang aming tahanan sa Calapan" : "Our home in Calapan"}
        accent={1}
        headLayout="split"
        lead={
          fil
            ? "Ang ospital sa tabi ng Strong Republic Nautical Highway sa Masipit, katabi ng mga palayan."
            : "The hospital on the Strong Republic Nautical Highway in Masipit, beside the rice fields."
        }
        watermark="05"
      >
        <BuildingGallery fil={fil} />
      </Section>

      <CtaSlab
        id="visit-cta"
        kicker={fil ? "Bumisita" : "Visit us"}
        title={fil ? "Gusto ninyong makita ang ospital?" : "Want to see the hospital for yourself?"}
        accent={fil ? 1 : 2}
        lead={
          fil
            ? "Dumaan anumang oras: hindi nagsasara ang emergency room. O silipin muna kami sa Facebook o sa 3D tour."
            : "Drop by any time: the emergency room never closes. Or look around first, on Facebook or in the 3D tour."
        }
        watermark="MMCC"
        actions={
          <>
            <Link href="/contact" className="btn btn-light group">
              <Icon name="pin" size={18} /> {fil ? "Paano pumunta" : "How to get here"}
              <Icon name="arrow" size={18} className="arrow-nudge" />
            </Link>
            <a href={settings.facebook} target="_blank" rel="noopener noreferrer" className="btn btn-glass">
              <Icon name="facebook" size={18} /> Facebook
              <span className="sr-only"> {fil ? NEW_TAB.fil : NEW_TAB.en}</span>
            </a>
            <TourButton stop={0} className="btn btn-glass">
              <CubeIcon size={18} /> {fil ? "Mag-3D tour" : "Take the 3D tour"}
            </TourButton>
          </>
        }
        aside={
          <div className="glass-dark reveal rounded-feature p-6 md:p-7" style={{ "--reveal-delay": "160ms" } as CSSProperties}>
            <ul role="list" className="grid gap-5">
              <li className="flex items-start gap-3">
                <IconTile name="pin" size="sm" tone="dark" />
                <div className="min-w-0 pt-0.5">
                  <p className="text-[0.8125rem] font-bold uppercase tracking-[0.08em] text-aqua">{fil ? "Tirahan" : "Address"}</p>
                  <p className="font-semibold leading-snug text-white [overflow-wrap:anywhere]">{settings.address}</p>
                </div>
              </li>
              {landmark.text ? (
                <li className="flex items-start gap-3">
                  <IconTile name="building" size="sm" tone="dark" />
                  <div className="min-w-0 pt-0.5">
                    <p className="text-[0.8125rem] font-bold uppercase tracking-[0.08em] text-aqua">{fil ? "Palatandaan" : "Landmark"}</p>
                    <p lang={landmark.en ? "en" : undefined} className="font-semibold leading-snug text-white">
                      {landmark.text}
                    </p>
                  </div>
                </li>
              ) : null}
              <li className="flex items-start gap-3">
                <IconTile name="clock" size="sm" tone="dark" />
                <div className="min-w-0 pt-0.5">
                  <p className="text-[0.8125rem] font-bold uppercase tracking-[0.08em] text-aqua">Emergency room</p>
                  <p className="font-semibold leading-snug text-white">{fil ? "Bukas 24 oras, araw-araw" : "Open 24 hours, every day"}</p>
                </div>
              </li>
            </ul>
          </div>
        }
      />
    </>
  );
}
