import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Accent, CardPhoto, PageHero, heroChip, heroChipActive } from "@/components/site/Blocks";
import { Icon } from "@/components/site/Icon";
import { readDb } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { getLang } from "@/lib/lang";
import { newsPhoto } from "@/lib/newsPhoto";
import type { NewsCategory } from "@/lib/types";

export const metadata: Metadata = { title: "News and advisories" };

const CATS: NewsCategory[] = ["Announcement", "Health tip", "Training", "Community"];
const CAT_ICON: Record<NewsCategory, string> = { Announcement: "info", "Health tip": "heart-pulse", Training: "badge", Community: "users" };


function SourceTag({ sample, fil, className = "" }: { sample?: boolean; fil: boolean; className?: string }) {
  return sample ? (
    <span className={`sample-tag ${className}`}>{fil ? "Halimbawa" : "Sample"}</span>
  ) : (
    <span className={`inline-flex items-center gap-1.5 rounded-full bg-mint-soft px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-ok ${className}`}>
      <Icon name="facebook" size={13} /> {fil ? "Mula sa Facebook" : "From Facebook"}
    </span>
  );
}

export default async function NewsPage(props: PageProps<"/news">) {
  const fil = (await getLang()) === "fil";
  const sp = await props.searchParams;
  const cat = CATS.find((c) => c === sp.c);
  const db = readDb();
  const all = db.news.filter((n) => n.status === "published").sort((a, b) => b.date.localeCompare(a.date));
  const list = cat ? all.filter((n) => n.category === cat) : all;
  const [lead, ...rest] = list;
  const leadPhoto = lead ? newsPhoto(lead) : null;

  const filters: { key: NewsCategory | null; label: string; href: string }[] = [
    { key: null, label: fil ? "Lahat" : "All", href: "/news" },
    ...CATS.map((c) => ({ key: c, label: c, href: `/news?c=${encodeURIComponent(c)}` })),
  ];

  return (
    <>
      <PageHero
        kicker={fil ? "Balita at abiso" : "News and advisories"}
        title={fil ? <>Mga balita mula sa <Accent>MMCC</Accent></> : <>Latest from <Accent>MMCC</Accent></>}
        lead={fil ? "Mga anunsiyo, health tip at balita sa training ng aming staff, mula rin sa aming Facebook page." : "Announcements, health tips and staff training updates, also shared on our Facebook page."}
      >
        <nav aria-label={fil ? "Salain ayon sa kategorya" : "Filter by category"}>
          <ul className="flex flex-wrap gap-2">
            {filters.map((f) => {
              const on = (cat ?? null) === f.key;
              return (
                <li key={f.label}>
                  <Link href={f.href} aria-current={on ? "page" : undefined} className={`relative ${on ? heroChipActive : heroChip}`}>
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
        {lead && leadPhoto ? (
          <Link href={`/news/${lead.slug}`} className="reveal group grid overflow-hidden rounded-3xl border border-line bg-surface shadow-soft transition hover:border-blue hover:shadow-lift md:grid-cols-2">
            <div className="relative aspect-[16/10] overflow-hidden bg-mist md:aspect-auto md:min-h-80">
              <Image
                src={leadPhoto.src}
                alt=""
                fill
                sizes="(min-width: 1248px) 600px, (min-width: 768px) 50vw, 100vw"
                className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
            </div>
            <div className="flex flex-col justify-center p-6 md:p-12">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-action px-3 py-1 text-xs font-bold uppercase tracking-wider text-white">{fil ? "Pinakabago" : "Latest"}</span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-mist px-3 py-1 text-sm font-bold text-blue">
                  <Icon name={CAT_ICON[lead.category]} size={15} /> {lead.category}
                </span>
              </div>
              <p className="mt-4 text-[16px] font-semibold text-subtle">
                <time dateTime={lead.date}>{formatDate(lead.date, { month: "long", day: "numeric", year: "numeric" })}</time>
              </p>
              <h2 className="mt-2 text-[clamp(1.6rem,3vw,2rem)] font-extrabold leading-tight text-ink group-hover:text-blue">{fil && lead.titleFil ? lead.titleFil : lead.title}</h2>
              <p className="prose-width mt-4 text-[17px] leading-relaxed text-muted">{lead.excerpt}</p>
              <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                <SourceTag sample={lead.sample} fil={fil} />
                <span className="inline-flex items-center gap-2 font-bold text-blue">
                  {fil ? "Basahin" : "Read more"}
                  <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-full bg-action text-white transition-transform group-hover:translate-x-0.5"><Icon name="arrow" size={18} /></span>
                </span>
              </div>
            </div>
          </Link>
        ) : (
          <p className="card p-8 text-center text-[17px] text-muted">{fil ? "Wala pang balita sa kategoryang ito." : "No posts in this category yet."}</p>
        )}

        {rest.length ? (
          <ul className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {rest.map((n, i) => {
              const ph = newsPhoto(n);
              return (
                <li key={n.id} className="reveal flex" style={{ ["--reveal-delay" as string]: `${(i % 3) * 70}ms` }}>
                  <Link href={`/news/${n.slug}`} className="card group flex w-full flex-col overflow-hidden transition hover:-translate-y-0.5 hover:border-blue hover:shadow-lift">
                    <CardPhoto photo={ph} decorative aspect="aspect-[16/9]" sizes="(min-width: 1248px) 390px, (min-width: 1024px) 31vw, (min-width: 768px) 48vw, 100vw" />
                    <div className="flex flex-1 flex-col p-6">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-mist px-3 py-1 text-sm font-bold text-blue">
                          <Icon name={CAT_ICON[n.category]} size={15} /> {n.category}
                        </span>
                        <time dateTime={n.date} className="text-[16px] font-semibold text-subtle">{formatDate(n.date)}</time>
                      </div>
                      <h2 className="mt-3 text-xl font-bold leading-snug text-ink group-hover:text-blue">{fil && n.titleFil ? n.titleFil : n.title}</h2>
                      <p className="mt-2 line-clamp-3 flex-1 text-base leading-relaxed text-muted">{n.excerpt}</p>
                      <div className="mt-5 flex items-center justify-between gap-3">
                        <SourceTag sample={n.sample} fil={fil} className="self-center" />
                        <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-action text-white transition-transform group-hover:translate-x-0.5"><Icon name="arrow" size={18} /></span>
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : null}

        <a href={db.settings.facebook} target="_blank" rel="noopener noreferrer" className="reveal surface-teal on-dark relative mt-12 flex flex-col items-start justify-between gap-5 rounded-3xl p-6 text-white shadow-lift sm:items-center md:flex-row md:p-8">
          <span className="flex items-center gap-4">
            <span aria-hidden="true" className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/10"><Icon name="facebook" size={24} /></span>
            <span>
              <span className="block text-lg font-bold">{fil ? "Sundan kami sa Facebook" : "Follow us on Facebook"}</span>
              <span className="text-[16px] text-white/90">{fil ? "Mga live na Misa, abiso at balita" : "Live Masses, advisories and updates"}</span>
            </span>
          </span>
          <span className="btn btn-light max-w-full">facebook.com/mindoromed</span>
          <span className="visually-hidden">{fil ? "(bubukas sa bagong tab)" : "(opens in a new tab)"}</span>
        </a>
      </section>
    </>
  );
}
