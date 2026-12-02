import type { Metadata } from "next";
import { parseHeadline, sectionText } from "@/lib/pageText";
import { getPageImages, getPageText } from "@/lib/pageTextServer";
import { Breadcrumb, EmptyState, PageHero, Section } from "@/components/site/Blocks";
import { JobList, type JobCardData } from "@/components/site/Forms";
import { Icon } from "@/components/site/Icon";
import { hostOf } from "@/components/site/pages/news-careers/careers";
import { readDb } from "@/lib/db";
import { jobSlug } from "@/lib/doctors";
import { formatDate } from "@/lib/format";
import { getLang } from "@/lib/lang";
import type { Job } from "@/lib/types";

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

export default async function CareersPage() {
  const fil = (await getLang()) === "fil";
  // Banner words: CMS edit (Website content > Page text) or the default.
  const pt = getPageText("careers", fil ? "fil" : "en");
  const img = getPageImages("careers", fil ? "fil" : "en");
  const head = parseHeadline(pt.title);
  const db = readDb();
  const { settings } = db;
  const jobs = db.jobs.filter((j) => j.open).sort((a, b) => b.postedAt.localeCompare(a.postedAt));
  const cards = jobs.map((j) => jobCardData(j, fil));
  // Banner button: an email with the subject already filled in, for roles not listed.
  const generalMail = `mailto:${settings.email}?subject=${encodeURIComponent("General application")}`;

  return (
    <>
      <PageHero
        variant="photo"
        kicker={pt.kicker}
        titleText={head.text}
        accent={head.accent}
        accentStyle="serif-mark"
        lead={pt.lead}
        breadcrumb={<Breadcrumb fil={fil} items={[{ label: fil ? "Trabaho" : "Careers" }]} />}
        photo={img.hero}
        photoShape="notch"
        photoBadge={{ icon: "pin", title: "Calapan City", text: "Nautical Highway, Masipit" }}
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
        watermark="MMCC"
        fil={fil}
      />

      <Section
        id="openings"
        {...sectionText(pt, "openings")}
        tone="cloud"
        headLayout="split"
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
    </>
  );
}
