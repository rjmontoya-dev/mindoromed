import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { Badge } from "@/components/site/Blocks";
import { Icon } from "@/components/site/Icon";
import { formatDate } from "@/lib/format";
import { newsPhoto } from "@/lib/newsPhoto";
import type { NewsCategory, NewsPost } from "@/lib/types";

/* News list + article helpers (server components). No colour pairs beyond the DS tokens. */

export const NEWS_CATS: NewsCategory[] = ["Announcement", "Health tip", "Training", "Community"];
export const CAT_ICON: Record<NewsCategory, string> = { Announcement: "bell", "Health tip": "heart-pulse", Training: "badge", Community: "users" };
const CAT_FIL: Record<NewsCategory, string> = { Announcement: "Anunsiyo", "Health tip": "Payong pangkalusugan", Training: "Pagsasanay", Community: "Komunidad" };

export function catLabel(c: NewsCategory, fil: boolean) {
  return fil ? CAT_FIL[c] : c;
}

/** Title in the page language; `lang` is "en" when a Filipino page has to show the English title. */
export function postTitle(n: Pick<NewsPost, "title" | "titleFil">, fil: boolean): { text: string; lang?: "en" } {
  if (fil && n.titleFil) return { text: n.titleFil };
  return { text: n.title, lang: fil ? "en" : undefined };
}

/** Short summary in the page language: the Filipino first paragraph when there is one, else the English excerpt. */
export function postSummary(n: Pick<NewsPost, "excerpt" | "bodyFil">, fil: boolean): { text: string; lang?: "en" } {
  if (fil && n.bodyFil?.length) return { text: n.bodyFil[0] };
  return { text: n.excerpt, lang: fil ? "en" : undefined };
}

/**
 * A post copied from MMCC's Facebook page: its date and author were not copied with it, so the
 * site shows neither (no invented metadata); it says "Posted on Facebook" instead.
 */
export function isFacebookPost(n: Pick<NewsPost, "source">) {
  return n.source === "facebook";
}

export function postDate(iso: string, fil: boolean, long = true) {
  return formatDate(iso, long ? { month: "long", day: "numeric", year: "numeric" } : { month: "short", day: "numeric", year: "numeric" }, fil ? "fil-PH" : "en-PH");
}

/** Marks a real post copied from MMCC's Facebook page (sample posts carry no tag; one note covers them). */
export function FromFacebook({ fil, className = "" }: { fil: boolean; className?: string }) {
  return (
    <Badge tone="ok" icon="facebook" className={className}>
      {fil ? "Mula sa Facebook" : "From Facebook"}
    </Badge>
  );
}

function CatBadge({ c, fil }: { c: NewsCategory; fil: boolean }) {
  return (
    <Badge icon={CAT_ICON[c]} tone="teal">
      {catLabel(c, fil)}
    </Badge>
  );
}

function ArrowTile() {
  return (
    <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-mist text-blue transition-colors group-hover:bg-action group-hover:text-white">
      <Icon name="arrow" size={18} className="arrow-nudge" />
    </span>
  );
}

/**
 * The lead story: wide split card (photo 6/12 in a squircle, text 6/12) with a gradient hairline.
 * The title link stretches over the card (one tab stop).
 */
export function NewsFeature({ post, fil, latest }: { post: NewsPost; fil: boolean; latest: boolean }) {
  const photo = newsPhoto(post);
  const t = postTitle(post, fil);
  const s = postSummary(post, fil);
  return (
    <article className="ring-grad ds-card lift group relative grid overflow-hidden rounded-panel shadow-float lg:grid-cols-12">
      <div className="relative p-2 lg:col-span-6 lg:p-3">
        <div className="media-zoom mask-squircle relative aspect-[16/10] w-full bg-mist lg:aspect-auto lg:h-full lg:min-h-[22rem]">
          {/* The lead story photo is the largest image near the top of /news (LCP): preload it. */}
          <Image src={photo.src} alt="" fill preload sizes="(min-width: 1248px) 37rem, (min-width: 1024px) 48vw, 100vw" className="object-cover" />
        </div>
      </div>
      <div className="flex min-w-0 flex-col justify-center p-6 pt-4 sm:p-8 lg:col-span-6 lg:p-12">
        <div className="flex flex-wrap items-center gap-2">
          {latest ? (
            <Badge tone="amber" icon="sparkle">
              {fil ? "Pinakabago" : "Latest"}
            </Badge>
          ) : null}
          <CatBadge c={post.category} fil={fil} />
          {post.sample ? null : <FromFacebook fil={fil} />}
        </div>
        <p className="mt-5 flex items-center gap-2 text-base font-semibold text-muted">
          {isFacebookPost(post) ? (
            <>
              <Icon name="facebook" size={18} className="shrink-0 text-blue" />
              {fil ? "Naka-post sa aming Facebook page" : "Posted on our Facebook page"}
            </>
          ) : (
            <>
              <Icon name="calendar" size={18} className="shrink-0 text-blue" />
              <time dateTime={post.date}>{postDate(post.date, fil)}</time>
            </>
          )}
        </p>
        <h3 lang={t.lang} className="mt-2 text-[clamp(1.625rem,0.975rem_+_1.56vw,2.375rem)] font-extrabold leading-[1.1] tracking-[-0.025em] text-ink text-balance [overflow-wrap:anywhere] group-hover:text-blue">
          <Link href={`/news/${post.slug}`} className="stretched-link focus-visible:outline-offset-4">
            {t.text}
          </Link>
        </h3>
        <p lang={s.lang} className="mt-4 max-w-[54ch] text-[1.0625rem] leading-relaxed text-muted">
          {s.text}
        </p>
        <div className="mt-8 flex items-center gap-3 font-bold text-blue" aria-hidden="true">
          {fil ? "Basahin ang buong post" : "Read the full post"}
          <ArrowTile />
        </div>
      </div>
    </article>
  );
}

