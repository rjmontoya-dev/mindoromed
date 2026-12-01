import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumb, Callout, CtaSlab, InfoRow, ListRow, PageHero, Section } from "@/components/site/Blocks";
import { Icon } from "@/components/site/Icon";
import { FromFacebook, catLabel, isFacebookPost, postDate, postTitle } from "@/components/site/pages/news-careers/news";
import { ShareLink } from "@/components/site/pages/news-careers/ShareLink";
import { readDb } from "@/lib/db";
import { getLang } from "@/lib/lang";
import { isStockPhoto, newsPhoto } from "@/lib/newsPhoto";
import { NEW_TAB, LINK_HOVER } from "@/components/site/Links";

export async function generateMetadata(props: PageProps<"/news/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const fil = (await getLang()) === "fil";
  const post = readDb().news.find((n) => n.slug === slug && n.status === "published");
  if (!post) return { title: fil ? "Balita" : "News" };
  return {
    title: fil && post.titleFil ? post.titleFil : post.title,
    description: fil && post.bodyFil?.length ? post.bodyFil[0] : post.excerpt,
  };
}


export default async function NewsPostPage(props: PageProps<"/news/[slug]">) {
  const { slug } = await props.params;
  const fil = (await getLang()) === "fil";
  const db = readDb();
  const { settings } = db;
  const post = db.news.find((n) => n.slug === slug && n.status === "published");
  if (!post) notFound();

  const t = postTitle(post, fil);
  const filBody = fil && post.bodyFil?.length ? post.bodyFil : null;
  const body = filBody ?? post.body;
  const bodyLang = fil && !filBody ? "en" : undefined;
  // The English excerpt leads the page in English (and on Filipino pages without a translation);
  // with a Filipino body, the body's first paragraph plays that role instead.
  const leadText = filBody ? null : post.excerpt;
  const photo = newsPhoto(post);
  const stock = isStockPhoto(photo);
  const er = settings.phones.find((p) => p.emergency) ?? settings.phones[0];

  // Related: real posts first, then the same topic, then newest.
  const more = db.news
    .filter((n) => n.id !== post.id && n.status === "published")
    .sort(
      (a, b) =>
        Number(Boolean(a.sample)) - Number(Boolean(b.sample)) ||
        Number(b.category === post.category) - Number(a.category === post.category) ||
        b.date.localeCompare(a.date),
    )
    .slice(0, 3);

  return (
    <>
      <article aria-labelledby="page-hero-title">
        <PageHero
          variant="article"
          kicker={catLabel(post.category, fil)}
          title={<span lang={t.lang}>{t.text}</span>}
          lead={leadText ? <p lang={bodyLang}>{leadText}</p> : undefined}
          breadcrumb={<Breadcrumb fil={fil} items={[{ label: fil ? "Balita" : "News", href: "/news" }, { label: t.text }]} />}
          photo={photo}
          photoShape="squircle"
          caption={
            stock ? (
              <span className="inline-flex items-center gap-2">
                <Icon name="info" size={16} className="shrink-0 text-blue" />
                {fil ? "Stock photo, hindi kawani ng MMCC" : "Stock photo, not MMCC staff"}
              </span>
            ) : undefined
          }
          fil={fil}
        >
          <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
            {isFacebookPost(post) ? (
              // Date and author were not copied from Facebook: link to the page instead of inventing them.
              <InfoRow icon="facebook" label={fil ? "Pinagmulan" : "Source"}>
                <a
                  href={settings.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex min-h-11 items-center gap-1.5 font-bold text-blue ${LINK_HOVER}`}
                >
                  {fil ? "Naka-post sa aming Facebook page" : "Posted on our Facebook page"}
                  <Icon name="external" size={14} className="shrink-0" />
                  <span className="sr-only"> {fil ? NEW_TAB.fil : NEW_TAB.en}</span>
                </a>
              </InfoRow>
            ) : (
              <>
                <InfoRow icon="users" label={fil ? "May-akda" : "Written by"}>
                  {post.author}
                </InfoRow>
                <InfoRow icon="calendar" label={fil ? "Inilathala" : "Published"}>
                  <time dateTime={post.date}>{postDate(post.date, fil)}</time>
                </InfoRow>
              </>
            )}
            {post.sample ? null : <FromFacebook fil={fil} />}
          </div>
        </PageHero>

        <div className="container-prose section-pad-sm">
          <div lang={bodyLang} className="grid gap-6 text-[1.125rem] leading-[1.75] text-ink">
            {body.map((p, i) =>
              i === 0 ? (
                <p
                  key={i}
                  className="text-[clamp(1.1875rem,0.713rem_+_0.96vw,1.3125rem)] leading-[1.65] first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:font-serif first-letter:text-[4.25rem] first-letter:italic first-letter:leading-[0.8] first-letter:text-blue"
                >
                  {p}
                </p>
              ) : (
                <p key={i}>{p}</p>
              ),
            )}
          </div>

          {post.category === "Health tip" ? (
            <Callout
              tone="er"
              className="mt-10"
              title={fil ? "Pangkalahatang impormasyon lamang ito" : "This is general information only"}
              action={
                <a href={`tel:${er.tel}`} className="btn btn-er">
                  <Icon name="phone" size={18} />
                  <span>
                    {fil ? "Tawagan ang ER" : "Call ER"} <span className="tabular-nums">{er.display}</span>
                  </span>
                </a>
              }
            >
              {fil
                ? "Kung may nararamdaman, magpatingin sa doktor o pumunta sa aming ER na bukas 24 oras."
                : "If you feel unwell, see a doctor or come to our ER, open 24 hours."}
            </Callout>
          ) : null}

          {post.sample ? (
            <Callout tone="sample" className="mt-10">
              {fil
                ? "Halimbawang post para sa preview na ito, papalitan ng balita ng MMCC. Totoo lang ang mga post na may tatak na “Mula sa Facebook”."
                : "Sample post for this preview, to be replaced with MMCC's updates. Only posts tagged “From Facebook” are real."}
            </Callout>
          ) : null}

          <div className="glass mt-10 flex flex-col gap-5 rounded-panel p-5 sm:p-6 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0">
              <p className="text-[0.8125rem] font-bold uppercase tracking-[0.08em] text-muted">{fil ? "Ibahagi ang post na ito" : "Share this post"}</p>
              {post.sample ? null : (
                <a
                  href={settings.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`mt-1 inline-flex min-h-11 items-center gap-1.5 font-semibold text-blue ${LINK_HOVER}`}
                >
                  <Icon name="facebook" size={18} className="shrink-0" />
                  {fil ? "Makikita rin sa aming Facebook page" : "Also on our Facebook page"}
                  <Icon name="external" size={14} className="shrink-0" />
                  <span className="sr-only"> {fil ? NEW_TAB.fil : NEW_TAB.en}</span>
                </a>
              )}
            </div>
            <ShareLink title={`${post.title} · Mindoro Medical Center-Calapan`} fil={fil} />
          </div>

          <p className="mt-8">
            <Link href="/news" className="group inline-flex min-h-11 items-center gap-2 font-bold text-blue">
              <Icon name="arrow-left" size={18} className="shrink-0" />
              {fil ? "Bumalik sa lahat ng balita" : "Back to all news"}
            </Link>
          </p>
        </div>
      </article>

      {more.length ? (
        <Section
          id="more-news"
          tone="surface"
          pad="sm"
          kicker={fil ? "Magbasa pa" : "Keep reading"}
          title={fil ? "Iba pang balita" : "More news"}
          accent={1}
          headLayout="split"
          actions={
            <Link href="/news" className="btn btn-ghost group">
              {fil ? "Tingnan lahat" : "View all"} <Icon name="arrow" size={18} className="arrow-nudge" />
            </Link>
          }
          className="border-t border-line"
        >
          {!post.sample && more.some((n) => n.sample) ? (
            <Callout tone="sample" className="mb-5">
              {fil ? "May kasamang halimbawang post para sa preview na ito, papalitan ng balita ng MMCC." : "Includes sample posts for this preview, to be replaced with MMCC's updates."}
            </Callout>
          ) : null}
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {more.map((n, i) => {
              const ph = newsPhoto(n);
              const nt = postTitle(n, fil);
              return (
                <li key={n.id} className="flex min-w-0">
                  <ListRow
                    className="w-full"
                    href={`/news/${n.slug}`}
                    title={<span lang={nt.lang}>{nt.text}</span>}
                    media={
                      <span aria-hidden="true" className="media-zoom relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-mist">
                        <Image src={ph.src} alt="" fill sizes="80px" className="object-cover" />
                      </span>
                    }
                    meta={
                      <>
                        {catLabel(n.category, fil)} · {isFacebookPost(n) ? "Facebook" : <time dateTime={n.date}>{postDate(n.date, fil, false)}</time>}
                      </>
                    }
                    revealIndex={i}
                  />
                </li>
              );
            })}
          </ul>
        </Section>
      ) : null}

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
            <a href={settings.facebook} target="_blank" rel="noopener noreferrer" className="btn btn-light group">
              <Icon name="facebook" size={18} />
              {fil ? "Buksan ang Facebook" : "Open Facebook"}
              <Icon name="arrow-up-right" size={18} className="arrow-nudge" />
              <span className="sr-only"> {fil ? NEW_TAB.fil : NEW_TAB.en}</span>
            </a>
            <Link href="/news" className="btn btn-glass">
              {fil ? "Lahat ng balita" : "All news"}
            </Link>
          </>
        }
      />
    </>
  );
}
