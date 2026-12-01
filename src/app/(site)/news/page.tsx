import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumb, Callout, CtaSlab, EmptyState, HeroPanel, PageHero, Section, type HeroFact } from "@/components/site/Blocks";
import { Icon, IconTile } from "@/components/site/Icon";
import { NEW_TAB } from "@/components/site/Links";
import { CAT_ICON, NEWS_CATS, NewsCard, NewsFeature, catLabel, isFacebookPost, magazineLayout } from "@/components/site/pages/news-careers/news";
import { readDb } from "@/lib/db";
import { getLang, langMetadata } from "@/lib/lang";
import type { NewsCategory } from "@/lib/types";

export function generateMetadata(): Promise<Metadata> {
  return langMetadata({ title: "News and advisories" }, { title: "Balita at abiso" });
}

export default async function NewsPage(props: PageProps<"/news">) {
  const fil = (await getLang()) === "fil";
  const sp = await props.searchParams;
  const cat = NEWS_CATS.find((c) => c === sp.c);
  const db = readDb();
  const { settings } = db;

  // Real (sourced) posts first, newest first; sample posts follow under one note.
  const all = db.news
    .filter((n) => n.status === "published")
    .sort((a, b) => Number(Boolean(a.sample)) - Number(Boolean(b.sample)) || b.date.localeCompare(a.date));
  const list = cat ? all.filter((n) => n.category === cat) : all;
  const [lead, ...rest] = list;
  // "Latest" only when the lead's date is known (Facebook posts carry no copied date).
  const leadIsNewest = Boolean(lead) && !isFacebookPost(lead) && list.every((n) => n.date <= lead.date);
  const layout = magazineLayout(rest.length);
  const counts = new Map<NewsCategory, number>(NEWS_CATS.map((c) => [c, all.filter((n) => n.category === c).length]));

  // One discreet sample note for the page, placed above the first sample post shown.
  const sampleNote = lead?.sample
    ? fil
      ? "Halimbawang post para sa preview na ito ang mga balita rito, papalitan ng balita ng MMCC."
      : "These are sample posts for this preview, to be replaced with MMCC's updates."
    : rest.some((n) => n.sample)
      ? fil
        ? "Halimbawang post para sa preview na ito ang mga nasa ibaba, papalitan ng balita ng MMCC. Totoo ang may tatak na “Mula sa Facebook”."
        : "The posts below are samples for this preview, to be replaced with MMCC's updates. Posts tagged “From Facebook” are real."
      : null;

  const fbHandle = settings.facebook.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
  // One fact only, so on phones the topic filter stays close to the top. No "latest update" date:
  // the real post's date was not copied from Facebook, so the site does not state one.
  const facts: HeroFact[] = [{ icon: "facebook", label: fil ? "Opisyal na page" : "Official page", value: <span className="whitespace-nowrap">{fbHandle}</span> }];

  const filters: { key: NewsCategory | null; label: string; href: string; icon: string; count: number }[] = [
    { key: null, label: fil ? "Lahat" : "All", href: "/news", icon: "grid", count: all.length },
    ...NEWS_CATS.map((c) => ({ key: c, label: catLabel(c, fil), href: `/news?c=${encodeURIComponent(c)}`, icon: CAT_ICON[c], count: counts.get(c) ?? 0 })),
  ];
  const countLabel = fil ? `${list.length} post` : `${list.length} ${list.length === 1 ? "post" : "posts"}`;

  return (
    <>
      <PageHero
        variant="directory"
        kicker={fil ? "Balita at abiso" : "News and advisories"}
        titleText={fil ? "Mga balita mula sa MMCC" : "News from MMCC"}
        accent={1}
        lead={
          fil
            ? "Mga anunsiyo, payong pangkalusugan at balita sa training. Nasa aming Facebook page ang mga totoong update."
            : "Announcements, health tips and training updates from MMCC. Real updates are posted on our Facebook page."
        }
        breadcrumb={<Breadcrumb fil={fil} items={[{ label: fil ? "Balita" : "News" }]} />}
        facts={facts}
        watermark="MMCC"
        fil={fil}
      />

      <HeroPanel>
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <IconTile name="filter" size="md" />
            <div className="min-w-0 leading-tight">
              <p className="text-[0.8125rem] font-bold uppercase tracking-[0.08em] text-muted">{fil ? "Salain ayon sa paksa" : "Browse by topic"}</p>
              <p role="status" className="mt-0.5 text-[1.0625rem] font-extrabold text-ink">
                {countLabel}
                <span className="font-semibold text-muted"> · {cat ? catLabel(cat, fil) : fil ? "Lahat ng paksa" : "All topics"}</span>
              </p>
            </div>
          </div>
          <nav aria-label={fil ? "Salain ayon sa paksa" : "Filter by topic"} className="min-w-0">
            {/* Own horizontal scroller at every width: the track never wraps, and it only scrolls when the labels don't fit. */}
            <div className="-mx-1 overflow-x-auto overscroll-x-contain px-1 py-1 [scrollbar-width:thin]">
              <div className="segmented segmented--row">
                {filters.map((f) => {
                  const on = (cat ?? null) === f.key;
                  return (
                    <Link key={f.label} href={f.href} scroll={false} aria-current={on ? "page" : undefined}>
                      <Icon name={on ? "check" : f.icon} size={17} className={`shrink-0 ${on ? "text-blue" : ""}`} />
                      <span>{f.label}</span>
                      <span className="rounded-full bg-surface px-2 py-0.5 text-[0.8125rem] font-bold tabular-nums text-blue ring-1 ring-inset ring-line">{f.count}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </nav>
        </div>
      </HeroPanel>

      {lead ? (
        <>
          <Section
            id="top-story"
            pad="sm"
            index="01"
            kicker={fil ? "Tampok" : "Featured"}
            title={lead.sample ? (fil ? "Pangunahing balita" : "Top story") : fil ? "Bago mula sa aming Facebook page" : "Fresh from our Facebook page"}
            accent={lead.sample ? 1 : 2}
            headLayout="split"
            lead={
              lead.sample
                ? undefined
                : fil
                  ? "Mula sa opisyal na Facebook page ng ospital, hindi halimbawa."
                  : "From the hospital's official Facebook page, not a sample."
            }
          >
            {lead.sample && sampleNote ? <Callout tone="sample" className="mb-5">{sampleNote}</Callout> : null}
            <NewsFeature post={lead} fil={fil} latest={leadIsNewest} />
          </Section>

          {rest.length ? (
            <Section
              id="more-posts"
              tone="surface"
              index="02"
              kicker={fil ? "Iba pang post" : "More posts"}
              title={fil ? "Mga abiso, payo at kuwento" : "Advisories, tips and stories"}
              accent={1}
              headLayout="split"
              lead={fil ? "Pindutin ang isang post para mabasa ang kabuuan." : "Open any post to read it in full."}
              className="border-t border-line"
            >
              {!lead.sample && sampleNote ? <Callout tone="sample" className="mb-6">{sampleNote}</Callout> : null}
              <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-12 lg:gap-5">
                {rest.map((n, i) => (
                  <NewsCard key={n.id} post={n} fil={fil} variant={layout[i].variant} wideMd={layout[i].wideMd} className={layout[i].className} revealIndex={i} />
                ))}
              </ul>
            </Section>
          ) : null}
        </>
      ) : (
        <Section id="no-posts" pad="sm" label={fil ? "Walang post" : "No posts"}>
          <EmptyState
            icon="bell"
            title={fil ? "Wala pang post sa paksang ito" : "No posts in this topic yet"}
            body={fil ? "Tingnan ang lahat ng balita, o sundan kami sa Facebook para sa pinakabagong abiso." : "See all news, or follow us on Facebook for the latest advisories."}
            actions={
              <>
                <Link href="/news" scroll={false} className="btn btn-primary group">
                  {fil ? "Lahat ng balita" : "All news"} <Icon name="arrow" size={18} className="arrow-nudge" />
                </Link>
                <a href={settings.facebook} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
                  <Icon name="facebook" size={18} /> Facebook
                  <span className="sr-only"> {fil ? NEW_TAB.fil : NEW_TAB.en}</span>
                </a>
              </>
            }
          />
        </Section>
      )}

      <CtaSlab
        id="follow"
        kicker={fil ? "Manatiling updated" : "Stay updated"}
        title={fil ? "Sundan kami sa Facebook" : "Follow us on Facebook"}
        accent={1}
        accentStyle="serif-mark"
        lead={fil ? "Mga live na Misa, abiso at balita mula sa ospital." : "Live Masses, advisories and updates from the hospital."}
        watermark="MMCC"
        actions={
          <>
            <a href={settings.facebook} target="_blank" rel="noopener noreferrer" className="btn btn-light group max-w-full">
              <Icon name="facebook" size={18} />
              <span className="min-w-0 truncate">{fbHandle}</span>
              <Icon name="arrow-up-right" size={18} className="arrow-nudge" />
              <span className="sr-only"> {fil ? NEW_TAB.fil : NEW_TAB.en}</span>
            </a>
            <Link href="/contact" className="btn btn-glass">
              {fil ? "Makipag-ugnayan" : "Contact us"}
            </Link>
          </>
        }
      />
    </>
  );
}
