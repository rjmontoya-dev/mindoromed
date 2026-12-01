import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/site/Blocks";
import { Icon } from "@/components/site/Icon";
import { readDb } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { getLang } from "@/lib/lang";
import type { NewsCategory } from "@/lib/types";

export const metadata: Metadata = { title: "News and advisories" };

const CATS: NewsCategory[] = ["Announcement", "Health tip", "Training", "Community"];
const CAT_ICON: Record<NewsCategory, string> = { Announcement: "info", "Health tip": "heart-pulse", Training: "badge", Community: "users" };

export default async function NewsPage(props: PageProps<"/news">) {
  const fil = (await getLang()) === "fil";
  const sp = await props.searchParams;
  const cat = CATS.find((c) => c === sp.c);
  const db = readDb();
  const all = db.news.filter((n) => n.status === "published").sort((a, b) => b.date.localeCompare(a.date));
  const list = cat ? all.filter((n) => n.category === cat) : all;
  const [lead, ...rest] = list;

  return (
    <>
      <PageHero
        kicker={fil ? "Balita at abiso" : "News and advisories"}
        title={fil ? "Mga balita mula sa MMCC" : "Latest from MMCC"}
        lead={fil ? "Mga anunsiyo, health tip at balita sa training ng aming staff, mula rin sa aming Facebook page." : "Announcements, health tips and staff training updates, also shared on our Facebook page."}
      >
        <div className="flex flex-wrap gap-2">
          <Link href="/news" className={`rounded-full px-4 py-2 text-sm font-semibold transition ${!cat ? "bg-white text-navy" : "border border-white/25 bg-white/10 text-white hover:bg-white/20"}`}>{fil ? "Lahat" : "All"}</Link>
          {CATS.map((c) => (
            <Link key={c} href={`/news?c=${encodeURIComponent(c)}`} className={`rounded-full px-4 py-2 text-sm font-semibold transition ${cat === c ? "bg-white text-navy" : "border border-white/25 bg-white/10 text-white hover:bg-white/20"}`}>{c}</Link>
          ))}
        </div>
      </PageHero>

      <section className="container-page py-16">
        {lead ? (
          <Link href={`/news/${lead.slug}`} className="reveal group grid overflow-hidden rounded-[2rem] border border-line bg-white shadow-soft transition hover:shadow-lift md:grid-cols-2">
            <div className="hero-bg relative min-h-56 overflow-hidden">
              <div className="petal-pattern absolute inset-0 opacity-50" />
              <Icon name={CAT_ICON[lead.category]} size={220} strokeWidth={0.8} className="absolute -bottom-10 -right-6 text-white/15 transition-transform duration-700 group-hover:scale-110" />
              <span className="absolute left-6 top-6 rounded-full bg-gold px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-ink">{fil ? "Pinakabago" : "Latest"}</span>
            </div>
            <div className="flex flex-col justify-center p-8 md:p-12">
              <p className="text-[13px] font-semibold text-blue">{lead.category} · {formatDate(lead.date, { month: "long", day: "numeric", year: "numeric" })}</p>
              <h2 className="mt-3 text-3xl font-extrabold leading-tight group-hover:text-blue">{fil && lead.titleFil ? lead.titleFil : lead.title}</h2>
              <p className="mt-4 text-[16px] leading-relaxed text-muted">{lead.excerpt}</p>
              <span className="mt-6 inline-flex items-center gap-2 font-bold text-blue">{fil ? "Basahin" : "Read more"} <Icon name="arrow" size={18} /></span>
            </div>
          </Link>
        ) : (
          <p className="card p-8 text-center text-muted">{fil ? "Wala pang balita sa kategoryang ito." : "No posts in this category yet."}</p>
        )}

        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {rest.map((n, i) => (
            <Link key={n.id} href={`/news/${n.slug}`} className="reveal card group flex flex-col p-6 transition hover:-translate-y-1 hover:shadow-lift" style={{ ["--reveal-delay" as string]: `${(i % 3) * 70}ms` }}>
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-mist text-blue"><Icon name={CAT_ICON[n.category]} size={20} /></span>
              <p className="mt-5 text-[12px] font-semibold text-muted">{n.category} · {formatDate(n.date)}</p>
              <h3 className="mt-2 text-lg font-bold leading-snug group-hover:text-blue">{fil && n.titleFil ? n.titleFil : n.title}</h3>
              <p className="mt-2 line-clamp-3 flex-1 text-[14px] text-muted">{n.excerpt}</p>
              {n.sample ? <span className="sample-tag mt-4 self-start">Sample</span> : <span className="mt-4 self-start text-[11px] font-bold uppercase tracking-wider text-ok">{fil ? "Mula sa Facebook" : "From Facebook"}</span>}
            </Link>
          ))}
        </div>

        <a href={db.settings.facebook} target="_blank" rel="noopener noreferrer" className="reveal mt-12 flex flex-col items-center justify-between gap-4 rounded-3xl bg-navy p-8 text-white md:flex-row">
          <span className="flex items-center gap-4">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/10"><Icon name="facebook" size={24} /></span>
            <span>
              <span className="block text-lg font-bold">{fil ? "Sundan kami sa Facebook" : "Follow us on Facebook"}</span>
              <span className="text-sm text-white/70">{fil ? "Mga live na Misa, abiso at balita" : "Live Masses, advisories and updates"}</span>
            </span>
          </span>
          <span className="btn btn-gold">facebook.com/mindoromed</span>
        </a>
      </section>
    </>
  );
}
