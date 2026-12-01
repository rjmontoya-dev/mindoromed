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

const chipBase = "chip relative";
const chipIdle = "hover:!border-blue hover:!text-blue";
const chipOn = "!border-action !bg-action !text-white";

export default async function NewsPage(props: PageProps<"/news">) {
  const fil = (await getLang()) === "fil";
  const sp = await props.searchParams;
  const cat = CATS.find((c) => c === sp.c);
  const db = readDb();
  const all = db.news.filter((n) => n.status === "published").sort((a, b) => b.date.localeCompare(a.date));
  const list = cat ? all.filter((n) => n.category === cat) : all;
  const [lead, ...rest] = list;

  const filters: { key: NewsCategory | null; label: string; href: string }[] = [
    { key: null, label: fil ? "Lahat" : "All", href: "/news" },
    ...CATS.map((c) => ({ key: c, label: c, href: `/news?c=${encodeURIComponent(c)}` })),
  ];

  return (
    <>
      <PageHero
        kicker={fil ? "Balita at abiso" : "News and advisories"}
        title={fil ? "Mga balita mula sa MMCC" : "Latest from MMCC"}
        lead={fil ? "Mga anunsiyo, health tip at balita sa training ng aming staff, mula rin sa aming Facebook page." : "Announcements, health tips and staff training updates, also shared on our Facebook page."}
      >
        <nav aria-label={fil ? "Salain ayon sa kategorya" : "Filter by category"}>
          <ul className="flex flex-wrap gap-2">
            {filters.map((f) => {
              const on = (cat ?? null) === f.key;
              return (
                <li key={f.label}>
                  <Link href={f.href} aria-current={on ? "page" : undefined} className={`${chipBase} ${on ? chipOn : chipIdle}`}>
                    {on ? <Icon name="check" size={16} className="-ml-1" /> : f.key ? <Icon name={CAT_ICON[f.key]} size={16} className="text-blue" /> : null}
                    <span className={on ? "font-extrabold" : undefined}>{f.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </PageHero>

      <section aria-label={fil ? "Mga post" : "Posts"} className="container-page py-16 md:py-24">
        <p className="visually-hidden" role="status">
          {list.length} {fil ? "post" : list.length === 1 ? "post" : "posts"}
          {cat ? ` · ${cat}` : ""}
        </p>
        {lead ? (
          <Link href={`/news/${lead.slug}`} className="reveal group grid overflow-hidden rounded-3xl border border-line bg-surface shadow-soft transition hover:border-blue hover:shadow-lift md:grid-cols-2">
            <div className="relative min-h-48 overflow-hidden bg-gradient-to-br from-mist via-glass to-glass md:min-h-56">
              <Icon name={CAT_ICON[lead.category]} size={220} strokeWidth={0.8} className="absolute -bottom-10 -right-6 text-blue/15" />
              <span className="absolute left-6 top-6 rounded-full bg-action px-3 py-1 text-xs font-bold uppercase tracking-wider text-white shadow-soft">{fil ? "Pinakabago" : "Latest"}</span>
            </div>
            <div className="flex flex-col justify-center p-6 md:p-12">
              <p className="text-sm font-semibold text-subtle">
                <span className="text-ink">{lead.category}</span> · <time dateTime={lead.date}>{formatDate(lead.date, { month: "long", day: "numeric", year: "numeric" })}</time>
              </p>
              <h2 className="mt-3 text-[clamp(1.6rem,3vw,2rem)] font-extrabold leading-tight text-ink group-hover:text-blue">{fil && lead.titleFil ? lead.titleFil : lead.title}</h2>
              <p className="prose-width mt-4 text-[17px] leading-relaxed text-muted">{lead.excerpt}</p>
              <span className="mt-6 inline-flex items-center gap-2 font-bold text-blue">
                {fil ? "Basahin" : "Read more"} <Icon name="arrow" size={18} className="transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </Link>
        ) : (
          <p className="card p-8 text-center text-[17px] text-muted">{fil ? "Wala pang balita sa kategoryang ito." : "No posts in this category yet."}</p>
        )}

        {rest.length ? (
          <ul className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {rest.map((n, i) => (
              <li key={n.id} className="reveal flex" style={{ ["--reveal-delay" as string]: `${(i % 3) * 70}ms` }}>
                <Link href={`/news/${n.slug}`} className="card group flex w-full flex-col p-6 transition hover:-translate-y-0.5 hover:border-blue hover:shadow-lift">
                  <span aria-hidden="true" className="grid h-11 w-11 place-items-center rounded-2xl bg-mist text-blue"><Icon name={CAT_ICON[n.category]} size={20} /></span>
                  <p className="mt-5 text-sm font-semibold text-subtle">
                    <span className="text-ink">{n.category}</span> · <time dateTime={n.date}>{formatDate(n.date)}</time>
                  </p>
                  <h2 className="mt-2 text-xl font-bold leading-snug text-ink group-hover:text-blue">{fil && n.titleFil ? n.titleFil : n.title}</h2>
                  <p className="mt-2 line-clamp-3 flex-1 text-base leading-relaxed text-muted">{n.excerpt}</p>
                  {n.sample ? (
                    <span className="sample-tag mt-4 self-start">Sample</span>
                  ) : (
                    <span className="mt-4 inline-flex items-center gap-1.5 self-start rounded-full bg-mint-soft px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-ok">
                      <Icon name="facebook" size={13} /> {fil ? "Mula sa Facebook" : "From Facebook"}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        ) : null}

        <a href={db.settings.facebook} target="_blank" rel="noopener noreferrer" className="reveal hero-bg relative mt-12 flex flex-col items-start justify-between gap-5 rounded-3xl p-6 text-white shadow-lift sm:items-center md:flex-row md:p-8">
          <span className="flex items-center gap-4">
            <span aria-hidden="true" className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/10"><Icon name="facebook" size={24} /></span>
            <span>
              <span className="block text-lg font-bold">{fil ? "Sundan kami sa Facebook" : "Follow us on Facebook"}</span>
              <span className="text-[15px] text-white/85">{fil ? "Mga live na Misa, abiso at balita" : "Live Masses, advisories and updates"}</span>
            </span>
          </span>
          <span className="btn btn-light max-w-full">facebook.com/mindoromed</span>
          <span className="visually-hidden">{fil ? "(bubukas sa bagong tab)" : "(opens in a new tab)"}</span>
        </a>
      </section>
    </>
  );
}
