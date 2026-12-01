import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumb, Callout, CtaSlab, PageHero, Section, type HeroFact, type JumpLink, type SectionTone } from "@/components/site/Blocks";
import { ChatButton } from "@/components/site/ChatButton";
import { payerCount } from "@/lib/hmoNames";
import { Icon } from "@/components/site/Icon";
import { AdmissionChapter, BillingChapter, BringChapter, DefaultChapter, HmoChapter, VisitingChapter } from "@/components/site/pages/guide-contact/GuideChapters";
import { localGuide, type LocalGuide } from "@/components/site/pages/guide-contact/guideFil";
import { readDb } from "@/lib/db";
import { getLang, langMetadata } from "@/lib/lang";
import { PHOTOS } from "@/lib/media";
import { mainPhone } from "@/lib/phones";

export function generateMetadata(): Promise<Metadata> {
  return langMetadata({ title: "Patient guide" }, { title: "Gabay sa pasyente" });
}

/** Light tones alternate; the HMO part is the page's one navy chapter. */
/** Eyebrow labels per part ([EN, FIL]); the number comes from the position. */
const KICKER: Record<string, [string, string]> = {
  admission: ["Arriving", "Pagdating"],
  "what-to-bring": ["Packing", "Paghahanda"],
  billing: ["Payment", "Pagbabayad"],
  hmo: ["Coverage", "Coverage"],
  "visiting-hours": ["Visitors", "Mga bisita"],
  default: ["Guide", "Gabay"],
};

const toneFor =(slug: string, i: number): SectionTone => (slug === "hmo" ? "navy" : i % 2 === 0 ? "surface" : "cloud");

export default async function PatientGuidePage() {
  const fil = (await getLang()) === "fil";
  const db = readDb();
  const er = mainPhone(db.settings.phones);
  const hasSample = db.guide.some((g) => g.sample);
  const parts: LocalGuide[] = db.guide.map((g) => localGuide(g, fil));
  const payers = payerCount(db.hmo);
  const hasHmo = parts.some((g) => g.slug === "hmo");

  const jump: JumpLink[] = parts.map((g) => ({ href: `#${g.slug}` as const, label: g.title.text, icon: g.icon }));
  const facts: HeroFact[] = [
    { icon: "clipboard", label: fil ? "Gabay" : "Guide", value: fil ? `${parts.length} bahagi` : `${parts.length} parts` },
    { icon: "siren", label: "Emergency", value: fil ? "Bukas 24 oras" : "Open 24 hours", tone: "er" },
  ];
  if (payers > 0) {
    facts.push({
      icon: "card",
      label: fil ? "Tinatanggap" : "Accepted",
      value: fil ? `${payers} HMO + PhilHealth` : `${payers} HMOs + PhilHealth`,
      href: hasHmo ? "#hmo-partners" : undefined,
    });
  }

  const lead = (g: LocalGuide) => <span lang={g.intro.en ? "en" : undefined}>{g.intro.text}</span>;

  return (
    <>
      <PageHero
        variant="photo"
        fil={fil}
        breadcrumb={<Breadcrumb fil={fil} items={[{ label: fil ? "Gabay ng pasyente" : "Patient guide" }]} />}
        kicker={fil ? "Gabay ng pasyente" : "Patient guide"}
        titleText={fil ? "Alamin ang aasahan bago pa dumating" : "Know what to expect before you arrive"}
        accent={3}
        lead={fil ? "Admission, mga dadalhin, bayarin, HMO at oras ng dalaw, hakbang-hakbang." : "Admission, what to bring, billing, HMO and visiting hours, step by step."}
        photo={PHOTOS["patient-guide"]}
        photoShape="notch"
        photoBadge={{ icon: "clipboard", title: fil ? "Hakbang-hakbang" : "Step by step", text: fil ? "Para panatag kayo pagdating" : "So you arrive prepared" }}
        facts={facts}
        jump={jump}
        watermark={`01–${String(parts.length).padStart(2, "0")}`}
      >
        {hasSample ? (
          // One discreet note for the whole page instead of a tag on every section.
          <Callout tone="sample">
            {fil
              ? "Halimbawa pa lamang ang mga hakbang sa ibaba at kukumpirmahin ng MMCC. Ang listahan ng HMO ay mula sa mga pampublikong listahan ng bawat provider."
              : "The steps below are sample content, to be confirmed by MMCC. The HMO list comes from each provider's public list."}
          </Callout>
        ) : null}
      </PageHero>

      {parts.map((g, i) => {
        const tone = toneFor(g.slug, i);
        const index = String(i + 1).padStart(2, "0");
        return (
          <Section
            key={g.id}
            id={g.slug}
            tone={tone}
            index={index}
            kicker={(KICKER[g.slug] ?? KICKER.default)[fil ? 1 : 0]}
            title={g.title.text}
            accent={1}
            lead={lead(g)}
            headLayout="split"
            actions={
              g.slug === "billing" && hasHmo ? (
                <a href="#hmo" className="btn btn-ghost group">
                  <Icon name="card" size={18} /> {fil ? "May HMO? Tingnan ang proseso" : "Using an HMO? See the process"}
                  <Icon name="arrow" size={18} className="arrow-nudge" />
                </a>
              ) : g.slug === "visiting-hours" ? (
                <Link href="/contact#hours" className="btn btn-ghost group">
                  <Icon name="clock" size={18} /> {fil ? "Iba pang oras ng ospital" : "Other hospital hours"}
                  <Icon name="arrow" size={18} className="arrow-nudge" />
                </Link>
              ) : undefined
            }
            className={tone === "navy" ? "" : i > 0 && toneFor(parts[i - 1].slug, i - 1) === tone ? "border-t border-line" : ""}
          >
            {g.slug === "admission" ? (
              <AdmissionChapter g={g} fil={fil} er={er} />
            ) : g.slug === "what-to-bring" ? (
              <BringChapter g={g} fil={fil} />
            ) : g.slug === "billing" ? (
              <BillingChapter g={g} />
            ) : g.slug === "hmo" ? (
              <HmoChapter g={g} fil={fil} hmo={db.hmo} phone={er} />
            ) : g.slug === "visiting-hours" ? (
              <VisitingChapter g={g} />
            ) : (
              <DefaultChapter g={g} />
            )}
          </Section>
        );
      })}

      <CtaSlab
        id="guide-help"
        kicker={fil ? "Tulong" : "Help"}
        title={fil ? "May tanong pa?" : "Still have a question?"}
        accent={1}
        lead={fil ? "Itanong sa aming assistant o tumawag sa amin." : "Ask our assistant, or call us any time."}
        watermark="MMCC"
        actions={
          <>
            <ChatButton question={fil ? "Paano ang proseso ng HMO?" : "How does the HMO process work?"} className="btn btn-light">
              <Icon name="chat" size={18} /> {fil ? "Magtanong sa MMCC" : "Ask MMCC"}
            </ChatButton>
            <Link href="/contact" className="btn btn-glass group">
              {fil ? "Contact at lokasyon" : "Contact and directions"}
              <Icon name="arrow" size={18} className="arrow-nudge" />
            </Link>
          </>
        }
      />
    </>
  );
}
