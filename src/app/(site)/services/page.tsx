import type { Metadata } from "next";
import { parseHeadline, sectionText } from "@/lib/pageText";
import { getPageImages, getPageText } from "@/lib/pageTextServer";
import Link from "next/link";
import { Breadcrumb, Callout, PageHero, Section, type JumpLink } from "@/components/site/Blocks";
import { HmoPartners, acceptedPayers } from "@/components/site/HmoPartners";
import { Icon } from "@/components/site/Icon";
import { Magnetic } from "@/components/site/motion/Magnetic";
import { ConditionsPromo } from "@/components/site/pages/services/ConditionsPromo";
import { tr } from "@/components/site/pages/services/fil";
import { PackageCard } from "@/components/site/pages/services/PackageCard";
import { ServiceBento } from "@/components/site/pages/services/ServiceBento";
import { conditions } from "@/lib/conditions";
import { readDb } from "@/lib/db";
import { getLang, langMetadata } from "@/lib/lang";
import { clinicPhone, mainPhone } from "@/lib/phones";

export function generateMetadata(): Promise<Metadata> {
  return langMetadata({ title: "Services" }, { title: "Mga serbisyo" });
}

export default async function ServicesPage() {
  const fil = (await getLang()) === "fil";
  // Banner words: CMS edit (Website content > Page text) or the default.
  const pt = getPageText("services", fil ? "fil" : "en");
  const img = getPageImages("services", fil ? "fil" : "en");
  const head = parseHeadline(pt.title);
  const db = readDb();
  const clinic = clinicPhone(db.settings.phones);
  const er = mainPhone(db.settings.phones);
  const accepted = acceptedPayers(db.hmo);
  const servicesSample = db.services.some((s) => s.sample);
  const packagesSample = db.packages.some((p) => p.sample);

  const jump: JumpLink[] = db.services.map((s) => ({ href: `#${s.slug}` as const, label: tr(s.name, fil) }));

  return (
    <>
      <PageHero
        variant="photo"
        breadcrumb={<Breadcrumb fil={fil} items={[{ label: fil ? "Mga serbisyo" : "Services" }]} />}
        kicker={pt.kicker}
        titleText={head.text}
        accent={head.accent}
        lead={pt.lead}
        photo={img.hero}
        photoShape="arch"
        photoBadge={{ icon: "microscope", title: fil ? "Laboratoryo at botika" : "Laboratory and pharmacy", text: fil ? "Bukas 24 oras" : "Open 24 hours" }}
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
        {...sectionText(pt, "offer")}
        tone="surface"
        index="01"
        headLayout="split"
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
        {...sectionText(pt, "conditions")}
        tone="cloud"
        index="02"
        className="border-y border-line"
      >
        <ConditionsPromo fil={fil} total={conditions.length} />
      </Section>

      <Section
        id="hmo-partners"
        {...sectionText(pt, "hmo-partners")}
        tone="soft"
        index="03"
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
          {...sectionText(pt, "packages")}
          tone="surface"
          index="04"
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
    </>
  );
}
