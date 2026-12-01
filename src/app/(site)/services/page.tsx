import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumb, Callout, CtaSlab, PageHero, Section, type HeroFact, type JumpLink } from "@/components/site/Blocks";
import { payerCount } from "@/lib/hmoNames";
import { HmoPartners, acceptedPayers } from "@/components/site/HmoPartners";
import { Icon } from "@/components/site/Icon";
import { Magnetic } from "@/components/site/motion/Magnetic";
import { SlabPhone } from "@/components/site/pages/services/bits";
import { ConditionsPromo } from "@/components/site/pages/services/ConditionsPromo";
import { tr } from "@/components/site/pages/services/fil";
import { PackageCard } from "@/components/site/pages/services/PackageCard";
import { ServiceBento } from "@/components/site/pages/services/ServiceBento";
import { conditions } from "@/lib/conditions";
import { readDb } from "@/lib/db";
import { getLang, langMetadata } from "@/lib/lang";
import { PHOTOS } from "@/lib/media";
import { clinicPhone, mainPhone } from "@/lib/phones";

export function generateMetadata(): Promise<Metadata> {
  return langMetadata({ title: "Services" }, { title: "Mga serbisyo" });
}

export default async function ServicesPage() {
  const fil = (await getLang()) === "fil";
  const db = readDb();
  const clinic = clinicPhone(db.settings.phones);
  const er = mainPhone(db.settings.phones);
  const accepted = acceptedPayers(db.hmo);
  const payers = payerCount(db.hmo);
  const hasPhilHealth = accepted.some((h) => h.kind === "government");
  const servicesSample = db.services.some((s) => s.sample);
  const packagesSample = db.packages.some((p) => p.sample);

  const facts: HeroFact[] = [
    { icon: "siren", tone: "er", label: fil ? "Emergency room" : "Emergency room", value: fil ? "Bukas 24 oras" : "Open 24 hours" },
    ...(payers > 0 || hasPhilHealth
      ? [{
          icon: "card",
          label: fil ? "HMO at insurer" : "HMOs and insurers",
          value: [payers > 0 ? String(payers) : "", hasPhilHealth ? "PhilHealth" : ""].filter(Boolean).join(" + "),
          href: "#hmo-partners",
        } satisfies HeroFact]
      : []),
    { icon: "book", label: fil ? "Gabay sa kalusugan" : "Health guides", value: fil ? `${conditions.length} kondisyon` : `${conditions.length} conditions`, href: "/conditions" },
  ];

  const jump: JumpLink[] = db.services.map((s) => ({ href: `#${s.slug}` as const, label: tr(s.name, fil) }));

  return (
    <>
      <PageHero
        variant="photo"
        breadcrumb={<Breadcrumb fil={fil} items={[{ label: fil ? "Mga serbisyo" : "Services" }]} />}
        kicker={fil ? "Mga serbisyo" : "Services"}
        titleText={fil ? "Lahat ng kailangan, sa iisang ospital" : "Everything you need, under one roof"}
        accent={fil ? 2 : 3}
        lead={
          fil
            ? "Mula sa emergency room hanggang sa paggaling sa inyong kuwarto, kasama namin kayo. Piliin ang serbisyo sa ibaba para makita ang oras at kung ano ang kasama."
            : "From the emergency room to recovery in your room, we're with you every step. Pick a service below to see its hours and what it includes."
        }
        photo={PHOTOS.laboratory}
        photoShape="arch"
        photoBadge={{ icon: "microscope", title: fil ? "Laboratoryo at botika" : "Laboratory and pharmacy", text: fil ? "Bukas 24 oras" : "Open 24 hours" }}
        facts={facts}
        actions={
          <>
            <Magnetic>
              <Link href="/appointment" className="btn btn-primary group">
                {fil ? "Magpa-appointment" : "Request an appointment"} <Icon name="arrow" size={18} className="arrow-nudge" />
              </Link>
            </Magnetic>
            <a href="#packages" className="btn btn-ghost">
              <Icon name="clipboard" size={18} /> {fil ? "Mga check-up package" : "Check-up packages"}
            </a>
          </>
        }
        jump={jump}
        jumpLabel={fil ? "Mga serbisyo sa pahinang ito" : "Services on this page"}
        watermark="24/7"
        fil={fil}
      />

      <Section
        id="offer"
        tone="surface"
        index="01"
        kicker={fil ? "Ang aming iniaalok" : "What we offer"}
        title={fil ? "Alaga sa bawat hakbang ng inyong pagbisita" : "Care for every step of your visit"}
        accent={2}
        headLayout="split"
        lead={
          fil
            ? "Laging bukas ang emergency room. Para sa ibang serbisyo, tingnan ang oras sa bawat card bago pumunta."
            : "The emergency room never closes. For everything else, check the hours on each card before you come."
        }
      >
        <ServiceBento services={db.services} fil={fil} er={er} />
        {servicesSample ? (
          <Callout tone="sample" className="mt-6">
            {fil
              ? "Halimbawa lamang ang mga detalye at oras ng serbisyo sa preview na ito; kumpirmahin sa MMCC."
              : "Service details and hours are samples for this preview; please confirm with MMCC."}
          </Callout>
        ) : null}
      </Section>

      <Section
        id="conditions"
        tone="cloud"
        index="02"
        kicker={fil ? "Mga kondisyon" : "Health conditions"}
        title={fil ? "Alamin muna, bago magpatingin" : "Understand it before your visit"}
        accent={2}
        className="border-y border-line"
      >
        <ConditionsPromo fil={fil} total={conditions.length} />
      </Section>

      <Section
        id="hmo-partners"
        tone="soft"
        index="03"
        kicker={fil ? "HMO at PhilHealth" : "HMO and PhilHealth"}
        title={fil ? "Gamitin dito ang inyong HMO o PhilHealth" : "Use your HMO or PhilHealth here"}
        accent={fil ? 2 : 3}
        headLayout="split"
        lead={
          accepted.length > 0
            ? fil
              ? "Nakalista ang MMCC bilang accredited hospital ng mga provider na ito. Dalhin ang inyong card at isang valid ID."
              : "These providers list MMCC as an accredited hospital. Bring your card and a valid ID."
            : undefined
        }
      >
        <HmoPartners hmo={db.hmo} fil={fil} phone={er} />
      </Section>

      {db.packages.length ? (
        <Section
          id="packages"
          tone="surface"
          index="04"
          kicker={fil ? "Mga check-up package" : "Check-up packages"}
          title={fil ? "Isang bisita, kumpletong check-up" : "One visit, a complete check-up"}
          accent={2}
          headLayout="split"
          lead={
            fil
              ? `Tumawag sa klinika (${clinic.display}) para sa kasalukuyang presyo at iskedyul ng bawat package.`
              : `Call the clinic (${clinic.display}) for current rates and schedules of each package.`
          }
          className="border-t border-line"
        >
          <ul className="grid gap-4 md:grid-cols-2 lg:gap-5 xl:grid-cols-4">
            {db.packages.map((p, i) => (
              <PackageCard key={p.id} pkg={p} fil={fil} phone={clinic} index={i} />
            ))}
          </ul>
          {packagesSample ? (
            <Callout tone="sample" className="mt-6">
              {fil ? "Halimbawa lamang ang mga package at nilalaman nito sa preview na ito." : "Packages and what they include are samples for this preview."}
            </Callout>
          ) : null}
        </Section>
      ) : null}

      <CtaSlab
        id="services-cta"
        kicker={fil ? "Susunod na hakbang" : "Next step"}
        title={fil ? "Handa na bang magpatingin sa doktor?" : "Ready to see a doctor?"}
        accent={2}
        lead={
          fil
            ? "Magpadala ng request at tatawagan kayo ng aming staff para kumpirmahin ang araw at oras."
            : "Send a request and our staff will call you to confirm the day and time."
        }
        actions={
          <>
            <Link href="/appointment" className="btn btn-light group">
              {fil ? "Magpa-appointment" : "Request an appointment"} <Icon name="arrow" size={18} className="arrow-nudge" />
            </Link>
            <Link href="/departments" className="btn btn-glass">
              {fil ? "Tingnan ang mga departamento" : "See departments"}
            </Link>
          </>
        }
        aside={<SlabPhone phone={clinic} fil={fil} label={fil ? "Mas gustong tumawag? Klinika" : "Prefer to call? Clinic line"} hint={fil ? "Para sa appointment at presyo" : "For appointments and rates"} />}
        watermark="MMCC"
        className="bg-cloud"
      />
    </>
  );
}
