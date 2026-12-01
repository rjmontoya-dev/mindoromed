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
    <article>
      <header className="hero-bg relative overflow-hidden text-white">
        <div className="petal-pattern absolute inset-0 opacity-40" />
        <div className="container-page relative max-w-3xl py-16 md:py-24">
          <Link href="/news" className="inline-flex items-center gap-2 text-sm font-semibold text-white/70 hover:text-white">
            <Icon name="arrow" size={16} className="rotate-180" /> {fil ? "Lahat ng balita" : "All news"}
          </Link>
          <p className="mt-6 text-sm font-semibold text-gold">{post.category} · {formatDate(post.date, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</p>
          <h1 className="mt-3 text-[clamp(2rem,4.6vw,3.4rem)] font-extrabold leading-[1.08] tracking-tight" style={{ animation: "rise 0.7s var(--ease-out-soft) both" }}>{title}</h1>
          <p className="mt-5 text-white/70">{post.author}</p>
        </div>
      </header>

      <div className="container-page max-w-3xl py-14">
        <p className="reveal text-xl leading-relaxed text-ink">{post.excerpt}</p>
        <div className="mt-8 grid gap-5 text-[17px] leading-[1.8] text-ink/85">
          {body.map((p, i) => <p key={i} className="reveal">{p}</p>)}
        </div>
        {post.sample ? <p className="mt-10"><span className="sample-tag">Sample post for this preview</span></p> : null}
        {post.category === "Health tip" ? (
          <aside className="reveal mt-10 flex gap-4 rounded-3xl border border-er/20 bg-er-soft p-6 text-[15px] text-ink">
            <Icon name="alert" size={22} className="mt-0.5 shrink-0 text-er" />
            <p>{fil ? "Pangkalahatang impormasyon lamang ito. Kung may nararamdaman, magpatingin sa doktor o pumunta sa aming ER na bukas 24 oras." : "This is general information only. If you feel unwell, see a doctor or come to our ER, open 24 hours."}</p>
          </aside>
        ) : null}
      </div>

      {more.length ? (
        <section className="border-t border-line bg-white py-14">
          <div className="container-page">
            <h2 className="text-xl font-extrabold">{fil ? "Iba pang balita" : "More news"}</h2>
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {more.map((n) => (
                <Link key={n.id} href={`/news/${n.slug}`} className="card p-5 transition hover:shadow-lift">
                  <p className="text-[12px] font-semibold text-muted">{n.category} · {formatDate(n.date)}</p>
                  <p className="mt-2 font-bold leading-snug hover:text-blue">{fil && n.titleFil ? n.titleFil : n.title}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </article>
  );
}