export type CardVariant = "large" | "side" | "default";

/**
 * Magazine card. large = tall photo-top card (lg row-span 2); side = photo left on lg;
 * default = photo top. Whole card is one link (stretched title link).
 */
export function NewsCard({
  post,
  fil,
  variant = "default",
  wideMd = false,
  revealIndex = 0,
  className = "",
}: {
  post: NewsPost;
  fil: boolean;
  variant?: CardVariant;
  /** The card spans both md columns: lay it out photo-left from md so the photo is not huge. */
  wideMd?: boolean;
  revealIndex?: number;
  className?: string;
}) {
  const photo = newsPhoto(post);
  const t = postTitle(post, fil);
  const s = postSummary(post, fil);
  const large = variant === "large";
  const side = variant === "side";
  const rowMd = wideMd && !large;
  const photoCls = large
    ? "aspect-[16/10] md:max-h-[22rem] md:w-full lg:aspect-auto lg:max-h-none lg:min-h-[18rem] lg:flex-1"
    : rowMd
      ? `aspect-[16/10] md:aspect-auto md:min-h-[13rem] md:w-[42%] ${side ? "" : "lg:aspect-[16/10] lg:min-h-0 lg:w-full"}`
      : side
        ? "aspect-[16/10] lg:aspect-auto lg:min-h-[11rem] lg:w-[42%]"
        : "aspect-[16/10]";
  const rowCls = rowMd ? `md:flex-row ${side ? "" : "lg:flex-col"}` : side ? "lg:flex-row" : "";
  return (
    <li className={`reveal pop flex min-w-0 ${className}`} style={{ "--reveal-delay": `${Math.min(revealIndex * 60, 300)}ms` } as CSSProperties}>
      <article className={`ds-card lift group relative flex w-full min-w-0 flex-col overflow-hidden rounded-feature border border-line bg-surface shadow-soft ${rowCls}`}>
        <div className={`media-zoom photo-tint relative shrink-0 overflow-hidden bg-mist ${photoCls}`}>
          <Image
            src={photo.src}
            alt=""
            fill
            sizes={large ? "(min-width: 1248px) 45rem, (min-width: 768px) 90vw, 100vw" : side ? "(min-width: 1248px) 14rem, (min-width: 768px) 45vw, 100vw" : "(min-width: 1248px) 25rem, (min-width: 768px) 45vw, 100vw"}
            className="object-cover"
          />
        </div>
        <div className={`flex min-w-0 flex-1 flex-col ${large ? "p-6 md:p-8" : "p-5 md:p-6"} ${large ? "lg:flex-none" : ""}`}>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <CatBadge c={post.category} fil={fil} />
            {isFacebookPost(post) ? null : (
              <time dateTime={post.date} className="text-[0.9375rem] font-semibold text-muted">
                {postDate(post.date, fil, false)}
              </time>
            )}
          </div>
          <h3
            lang={t.lang}
            className={`mt-3 text-ink [overflow-wrap:anywhere] group-hover:text-blue ${large ? "title-card md:text-[1.875rem]" : "title-sm"}`}
          >
            <Link href={`/news/${post.slug}`} className="stretched-link focus-visible:outline-offset-4">
              {t.text}
            </Link>
          </h3>
          <p lang={s.lang} className={`mt-2 text-base leading-relaxed text-muted ${large ? "line-clamp-3" : "line-clamp-2"}`}>
            {s.text}
          </p>
          <div className="mt-auto flex items-center justify-between gap-3 pt-5">
            {post.sample ? <span /> : <FromFacebook fil={fil} />}
            <ArrowTile />
          </div>
        </div>
      </article>
    </li>
  );
}

/**
 * Layout for the magazine grid: the first three posts form a feature row (1 large + 2 side cards)
 * when there are at least three; the rest run in rows of three, and a lone last card spans the row.
 * Returns per-card variant and span classes (md: 2 columns, lg: 12).
 */
export function magazineLayout(n: number): { variant: CardVariant; wideMd: boolean; className: string }[] {
  const out: { variant: CardVariant; wideMd: boolean; className: string }[] = [];
  if (n === 1) return [{ variant: "side", wideMd: true, className: "md:col-span-2 lg:col-span-12" }];
  if (n === 2) return [0, 1].map(() => ({ variant: "default" as const, wideMd: false, className: "lg:col-span-6" }));
  const head = 3;
  for (let i = 0; i < n; i++) {
    let variant: CardVariant = "default";
    let lg = "lg:col-span-4";
    if (i === 0 && head) {
      variant = "large";
      lg = "lg:col-span-7 lg:row-span-2";
    } else if (i < head) {
      variant = "side";
      lg = "lg:col-span-5";
    } else {
      const m = n - head; // cards after the feature row
      const pos = i - head;
      const rem = m % 3;
      if (rem === 1 && pos === m - 1) {
        variant = "side";
        lg = "lg:col-span-12";
      } else if (rem === 2 && pos >= m - 2) {
        lg = "lg:col-span-6";
      }
    }
    // md: 2 columns; the large card spans both, and an odd card out at the end spans both too.
    const wideMd = i === 0 || ((n - 1) % 2 === 1 && i === n - 1);
    out.push({ variant, wideMd, className: `${wideMd ? "md:col-span-2" : ""} ${lg}` });
  }
  return out;
}
