import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";
import { Breadcrumb, Callout, CtaSlab, ListRow, MediaFrame, NEW_TAB, PageHero, Section, StatTile, Steps, type JumpLink } from "@/components/site/Blocks";
import { ChatButton } from "@/components/site/ChatButton";
import { HmoPartners } from "@/components/site/HmoPartners";
import { Icon, IconTile } from "@/components/site/Icon";
import { CopyNumber } from "@/components/site/motion/CopyNumber";
import { Magnetic } from "@/components/site/motion/Magnetic";
import { DirectionsLink, ErLineCard, MapCard, PhoneRow } from "@/components/site/pages/guide-contact/ContactBits";
import { langOf, tr } from "@/components/site/pages/guide-contact/guideFil";
import { readDb } from "@/lib/db";
import { localLandmark } from "@/lib/landmark";
import { getLang } from "@/lib/lang";
import { BUILDING } from "@/lib/media";
import { clinicPhone, mainPhone } from "@/lib/phones";
import { LINK_HOVER } from "@/components/site/Links";

export async function generateMetadata(): Promise<Metadata> {
  const fil = (await getLang()) === "fil";
  return { title: fil ? "Lokasyon at contact" : "Find us and contact" };
}

export default async function ContactPage() {
  const fil = (await getLang()) === "fil";
  const { settings: s, hmo } = readDb();
  const lm = localLandmark(s.landmark, fil);
  const er = mainPhone(s.phones);
  const clinicLine = clinicPhone(s.phones);
  const clinic = clinicLine.tel !== er.tel ? clinicLine : null;
  const others = s.phones.filter((p) => p.tel !== er.tel && p.tel !== clinic?.tel);
  const visiting = tr(s.visitingHours, fil);
  const newTab = fil ? NEW_TAB.fil : NEW_TAB.en;

  const jump: JumpLink[] = [
    { href: "#contact-ways", label: fil ? "Tumawag" : "Call", icon: "phone" },
    { href: "#directions", label: fil ? "Direksyon" : "Directions", icon: "route" },
    { href: "#hours", label: fil ? "Oras" : "Hours", icon: "clock" },
    { href: "#hmo-partners", label: "HMO", icon: "card" },
  ];

  return (
    <>
      <PageHero
        variant="slab"
        fil={fil}
        breadcrumb={<Breadcrumb fil={fil} items={[{ label: fil ? "Lokasyon at contact" : "Find us" }]} />}
        kicker={fil ? "Lokasyon at contact" : "Find us and contact"}
        titleText={fil ? "Sa Nautical Highway, bukas 24 oras" : "On the Nautical Highway, open 24 hours"}
        accent={3}
        lead={s.address}
        jump={jump}
        media={
          <MediaFrame
            photo={BUILDING.frontRamp}
            shape="notch"
            aspect="aspect-[4/5]"
            sizes="(min-width: 1248px) 28rem, 38vw"
            eager
            badge={{ icon: "pin", title: <span lang={lm.en ? "en" : undefined}>{lm.text}</span>, text: "Masipit, Calapan City" }}
            className="hidden lg:block"
          />
        }
        er={
          // ER first: the number is visible without any interaction or animation (the `er` slot has no intro fade).
          <div className="glass-dark rounded-2xl p-5 sm:p-6">
            <p className="text-[0.8125rem] font-bold uppercase tracking-[0.08em] text-[#bfe3ee]">{fil ? er.labelFil || er.label : er.label}</p>
            <p className="mt-1.5 text-[clamp(2rem,1.4rem_+_3vw,3.25rem)] font-extrabold leading-none tracking-[-0.03em] text-white tabular-nums">{er.display}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a href={`tel:${er.tel}`} className="btn btn-er">
                <Icon name="phone" size={18} /> {fil ? "Tumawag sa ER" : "Call the ER"}
                <span className="sr-only"> {er.display}</span>
              </a>
              <CopyNumber value={er.display} fil={fil} tone="dark" />
            </div>
          </div>
        }
      >
        <div className="flex flex-wrap items-center gap-3">
          <Magnetic>
            <DirectionsLink query={s.mapQuery} fil={fil} className="btn btn-light" />
          </Magnetic>
          <a href="#directions" className="btn btn-glass">
            <Icon name="map" size={18} /> {fil ? "Tingnan ang mapa" : "See the map"}
          </a>
        </div>
      </PageHero>

      <Section
        id="contact-ways"
        tone="surface"
        index="01"
        kicker={fil ? "Makipag-ugnayan" : "Get in touch"}
        title={fil ? "Tumawag o mag-message" : "Call or message us"}
        accent={fil ? 1 : 2}
        lead={fil ? "Pindutin ang numero para tumawag. Para sa emergency, gamitin ang linya ng ER: bukas ito nang 24 oras." : "Tap a number to call. For emergencies, use the ER line: it is open 24 hours."}
        headLayout="split"
      >
        <div className="grid gap-4 lg:grid-cols-12 lg:gap-5">
          {/* ER card: no reveal (Call ER is never opacity-animated). It shares row 1 with the clinic
              card, so it is never stretched into a tall card with an empty middle. */}
          <div className={`min-w-0 ${clinic ? "lg:col-span-6" : "lg:col-span-12"}`}>
            <ErLineCard phone={er} fil={fil} />
          </div>
          {clinic ? (
            <div className="reveal pop min-w-0 rounded-feature border border-line bg-mist p-6 md:p-7 lg:col-span-6" style={{ "--reveal-delay": "60ms" } as CSSProperties}>
              <div className="flex items-start gap-4">
                <IconTile name="calendar" size="lg" tone="solid" />
                <div className="min-w-0">
                  <h3 className="text-lg font-extrabold leading-snug text-ink">{fil ? clinic.labelFil || clinic.label : clinic.label}</h3>
                  <p className="mt-0.5 text-[clamp(1.5rem,1.2rem_+_1.4vw,2.125rem)] font-extrabold leading-tight tracking-[-0.02em] text-ink tabular-nums">{clinic.display}</p>
                </div>
              </div>
              <p className="mt-3 text-base leading-relaxed text-muted">
                {fil ? "Para sa iskedyul ng klinika at appointment sa doktor." : "For clinic schedules and doctor's appointments."}
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <a href={`tel:${clinic.tel}`} className="btn btn-primary">
                  <Icon name="phone" size={18} /> {fil ? "Tumawag" : "Call"}
                  <span className="sr-only"> {clinic.display}</span>
                </a>
                <CopyNumber value={clinic.display} fil={fil} />
              </div>
              <Link href="/appointment" className={`group mt-4 inline-flex min-h-11 items-center gap-1.5 font-bold text-blue ${LINK_HOVER}`}>
                {fil ? "O magpadala ng appointment request online" : "Or send an appointment request online"}
                <Icon name="arrow" size={16} className="arrow-nudge" />
              </Link>
            </div>
          ) : null}
          {others.length ? (
            <div className="reveal pop min-w-0 rounded-feature border border-line bg-surface p-3 shadow-soft sm:p-4 lg:col-span-12" style={{ "--reveal-delay": "120ms" } as CSSProperties}>
              <h3 className="px-3 pt-2 text-[0.8125rem] font-bold uppercase tracking-[0.08em] text-muted">{fil ? "Iba pang linya" : "Other lines"}</h3>
              <ul className={`mt-1 divide-y divide-line lg:grid lg:gap-x-2 lg:divide-y-0 ${others.length >= 3 ? "lg:grid-cols-3" : others.length === 2 ? "lg:grid-cols-2" : ""}`}>
                {others.map((p) => (
                  <li key={p.tel} className="py-1">
                    <PhoneRow phone={p} fil={fil} />
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
        <ul className="mt-4 grid gap-4 md:grid-cols-2 lg:mt-5 lg:gap-5">
          <li className="min-w-0">
            <ListRow
              title={<span className="break-all">{s.email}</span>}
              meta="Email"
              href={`mailto:${s.email}`}
              icon="mail"
              revealIndex={0}
            />
          </li>
          <li className="min-w-0">
            <ListRow title="facebook.com/mindoromed" meta={fil ? "Facebook · mga balita at mensahe" : "Facebook · news and messages"} href={s.facebook} external fil={fil} icon="facebook" revealIndex={1} />
          </li>
        </ul>
      </Section>

      <Section
        id="directions"
        tone="cloud"
        index="02"
        kicker={fil ? "Paano kami puntahan" : "Find us"}
        title={fil ? "Paano pumunta rito" : "How to get here"}
        accent={1}
        className="border-t border-line"
      >
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="min-w-0 lg:col-span-5">
            <Steps
              items={[
                { icon: "route", title: fil ? "Pumunta sa Masipit, Calapan City" : "Head to Masipit, Calapan City", body: s.address },
                { icon: "building", title: fil ? "Hanapin ang aming gusali" : "Look for our building", body: <span lang={lm.en ? "en" : undefined}>{lm.text}.</span> },
                { icon: "car", title: fil ? "Sakay ng tricycle o jeep" : "By tricycle or jeepney", body: fil ? "Sabihin lang: “Mindoro Med, Masipit.”" : "Just say: “Mindoro Med, Masipit.”" },
              ]}
            />
            <div className="mt-9 flex flex-wrap gap-3">
              <DirectionsLink query={s.mapQuery} fil={fil} />
            </div>
          </div>
          <div className="grid min-w-0 content-start gap-6 lg:col-span-7">
            <MapCard query={s.mapQuery} address={s.address} fil={fil} photo={BUILDING.aerialFront} sizes="(min-width: 1248px) 42rem, (min-width: 1024px) 55vw, 100vw" className="lg:min-h-[30rem]" />
          </div>
        </div>
      </Section>

      <Section
        id="hours"
        tone="surface"
        index="03"
        kicker={fil ? "Oras" : "Hours"}
        title={fil ? "Kailan kami bukas" : "When we are open"}
        accent={fil ? 1 : 2}
        className="border-t border-line"
      >
        <div className="grid gap-4 lg:grid-cols-12 lg:gap-5">
          <StatTile
            value={24}
            icon="clock"
            tone="navy"
            label={fil ? "Oras bawat araw: emergency room, laboratoryo at botika" : "Hours a day: emergency room, laboratory and pharmacy"}
            className="lg:col-span-5"
          />
          <div className="reveal pop flex min-w-0 flex-col rounded-feature border border-line bg-surface p-6 shadow-soft md:p-7 lg:col-span-7" style={{ "--reveal-delay": "80ms" } as CSSProperties}>
            <div className="flex items-center gap-4">
              <IconTile name="users" size="lg" />
              <h3 className="title-card text-ink">{fil ? "Oras ng dalaw" : "Visiting hours"}</h3>
            </div>
            <p lang={langOf(visiting)} className="mt-5 text-lg font-semibold leading-relaxed text-ink">
              {visiting.text}
            </p>
            {/* The page's one sample note: visiting hours are seed text, not yet confirmed. */}
            <Callout tone="sample" className="mt-3">
              {fil ? "Halimbawa pa lamang ang oras ng dalaw at kukumpirmahin ng MMCC." : "Visiting hours are sample content, to be confirmed by MMCC."}
            </Callout>
            <div className="mt-auto pt-6">
              <Link href="/patient-guide#visiting-hours" className={`group inline-flex min-h-11 items-center gap-1.5 font-bold text-blue ${LINK_HOVER}`}>
                {fil ? "ICU, bantay at mga bata: tingnan ang gabay" : "ICU, watchers and children: see the guide"}
                <Icon name="arrow" size={16} className="arrow-nudge" />
              </Link>
            </div>
          </div>
        </div>
      </Section>

      <Section
        id="hmo-partners"
        tone="soft"
        index="04"
        kicker="HMO · PhilHealth"
        title={fil ? "Mga tinatanggap na HMO at PhilHealth" : "Accepted HMOs and PhilHealth"}
        accent={1}
        className="border-t border-line"
      >
        <HmoPartners hmo={hmo} fil={fil} phone={er} />
      </Section>

      <CtaSlab
        id="contact-cta"
        kicker={fil ? "Mga tanong" : "Questions"}
        title={fil ? "May tanong o puna?" : "Have a question or feedback?"}
        accent={1}
        lead={fil ? "Magtanong sa aming assistant, o sabihin sa amin ang inyong karanasan." : "Ask our assistant for quick answers, or tell us how we did."}
        watermark="MMCC"
        actions={
          <>
            <ChatButton className="btn btn-light">
              <Icon name="chat" size={18} /> {fil ? "Magtanong sa MMCC" : "Ask MMCC"}
            </ChatButton>
            <Link href="/feedback" className="btn btn-glass group">
              {fil ? "Magpadala ng feedback" : "Send feedback"}
              <Icon name="arrow" size={18} className="arrow-nudge" />
            </Link>
            <a href={s.facebook} target="_blank" rel="noopener noreferrer" className="btn btn-glass">
              <Icon name="facebook" size={18} /> Facebook
              <span className="sr-only"> {newTab}</span>
            </a>
          </>
        }
      />
    </>
  );
}
