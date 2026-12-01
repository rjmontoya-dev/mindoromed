import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/site/Icon";
import { readDb } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { getLang } from "@/lib/lang";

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

  return (
    <article aria-labelledby="post-title">
      <header className="relative overflow-hidden border-b border-line bg-gradient-to-b from-surface to-mist">
        <div aria-hidden="true">
          <span className="orb -right-24 -top-32 h-[24rem] w-[24rem] bg-sky/25" />
          <span className="orb -left-24 top-16 h-[20rem] w-[20rem] bg-blue/10" />
        </div>
        <div className="container-page relative max-w-3xl py-12 md:py-20">
          <Link href="/news" className="-ml-2 inline-flex min-h-11 items-center gap-2 rounded-full px-2 text-[15px] font-semibold text-muted transition hover:text-blue">
            <Icon name="arrow" size={16} className="rotate-180" /> {fil ? "Lahat ng balita" : "All news"}
          </Link>
          <p className="mt-5 text-sm font-semibold text-subtle">
            <span className="text-ink">{post.category}</span> ·{" "}
            <time dateTime={post.date}>{formatDate(post.date, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</time>
          </p>
          <h1 id="post-title" className="mt-3 text-[clamp(2rem,4.8vw,3.4rem)] font-extrabold leading-[1.08] tracking-[-0.03em] text-ink">{title}</h1>
          <p className="mt-5 text-base text-muted">{post.author}</p>
        </div>
      </header>

      <div className="container-page max-w-3xl py-12 md:py-16">
        <p className="prose-width text-xl leading-relaxed text-ink">{post.excerpt}</p>
        <div className="prose-width mt-8 grid gap-6 text-lg leading-[1.7] text-ink">
          {body.map((p, i) => <p key={i}>{p}</p>)}
        </div>
        {post.sample ? <p className="mt-10"><span className="sample-tag">Sample post for this preview</span></p> : null}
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
            <h2 id="more-news" className="text-2xl font-extrabold text-ink">{fil ? "Iba pang balita" : "More news"}</h2>
            <ul className="mt-6 grid gap-4 md:grid-cols-3">
              {more.map((n) => (
                <li key={n.id} className="flex">
                  <Link href={`/news/${n.slug}`} className="card group flex w-full flex-col p-5 transition hover:border-blue hover:shadow-lift">
                    <p className="text-sm font-semibold text-subtle">
                      <span className="text-ink">{n.category}</span> · <time dateTime={n.date}>{formatDate(n.date)}</time>
                    </p>
                    <h3 className="mt-2 text-lg font-bold leading-snug text-ink group-hover:text-blue">{fil && n.titleFil ? n.titleFil : n.title}</h3>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}
    </article>
  );
}
