import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/site/Icon";
import { readDb } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { getLang } from "@/lib/lang";
import { isStockPhoto, newsPhoto } from "@/lib/newsPhoto";
import type { NewsCategory } from "@/lib/types";

const CAT_ICON: Record<NewsCategory, string> = { Announcement: "info", "Health tip": "heart-pulse", Training: "badge", Community: "users" };

export async function generateMetadata(props: PageProps<"/news/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const post = readDb().news.find((n) => n.slug === slug && n.status === "published");
  return { title: post?.title ?? "News" };
}

export default async function NewsPostPage(props: PageProps<"/news/[slug]">) {
  const { slug } = await props.params;
  const fil = (await getLang()) === "fil";
  const db = readDb();
  const post = db.news.find((n) => n.slug === slug && n.status === "published");
  if (!post) notFound();

  const title = fil && post.titleFil ? post.titleFil : post.title;
  const body = fil && post.bodyFil?.length ? post.bodyFil : post.body;
  const more = db.news.filter((n) => n.id !== post.id && n.status === "published").sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  const photo = newsPhoto(post);

  return (
    <article aria-labelledby="post-title">
      <header className="relative isolate overflow-hidden border-b border-line bg-gradient-to-b from-mist to-cloud">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <span className="absolute -right-40 -top-48 h-[34rem] w-[34rem] rounded-full bg-glass/50" />
          <span className="absolute -left-24 bottom-[-9rem] h-64 w-64 rounded-full bg-glass/30" />
        </div>
        <div className="container-page relative max-w-3xl pb-28 pt-12 md:pb-36 md:pt-20">
          <Link href="/news" className="-ml-2 inline-flex min-h-11 items-center gap-2 rounded-full px-2 text-[16px] font-semibold text-muted transition hover:text-blue">
            <Icon name="arrow" size={16} className="rotate-180" /> {fil ? "Lahat ng balita" : "All news"}
          </Link>
          <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-sm font-bold text-blue ring-1 ring-line">
              <Icon name={CAT_ICON[post.category]} size={15} /> {post.category}
            </span>
            <time dateTime={post.date} className="text-[16px] font-semibold text-subtle">
              {formatDate(post.date, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
            </time>
          </div>
          <h1 id="post-title" className="mt-4 text-[clamp(2rem,4.8vw,3.4rem)] font-extrabold leading-[1.08] tracking-[-0.03em] text-ink">{title}</h1>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <p className="text-base text-muted">{post.author}</p>
            {post.sample ? null : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-mint-soft px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-ok">
                <Icon name="facebook" size={13} /> {fil ? "Mula sa Facebook" : "From Facebook"}
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Header image overlaps the banner's lower edge; no text sits on it. */}
      <figure className="container-page relative max-w-4xl">
        <div className="relative -mt-20 aspect-[16/9] overflow-hidden rounded-3xl border border-line bg-mist shadow-lift md:-mt-28">
          <Image src={photo.src} alt={photo.alt} fill sizes="(min-width: 960px) 896px, 100vw" className="object-cover" />
        </div>
        {isStockPhoto(photo) ? (
          <figcaption className="mt-3 flex items-center gap-2 text-base text-muted">
            <Icon name="info" size={16} className="shrink-0 text-subtle" />
            {fil ? "Stock photo, hindi kawani ng MMCC" : "Stock photo, not MMCC staff"}
          </figcaption>
        ) : null}
      </figure>

      <div className="container-page max-w-3xl py-12 md:py-16">
        <p className="prose-width text-xl leading-relaxed text-ink">{post.excerpt}</p>
        <div className="prose-width mt-8 grid gap-6 text-lg leading-[1.7] text-ink">
          {body.map((p, i) => <p key={i}>{p}</p>)}
        </div>
        {post.sample ? <p className="mt-10"><span className="sample-tag">{fil ? "Halimbawang post para sa preview na ito" : "Sample post for this preview"}</span></p> : null}
        {post.category === "Health tip" ? (
          <aside aria-label={fil ? "Paalala" : "Health note"} className="prose-width mt-10 flex gap-4 rounded-3xl border border-er-text/30 bg-er-soft p-6 text-base leading-relaxed text-ink">
            <Icon name="alert" size={22} className="mt-0.5 shrink-0 text-er-text" />
            <p>{fil ? "Pangkalahatang impormasyon lamang ito. Kung may nararamdaman, magpatingin sa doktor o pumunta sa aming ER na bukas 24 oras." : "This is general information only. If you feel unwell, see a doctor or come to our ER, open 24 hours."}</p>
          </aside>
        ) : null}
      </div>

      {more.length ? (
        <section aria-labelledby="more-news" className="border-t border-line bg-surface py-12 md:py-16">
          <div className="container-page">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 id="more-news" className="text-2xl font-extrabold text-ink">{fil ? "Iba pang balita" : "More news"}</h2>
              <Link href="/news" className="btn btn-ghost">
                {fil ? "Tingnan lahat" : "View all"} <Icon name="arrow" size={18} />
              </Link>
            </div>
            <ul className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {more.map((n) => {
                const ph = newsPhoto(n);
                return (
                  <li key={n.id} className="flex">
                    <Link href={`/news/${n.slug}`} className="card group flex w-full items-start gap-4 p-4 transition hover:-translate-y-0.5 hover:border-blue hover:shadow-lift">
                      <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-mist">
                        <Image src={ph.src} alt="" fill sizes="96px" className="object-cover" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-mist px-2.5 py-0.5 text-sm font-bold text-blue">
                          <Icon name={CAT_ICON[n.category]} size={14} /> {n.category}
                        </span>
                        <h3 className="mt-2 text-lg font-bold leading-snug text-ink group-hover:text-blue">{fil && n.titleFil ? n.titleFil : n.title}</h3>
                        <time dateTime={n.date} className="mt-1 block text-[16px] text-subtle">{formatDate(n.date)}</time>
                        {n.sample ? <span className="sample-tag mt-2">{fil ? "Halimbawa" : "Sample"}</span> : null}
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      ) : null}
    </article>
  );
}
