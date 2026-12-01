import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { Icon, IconTile, type IconTone } from "./Icon";
import { JumpNav, type JumpLink } from "./motion/JumpNav";
import { PointerTilt } from "./motion/PointerTilt";
import { EyebrowNum, SectionTitle, SplitWords, type AccentStyle } from "./motion/SectionTitle";
import { SlotNumber } from "./motion/SlotNumber";
import { doctorPhoto } from "@/lib/doctors";
import type { Photo } from "@/lib/media";
import type { Doctor } from "@/lib/types";

import { LINK_HOVER, NEW_TAB } from "./Links";
export { ArrowLink, PhonePill, LINK_HOVER, NEW_TAB, withTail } from "./Links";
export type { JumpLink } from "./motion/JumpNav";
export type { AccentStyle } from "./motion/SectionTitle";
export type { IconTone } from "./Icon";

/* ==========================================================================
   Shared primitives for every public page (site-spec.md section 4).
   Server components; the only client islands are JumpNav and PointerTilt.
   No heading underlines anywhere: accent words are gradient (Accent / SplitWords) or the
   italic serif. Every decorative layer is aria-hidden.
   ========================================================================== */

const reveal = (i?: number): { className: string; style?: CSSProperties } =>
  i === undefined ? { className: "" } : { className: "reveal pop", style: { "--reveal-delay": `${Math.min(i * 60, 300)}ms` } as CSSProperties };

/* ---------- Text bits ---------- */

/** Accent words inside a heading: same weight, teal-to-aqua gradient text (never underlined). */
export function Accent({ children }: { children: ReactNode }) {
  return <span className="accent-grad">{children}</span>;
}

/** One discreet sample label. Pass `fil` (or your own bilingual children) so Filipino pages get Filipino text. */
export function SampleNote({ children, fil = false }: { children?: ReactNode; fil?: boolean }) {
  return <span className="sample-tag">{children ?? (fil ? "Halimbawang nilalaman para sa preview na ito" : "Sample content for this preview")}</span>;
}

export type BadgeTone = "teal" | "ok" | "er" | "amber" | "neutral" | "dark";
const BADGE: Record<BadgeTone, string> = {
  teal: "bg-mist text-blue ring-1 ring-inset ring-line",
  ok: "bg-mint-soft text-ok",
  er: "bg-er-soft text-er-text",
  amber: "bg-amber-soft text-gold-deep",
  neutral: "bg-surface text-muted ring-1 ring-inset ring-line",
  dark: "bg-white/10 text-white ring-1 ring-inset ring-white/20",
};
/** Small status pill (not interactive): icon + words, never colour alone. */
export function Badge({ children, icon, tone = "teal", className = "" }: { children: ReactNode; icon?: string; tone?: BadgeTone; className?: string }) {
  return (
    <span className={`inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 py-1 text-[0.9375rem] font-bold leading-tight ${BADGE[tone]} ${className}`}>
      {icon ? <Icon name={icon} size={16} className="shrink-0" /> : null}
      {children}
    </span>
  );
}

/* ---------- Chips ---------- */

/** Pill link used in light banners (jump links, filters). 44px tall via the chip utility. */
export const heroChip = "chip chip-link shadow-soft hover:border-blue hover:text-blue";

/**
 * Chip link (filters, categories, jump chips). Active = filled action pill + check icon + aria-current.
 * `current` picks the aria-current value ("page" for filter links, "true" for in-page anchors).
 */
export function ChipLink({
  href,
  children,
  active = false,
  icon,
  count,
  current = "page",
  className = "",
}: {
  href: string;
  children: ReactNode;
  active?: boolean;
  icon?: string;
  count?: number;
  current?: "page" | "true";
  className?: string;
}) {
  return (
    <Link href={href} aria-current={active ? current : undefined} className={`${heroChip} ${className}`}>
      <Icon name="check" size={16} className="chip-check shrink-0" />
      {icon ? <Icon name={icon} size={18} className="shrink-0" /> : null}
      <span>{children}</span>
      {count !== undefined ? <span className="chip-count rounded-full bg-mist px-2 py-0.5 text-sm font-bold tabular-nums text-blue">{count}</span> : null}
    </Link>
  );
}

/* ---------- Breadcrumb ---------- */

/**
 * Breadcrumb trail (glass pill). First link is Home/Simula; the last item is the current page.
 * On phones the middle crumbs are visually hidden (still read and focusable; they reappear on focus)
 * and an ellipsis shows in their place. Place it at the top of the page's hero (PageHero `breadcrumb`).
 */
export function Breadcrumb({ fil, items, className = "" }: { fil: boolean; items: { label: string; href?: string }[]; className?: string }) {
  const trail = [{ label: fil ? "Simula" : "Home", href: "/" }, ...items];
  const last = trail.length - 1;
  const hasMiddle = trail.length > 2;
  return (
    <nav aria-label={fil ? "Kinaroroonan sa site" : "Breadcrumb"} className={className}>
      <ol className="glass inline-flex max-w-full flex-wrap items-center max-sm:flex-nowrap gap-x-0.5 rounded-full !shadow-none py-0.5 pl-1.5 pr-3 text-[0.9375rem]">
        {trail.map((c, i) => {
          const middle = i > 0 && i < last;
          if (i < last && c.href) {
            return (
              <li key={c.href} className={`flex items-center ${middle ? "max-sm:sr-only max-sm:focus-within:not-sr-only" : ""}`}>
                <Link href={c.href} className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-2.5 font-semibold text-muted transition-colors hover:bg-mist hover:text-blue">
                  {i === 0 ? <Icon name="home" size={16} className="shrink-0" /> : null}
                  {c.label}
                </Link>
                <Icon name="chevron" size={14} className="text-muted" />
              </li>
            );
          }
          return (
            <li key={`current-${c.label}`} className="flex min-w-0 shrink items-center">
              {hasMiddle && i === last ? (
                <span aria-hidden="true" className="flex items-center sm:hidden">
                  <span className="px-1.5 font-bold text-muted">…</span>
                  <Icon name="chevron" size={14} className="text-muted" />
                </span>
              ) : null}
              {/* Phones: one line; a long current page name ends in "…" (the full name is the h1 below). */}
              <span aria-current="page" className="inline-flex min-h-11 min-w-0 items-center px-2 font-bold text-ink">
                <span className="truncate max-sm:max-w-[52vw]">{c.label}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/* ---------- Photos ---------- */

/** Small solid info card that docks on a hero photo's edge (text is on the card, never on the photo). */
export type PhotoBadge = { icon: string; title: ReactNode; text?: ReactNode };

export type FrameShape = "tilt" | "arch" | "notch" | "squircle" | "circle" | "plain";
const SHAPE: Record<Exclude<FrameShape, "tilt">, string> = {
  arch: "mask-arch",
  notch: "mask-notch",
  squircle: "mask-squircle",
  circle: "frame-circle",
  plain: "rounded-[1.5rem] overflow-hidden",
};

/** Glass badge card docked over a frame's lower-left edge (lg) or stacked under it (phones). */
function FrameBadge({ badge, docked }: { badge: PhotoBadge; docked: boolean }) {
  return (
    <div
      className={`intro-card glass flex max-w-[calc(100%-1rem)] items-center gap-3 rounded-2xl !bg-surface/95 px-4 py-3 shadow-lift ${
        docked ? "relative mt-3 sm:max-w-sm lg:absolute lg:-bottom-6 lg:-left-6 lg:mt-0 lg:max-w-[20rem]" : "relative mt-3"
      }`}
      style={{ "--d": "350ms" } as CSSProperties}
    >
      <IconTile name={badge.icon} size="md" />
      <span className="min-w-0">
        <span className="block text-base font-bold leading-snug text-ink">{badge.title}</span>
        {badge.text ? <span className="block text-[0.9375rem] leading-snug text-muted">{badge.text}</span> : null}
      </span>
    </div>
  );
}

/**
 * Photo in a shaped frame with optional decor, docked badge card and caption (never text on the image).
 * shape: tilt (white frame, resting -1.5deg on desktop) | arch | notch | squircle | circle | plain.
 * `tilt` adds the live pointer lean (max 4deg, mouse, >=1024px, full motion). `parallax` = soft
 * scroll-linked drift (decorative photos only). `decorative` = alt="".
 */
export function MediaFrame({
  photo,
  shape = "tilt",
  aspect = "aspect-[4/3]",
  sizes,
  preload = false,
  eager = false,
  decorative = false,
  badge,
  decor = [],
  tilt = false,
  parallax = false,
  caption,
  className = "",
  position,
}: {
  photo: Photo;
  shape?: FrameShape;
  aspect?: string;
  sizes: string;
  preload?: boolean;
  eager?: boolean;
  decorative?: boolean;
  badge?: PhotoBadge;
  decor?: ("dot" | "ring" | "grid")[];
  tilt?: boolean;
  parallax?: boolean;
  caption?: ReactNode;
  className?: string;
  position?: string;
}) {
  const img = (
    <Image
      src={photo.src}
      alt={decorative ? "" : photo.alt}
      fill
      sizes={sizes}
      {...(preload ? { preload: true } : eager ? { loading: "eager" as const } : {})}
      className="object-cover"
      style={position ? { objectPosition: position } : undefined}
    />
  );
  const inner =
    shape === "tilt" ? (
      <div className="frame-tilt">
        <div className={`media-zoom relative w-full overflow-hidden rounded-[1.5rem] bg-mist ${aspect}`}>{img}</div>
      </div>
    ) : (
      <div className={`media-zoom relative w-full bg-mist ${SHAPE[shape]} ${aspect}`}>{img}</div>
    );
  return (
    <figure className={`relative isolate ${className}`}>
      {decor.includes("grid") ? <span aria-hidden="true" className="dot-grid absolute -right-8 -top-8 -z-10 h-40 w-40 md:h-56 md:w-56" /> : null}
      {decor.includes("ring") ? <span aria-hidden="true" className="absolute -bottom-6 -right-6 -z-10 aspect-square w-[45%] rounded-full border-2 border-aqua/60" /> : null}
      {decor.includes("dot") ? <span aria-hidden="true" className="absolute -left-2 top-8 z-10 h-5 w-5 rounded-full bg-amber shadow-soft md:-left-3" /> : null}
      <div className={parallax ? "parallax-soft" : undefined}>{tilt ? <PointerTilt rest={false}>{inner}</PointerTilt> : inner}</div>
      {badge ? <FrameBadge badge={badge} docked /> : null}
      {caption ? <figcaption className="mt-3 text-[0.9375rem] leading-snug text-muted">{caption}</figcaption> : null}
    </figure>
  );
}

/**
 * Hero visual made of icon tiles instead of a photo (departments, services): a small bento of
 * glass / navy / amber tiles, each an icon plus a short name. Decorative (aria-hidden): the same
 * names are the page's jump chips and sections. Static, no motion of its own beyond intro-card.
 */
export function IconMosaic({ items, className = "" }: { items: { icon: string; label: string; tone?: "navy" | "er" | "amber" | "glass" }[]; className?: string }) {
  const TILE: Record<"navy" | "er" | "amber" | "glass", string> = {
    navy: "navy-band text-white",
    er: "bg-er text-white",
    amber: "bg-amber text-[#082f45]",
    glass: "glass text-ink",
  };
  return (
    <div aria-hidden="true" className={`relative isolate ${className}`}>
      <span className="dot-grid absolute -right-8 -top-8 -z-10 h-48 w-48" />
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {items.slice(0, 6).map((it, i) => {
          const tone = it.tone ?? "glass";
          return (
            <li
              key={`${it.label}-${i}`}
              className={`intro-card flex min-h-[7.5rem] flex-col justify-between overflow-hidden rounded-feature p-4 shadow-soft ${TILE[tone]} ${i === 0 ? "sm:col-span-2 sm:row-span-2 sm:min-h-[15.75rem] sm:p-6" : ""}`}
              style={{ "--d": `${220 + i * 60}ms` } as CSSProperties}
            >
              <span className={`grid place-items-center rounded-2xl ${i === 0 ? "h-14 w-14 sm:h-16 sm:w-16" : "h-11 w-11"} ${tone === "glass" ? "bg-mist text-blue" : "bg-white/15"}`}>
                <Icon name={it.icon} size={i === 0 ? 30 : 22} />
              </span>
              <span className={`block font-extrabold leading-tight ${i === 0 ? "text-[1.375rem] sm:text-[1.75rem]" : "text-base"}`}>{it.label}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Condition-guide cover: the body-system icon on a navy panel with rings (no stock photo). Decorative. */
export function GuideCover({ icon, title, text, className = "" }: { icon: string; title: string; text: string; className?: string }) {
  return (
    <div aria-hidden="true" className={`navy-band on-dark relative isolate grid aspect-[4/3] place-items-center overflow-hidden rounded-panel shadow-float ${className}`}>
      <span className="dot-grid absolute -left-10 -top-10 -z-[1] h-56 w-56 opacity-40" />
      <span className="absolute left-1/2 top-1/2 -z-[1] h-[78%] w-auto aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10" />
      <span className="absolute left-1/2 top-1/2 -z-[1] h-[54%] w-auto aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/15" />
      <span className="grid h-28 w-28 place-items-center rounded-[2rem] bg-white/10 text-aqua ring-1 ring-white/20 sm:h-32 sm:w-32">
        <Icon name={icon} size={64} />
      </span>
      <span className="absolute inset-x-4 bottom-4 flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/15">
        <span className="min-w-0 leading-tight">
          <span className="block font-extrabold text-white">{title}</span>
          <span className="block text-[0.9375rem] text-[#bfe3ee]">{text}</span>
        </span>
      </span>
    </div>
  );
}

/** Illustrated avatar: the fallback DoctorPortrait shows for records without a photo (e.g. added in the admin). */
export function DoctorAvatar({ doctor, size = 88, label }: { doctor: Pick<Doctor, "avatar" | "name">; size?: number; label?: string }) {
  const { skin, hair, hairStyle, coat } = doctor.avatar;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={label || `Illustration for ${doctor.name}`} className="shrink-0">
      <defs>
        <linearGradient id={`bg-${doctor.name.length}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e6f6fa" />
          <stop offset="1" stopColor="#bdeaf4" />
        </linearGradient>
      </defs>
      <rect width="100" height="100" rx="50" fill={`url(#bg-${doctor.name.length})`} />
      {hairStyle === "long" ? <path d="M27 44c0-18 10-27 23-27s23 9 23 27v30H27z" fill={hair} /> : null}
      <path d="M18 100c2-18 15-26 32-26s30 8 32 26z" fill={coat} stroke="#c6e3ec" />
      <path d="M43 74l7 12 7-12" fill="#176685" />
      <path d="M40 74l10 18 10-18" fill="none" stroke="#c6e3ec" />
      <path d="M33 84c0 6 4 9 8 9" fill="none" stroke="#053F5C" strokeWidth="2" strokeLinecap="round" />
      <circle cx="41" cy="94" r="2.5" fill="#053F5C" />
      <rect x="44" y="60" width="12" height="16" rx="5" fill={skin} />
      <ellipse cx="50" cy="46" rx="16" ry="18" fill={skin} />
      {hairStyle === "short" ? <path d="M34 44c-1-14 7-21 16-21s18 6 16 21c-3-7-8-10-16-10s-13 3-16 10z" fill={hair} /> : null}
      {hairStyle === "crop" ? <path d="M34 42c0-12 7-18 16-18s16 6 16 18c-4-5-9-7-16-7s-12 2-16 7z" fill={hair} /> : null}
      {hairStyle === "bun" ? (
        <>
          <circle cx="50" cy="22" r="7" fill={hair} />
          <path d="M34 46c-1-15 7-22 16-22s17 7 16 22c-2-8-7-12-16-12s-14 4-16 12z" fill={hair} />
        </>
      ) : null}
      {hairStyle === "long" ? <path d="M34 46c0-13 7-20 16-20s16 7 16 20c-4-7-9-10-16-10s-12 3-16 10z" fill={hair} /> : null}
      <circle cx="44" cy="48" r="1.8" fill="#053F5C" />
      <circle cx="56" cy="48" r="1.8" fill="#053F5C" />
      <path d="M45 55c3 2.5 7 2.5 10 0" fill="none" stroke="#9a5b3c" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Doctor portrait: the photo from doctorPhoto() (src/lib/doctors.ts), or the illustrated DoctorAvatar
 * when the record has no photo.
 * - shape "frame": fills its box (give it an aspect class, e.g. "aspect-[4/5]" or "aspect-square").
 * - shape "arch": like frame, in the portrait arch mask with a soft glow ring (give it "aspect-[4/5]").
 * - shape "circle": round thumbnail of `size` px (chips, compact cards, avatar stacks).
 * Alt text: the portraits are licensed stock models, so cards pass alt="" (the name sits next to it);
 * the profile page passes a sentence saying it is a stock photo.
 */
export function DoctorPortrait({
  doctor,
  alt = "",
  shape = "frame",
  size = 64,
  className = "",
  sizes = "(min-width: 1024px) 20rem, (min-width: 640px) 45vw, 100vw",
  preload = false,
  position = "50% 18%",
}: {
  doctor: Pick<Doctor, "id" | "name" | "avatar"> & { photo?: string; sample?: boolean };
  alt?: string;
  shape?: "frame" | "circle" | "arch";
  size?: number;
  className?: string;
  sizes?: string;
  preload?: boolean;
  /** object-position for the crop (portraits are 4:5 head-and-shoulders shots). */
  position?: string;
}) {
  const src = doctorPhoto(doctor);
  if (shape === "circle") {
    return (
      <span
        className={`relative inline-flex shrink-0 overflow-hidden rounded-full bg-mist ring-1 ring-line ${className}`}
        style={{ width: size, height: size }}
        aria-hidden={alt ? undefined : true}
      >
        {src ? (
          <Image src={src} alt={alt} width={size * 2} height={size * 2} sizes={`${size}px`} className="h-full w-full object-cover" style={{ objectPosition: position }} />
        ) : (
          <DoctorAvatar doctor={doctor} size={size} label={alt || undefined} />
        )}
      </span>
    );
  }
  const arch = shape === "arch";
  return (
    <div
      className={`media-zoom relative w-full overflow-hidden ${arch ? "mask-arch glow-ring bg-gradient-to-b from-glass to-mist" : "bg-mist"} ${className}`}
      aria-hidden={alt ? undefined : true}
    >
      {src ? (
        <Image src={src} alt={alt} fill sizes={sizes} preload={preload} className="object-cover" style={{ objectPosition: position }} />
      ) : (
        <span className="absolute inset-0 grid place-items-center">
          <span className="block w-[72%] max-w-56 [&>svg]:h-auto [&>svg]:w-full">
            <DoctorAvatar doctor={doctor} size={200} label={alt || undefined} />
          </span>
        </span>
      )}
    </div>
  );
}

/* ---------- Hero system ---------- */

export type HeroFact = { icon: string; label: string; value: ReactNode; tone?: "teal" | "er" | "ok" | "amber"; href?: string };
export type HeroVariant = "photo" | "directory" | "profile" | "form" | "slab" | "article";

/** Glass quick-fact chips (max 4): icon + small label + bold value. A fact with `href` is a 44px link. */
export function HeroFacts({ facts, className = "", layout = "wrap" }: { facts: HeroFact[]; className?: string; layout?: "wrap" | "stack" | "grid" }) {
  const list = facts.slice(0, 4);
  const grid = layout === "stack" ? "grid gap-2.5" : layout === "grid" ? "grid gap-2.5 sm:grid-cols-2" : "flex flex-wrap gap-2.5";
  return (
    <ul className={`${grid} ${className}`}>
      {list.map((f, i) => {
        const body = (
          <>
            <IconTile name={f.icon} size="sm" tone={f.tone ?? "teal"} />
            <span className="min-w-0 leading-tight">
              <span className="block text-[0.8125rem] font-bold uppercase tracking-[0.08em] text-muted">{f.label}</span>
              <span className="block text-base font-extrabold text-ink">{f.value}</span>
            </span>
            {f.href ? <Icon name="arrow" size={18} className="arrow-nudge ml-auto text-blue" /> : null}
          </>
        );
        const cls = "glass flex min-h-14 items-center gap-3 rounded-2xl py-2 pl-2 pr-4";
        return (
          <li key={`${f.label}-${i}`} className="intro-card min-w-0" style={{ "--d": `${200 + i * 60}ms` } as CSSProperties}>
            {f.href ? (
              <Link href={f.href} className={`group ${cls} transition-colors hover:border-blue`}>
                {body}
              </Link>
            ) : (
              <div className={cls}>{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Glass panel that overlaps the bottom of a `directory` hero (search / filter UIs).
 * Renders a labelled region when `label` is given. Place it right after <PageHero variant="directory">.
 */
export function HeroPanel({ children, label, className = "" }: { children: ReactNode; label?: string; className?: string }) {
  return (
    <div className="container-page relative z-10 -mt-16 md:-mt-20">
      <div role={label ? "region" : undefined} aria-label={label} className={`glass rounded-panel !shadow-float p-4 sm:p-6 md:p-7 ${className}`}>
        {children}
      </div>
    </div>
  );
}

/**
 * Inner-page hero (site-spec 3.6). Old call signatures keep working: without `variant` it is
 * "photo" when a photo is given, otherwise a plain text hero.
 * - photo: 7/5 split, shaped photo on the right with a docked badge.
 * - directory: title + lead left, HeroFacts right; leaves room for a following <HeroPanel>.
 * - profile: shaped media left (lg), eyebrow/h1/facts right; `mediaMobile` shows beside the eyebrow on phones.
 * - form: 5/7 split, `media` = the form card on the right (`children` = steps and alternatives on the left).
 * - slab: navy slab inside the container; `media` = map/photo card on the right.
 * - article: centred prose column; photo/media below as a wide figure (`caption`).
 * `titleText` (string) renders masked words with a one-shot rise and `accent` gradient words;
 * otherwise pass `title` as a ReactNode (use <Accent>). One h1 per page: this is it.
 */
export function PageHero({
  variant: variantProp,
  id = "page-hero-title",
  kicker,
  title,
  titleText,
  accent = 1,
  accentStyle = "mark",
  lead,
  breadcrumb,
  photo,
  photoBadge,
  photoShape = "tilt",
  photoPosition,
  media,
  mediaMobile,
  facts,
  actions,
  jump,
  jumpLabel,
  watermark,
  caption,
  overlap,
  er,
  fil = false,
  children,
}: {
  variant?: HeroVariant;
  id?: string;
  kicker: string;
  title?: ReactNode;
  titleText?: string;
  accent?: number;
  accentStyle?: AccentStyle;
  lead?: ReactNode;
  breadcrumb?: ReactNode;
  photo?: Photo;
  photoBadge?: PhotoBadge;
  photoShape?: FrameShape;
  photoPosition?: string;
  media?: ReactNode;
  mediaMobile?: ReactNode;
  facts?: HeroFact[];
  actions?: ReactNode;
  jump?: JumpLink[];
  jumpLabel?: string;
  watermark?: string;
  caption?: ReactNode;
  /** Directory variant: extra bottom padding so a <HeroPanel> can overlap (default true for an explicit "directory"). */
  overlap?: boolean;
  /** Emergency block (Call ER): rendered with no intro animation at all, so it is visible on first paint. */
  er?: ReactNode;
  fil?: boolean;
  children?: ReactNode;
}) {
  const variant: HeroVariant = variantProp ?? (photo ? "photo" : "directory");
  const reserve = overlap ?? variantProp === "directory";
  const small = variant === "profile" || variant === "article";
  const h1Class = `${small ? "display-md" : "display-lg"} max-w-[22ch] ${variant === "slab" ? "text-white" : "text-ink"} ${titleText ? "hero-words" : "intro-rise"}`;

  const heading = (
    <h1 id={id} className={h1Class}>
      {titleText ? <SplitWords text={titleText} accent={variant === "profile" ? 0 : accent} accentStyle={accentStyle} /> : title}
    </h1>
  );
  const eyebrow = (
    <EyebrowNum dark={variant === "slab"} className="intro-fade">
      {kicker}
    </EyebrowNum>
  );
  const leadNode = lead ? (
    <div className={`lead intro-fade ${variant === "slab" ? "!text-white/85" : ""} ${small ? "mt-4" : "mt-5"}`} style={{ "--d": "120ms" } as CSSProperties}>
      {typeof lead === "string" ? <p>{lead}</p> : lead}
    </div>
  ) : null;
  const actionsNode = actions ? (
    <div className="intro-fade mt-7 flex flex-wrap items-center gap-3" style={{ "--d": "200ms" } as CSSProperties}>
      {actions}
    </div>
  ) : null;
  // Call ER is never opacity-animated: the `er` slot sits outside every intro-* class.
  const extra =
    er || children ? (
      <>
        {er ? <div className="mt-7">{er}</div> : null}
        {children ? <div className="intro-fade mt-7" style={{ "--d": "220ms" } as CSSProperties}>{children}</div> : null}
      </>
    ) : null;

  const photoNode = photo ? (
    <MediaFrame
      photo={photo}
      shape={photoShape}
      aspect={variant === "article" ? "aspect-[16/10] md:aspect-[21/9]" : "aspect-[16/10] max-h-56 sm:max-h-80 lg:max-h-none lg:aspect-[4/3]"}
      sizes={variant === "article" ? "(min-width: 1248px) 74rem, 100vw" : "(min-width: 1248px) 30rem, (min-width: 1024px) 40vw, (min-width: 672px) 42rem, 100vw"}
      preload
      badge={photoBadge}
      decor={variant === "photo" ? ["dot", "grid"] : []}
      tilt={photoShape === "tilt"}
      caption={variant === "article" ? caption : undefined}
      position={photoPosition}
      className="intro-photo"
    />
  ) : null;
  const mediaNode = media ?? photoNode;

  const watermarkNode = watermark ? (
    // Right edge only (behind the media / facts column), faded toward the copy and the top, and
    // ending above the "On this page" bar that overlaps the hero's bottom edge. Large screens only.
    <span aria-hidden="true" className={`outline-word watermark-fade absolute right-0 -z-10 max-lg:hidden ${jump?.length ? "bottom-8" : "-bottom-[0.12em]"}`}>
      {watermark}
    </span>
  ) : null;

  const crumb = breadcrumb ? <div className="intro-fade mb-[clamp(1.25rem,3vw,2.25rem)]">{breadcrumb}</div> : null;

  let body: ReactNode;
  switch (variant) {
    case "photo":
      body = (
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="min-w-0 lg:col-span-7">
            {eyebrow}
            <div className="mt-4">{heading}</div>
            {leadNode}
            {facts?.length ? <HeroFacts facts={facts} className="mt-7" /> : null}
            {actionsNode}
            {extra}
          </div>
          {mediaNode ? <div className="min-w-0 lg:col-span-5">{mediaNode}</div> : null}
        </div>
      );
      break;
    case "directory":
      body = (
        <div className="grid items-end gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="min-w-0 lg:col-span-7">
            {eyebrow}
            <div className="mt-4">{heading}</div>
            {leadNode}
            {actionsNode}
            {extra}
          </div>
          {facts?.length || mediaNode ? (
            <div className="min-w-0 lg:col-span-5">
              {facts?.length ? <HeroFacts facts={facts} layout="grid" className={facts.length > 1 ? "lg:grid-cols-1 xl:grid-cols-2" : "sm:!grid-cols-1"} /> : null}
              {mediaNode ? <div className={facts?.length ? "mt-5" : ""}>{mediaNode}</div> : null}
            </div>
          ) : null}
        </div>
      );
      break;
    case "profile":
      body = (
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-14">
          {mediaNode ? <div className="hidden min-w-0 lg:col-span-5 lg:block">{mediaNode}</div> : null}
          <div className={`min-w-0 ${mediaNode ? "lg:col-span-7" : "lg:col-span-9"}`}>
            <div className="flex items-center gap-4">
              {mediaMobile ? <div className="shrink-0 lg:hidden">{mediaMobile}</div> : null}
              {eyebrow}
            </div>
            <div className="mt-4">{heading}</div>
            {leadNode}
            {extra}
            {facts?.length ? (
              <div className="intro-fade mt-7" style={{ "--d": "220ms" } as CSSProperties}>
                <KeyFacts items={facts.map((f) => ({ icon: f.icon, label: f.label, value: f.value, href: f.href }))} cols={2} phoneCols={2} tone="glass" />
              </div>
            ) : null}
            {actionsNode}
          </div>
        </div>
      );
      break;
    case "form":
      body = (
        <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="min-w-0 lg:col-span-5 lg:pt-4">
            {eyebrow}
            <div className="mt-4">{heading}</div>
            {leadNode}
            {facts?.length ? <HeroFacts facts={facts} layout="stack" className="mt-7" /> : null}
            {actionsNode}
            {extra}
          </div>
          {mediaNode ? <div className="min-w-0 lg:col-span-7">{mediaNode}</div> : null}
        </div>
      );
      break;
    case "slab":
      body = (
        <div className="navy-band on-dark overflow-hidden rounded-panel px-5 py-10 shadow-float sm:px-8 md:px-12 md:py-14">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="min-w-0 lg:col-span-7">
              {eyebrow}
              <div className="mt-4">{heading}</div>
              {leadNode}
              {facts?.length ? (
                <ul className="mt-7 grid gap-2.5 sm:grid-cols-2">
                  {facts.slice(0, 4).map((f) => (
                    <li key={f.label} className="glass-dark flex min-h-14 items-center gap-3 rounded-2xl py-2 pl-2 pr-4">
                      <IconTile name={f.icon} size="sm" tone="dark" />
                      <span className="min-w-0 leading-tight">
                        <span className="block text-[0.8125rem] font-bold uppercase tracking-[0.08em] text-[#bfe3ee]">{f.label}</span>
                        <span className="block text-base font-extrabold text-white">{f.value}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}
              {actionsNode}
              {extra}
            </div>
            {mediaNode ? <div className="min-w-0 lg:col-span-5">{mediaNode}</div> : null}
          </div>
        </div>
      );
      break;
    case "article":
      body = (
        <>
          <div className="mx-auto max-w-[46rem]">
            {eyebrow}
            <div className="mt-4">{heading}</div>
            {leadNode}
            {actionsNode}
            {extra}
          </div>
          {mediaNode ? <div className="mx-auto mt-10 max-w-[74rem] md:mt-14">{mediaNode}</div> : null}
        </>
      );
      break;
  }

  return (
    <>
      <section aria-labelledby={id} className="bg-mesh grain relative overflow-clip border-b border-line">
        {variant === "photo" || variant === "directory" ? <span aria-hidden="true" className="dot-grid absolute -left-10 top-24 -z-10 hidden h-64 w-64 lg:block" /> : null}
        {watermarkNode}
        <div
          className={`container-page relative ${breadcrumb ? "pt-[clamp(1.25rem,3vw,2rem)]" : "pt-[clamp(2.5rem,6vw,4.5rem)]"} ${
            reserve ? "pb-28 md:pb-32" : variant === "slab" ? "pb-[clamp(2.5rem,5vw,4rem)]" : "pb-[clamp(3rem,6vw,5rem)]"
          }`}
        >
          {crumb}
          {body}
        </div>
      </section>
      {jump?.length ? <JumpNav links={jump} label={jumpLabel ?? (fil ? "Sa pahinang ito" : "On this page")} className="-mt-7 mb-2" /> : null}
    </>
  );
}

/* ---------- Sections and headings ---------- */

export type SectionTone = "plain" | "surface" | "cloud" | "soft" | "mist" | "navy";
const TONE: Record<SectionTone, string> = {
  plain: "",
  surface: "bg-surface",
  cloud: "bg-cloud",
  soft: "surface-soft",
  mist: "bg-mist",
  navy: "navy-band on-dark",
};

/**
 * Page section: <section id aria-labelledby> with a tone, padding, container and (optionally) a
 * SectionTitle head. The h2 id is `${id}-title`. Without `title`, pass `label` (aria-label).
 * tone "navy" = navy-band (white text; at most one per page besides the CtaSlab).
 */
export function Section({
  id,
  tone = "plain",
  pad = "md",
  width = "page",
  index,
  kicker,
  title,
  accent = 1,
  accentStyle = "mark",
  lead,
  actions,
  headLayout = "stack",
  headAlign = "left",
  headSize = "md",
  watermark,
  label,
  className = "",
  children,
}: {
  id: string;
  tone?: SectionTone;
  pad?: "md" | "sm" | "none";
  width?: "page" | "wide" | "prose";
  index?: string;
  kicker?: string;
  title?: string;
  accent?: number;
  accentStyle?: AccentStyle;
  lead?: ReactNode;
  actions?: ReactNode;
  headLayout?: "stack" | "split";
  headAlign?: "left" | "center";
  headSize?: "sm" | "md" | "lg";
  watermark?: string;
  label?: string;
  className?: string;
  children?: ReactNode;
}) {
  const navy = tone === "navy";
  const container = width === "wide" ? "container-wide" : width === "prose" ? "container-prose" : "container-page";
  const padClass = pad === "md" ? "section-pad" : pad === "sm" ? "section-pad-sm" : "";
  const titleId = `${id}-title`;
  return (
    <section
      id={id}
      aria-labelledby={title ? titleId : undefined}
      aria-label={title ? undefined : label}
      className={`relative scroll-mt-28 overflow-x-clip lg:scroll-mt-40 ${TONE[tone]} ${padClass} ${className}`}
    >
      {watermark ? (
        <span aria-hidden="true" className={`outline-word watermark-fade-down absolute -z-10 ${headAlign === "center" ? "left-1/2 top-6 -translate-x-1/2" : "right-0 top-4"} max-lg:hidden`}>
          {watermark}
        </span>
      ) : null}
      <div className={`${container} relative`}>
        {title ? (
          <SectionTitle
            id={titleId}
            index={index}
            kicker={kicker ?? ""}
            title={title}
            accent={accent}
            accentStyle={accentStyle}
            lead={lead}
            actions={actions}
            dark={navy}
            align={headAlign}
            size={headSize}
            layout={headLayout}
          />
        ) : null}
        {children ? <div className={title ? "mt-[clamp(2.5rem,4vw,4rem)]" : ""}>{children}</div> : null}
      </div>
    </section>
  );
}

/* ---------- Bento ---------- */

/** 12-col (lg) / 6-col (md) / 1-col (phones; 2 with phoneCols={2}) grid for BentoItems. */
export function Bento({ children, cols = 12, dense = false, phoneCols = 1, as = "div", className = "" }: { children: ReactNode; cols?: 12 | 6; dense?: boolean; phoneCols?: 1 | 2; as?: "ul" | "div"; className?: string }) {
  const Tag = as;
  return (
    <Tag className={`grid gap-4 md:grid-cols-6 lg:gap-5 ${phoneCols === 2 ? "grid-cols-2" : "grid-cols-1"} ${cols === 12 ? "lg:grid-cols-12" : "lg:grid-cols-6"} ${dense ? "grid-flow-dense" : ""} ${className}`}>
      {children}
    </Tag>
  );
}

const LG_SPAN = { 2: "lg:col-span-2", 3: "lg:col-span-3", 4: "lg:col-span-4", 5: "lg:col-span-5", 6: "lg:col-span-6", 7: "lg:col-span-7", 8: "lg:col-span-8", 9: "lg:col-span-9", 12: "lg:col-span-12" } as const;
const MD_SPAN = { 2: "md:col-span-2", 3: "md:col-span-3", 4: "md:col-span-4", 6: "md:col-span-6" } as const;
export type BentoTone = "surface" | "mist" | "navy" | "teal" | "amber" | "photo" | "glass" | "none";
const BENTO_TONE: Record<BentoTone, string> = {
  surface: "bg-surface border border-line shadow-soft",
  mist: "bg-mist border border-line",
  navy: "navy-band on-dark shadow-lift",
  teal: "surface-teal on-dark shadow-lift",
  amber: "bg-amber-soft border border-amber/35",
  photo: "overflow-hidden bg-mist",
  glass: "glass",
  none: "",
};

/** A Bento cell. `span.lg` 2–12 of 12, `span.md` 2/3/4/6 of 6, `span.base` 1|2 (only with phoneCols={2}); `rows` 2 = tall. */
export function BentoItem({
  span = {},
  rows = 1,
  tone = "surface",
  as = "div",
  pad = true,
  revealIndex,
  id,
  className = "",
  children,
}: {
  span?: { lg?: keyof typeof LG_SPAN; md?: keyof typeof MD_SPAN; base?: 1 | 2 };
  rows?: 1 | 2;
  tone?: BentoTone;
  as?: "li" | "div" | "article" | "section";
  pad?: boolean;
  revealIndex?: number;
  id?: string;
  className?: string;
  children: ReactNode;
}) {
  const Tag = as;
  const lg = span.lg ?? 4;
  const md = span.md ?? (lg >= 7 ? 6 : 3);
  const base = span.base === 1 ? "col-span-1" : "col-span-full";
  const r = reveal(revealIndex);
  return (
    <Tag
      id={id}
      className={`relative min-w-0 rounded-feature ${base} ${MD_SPAN[md]} ${LG_SPAN[lg]} ${rows === 2 ? "lg:row-span-2" : ""} ${BENTO_TONE[tone]} ${pad && tone !== "photo" ? "p-6 md:p-7" : ""} ${r.className} ${className}`}
      style={r.style}
    >
      {children}
    </Tag>
  );
}

/* ---------- Cards ---------- */

export type CardTone = "surface" | "mist" | "navy" | "teal" | "amber";
const CARD_TONE: Record<CardTone, string> = {
  surface: "bg-surface border border-line",
  mist: "bg-mist border border-line",
  navy: "navy-band on-dark border border-white/10",
  teal: "surface-teal on-dark border border-white/10",
  amber: "bg-amber-soft border border-amber/35",
};

/**
 * Feature card: icon tile or big outline index, title-card heading, body, optional footer/CTA.
 * With `href` the title link stretches over the whole card (one tab stop); secondary links in
 * `footer` need `relative z-[1]`. Hover/focus: lift, sky border, icon tile fills, arrow nudges.
 */
export function FeatureCard({
  title,
  headingLevel = 3,
  icon,
  iconTone = "teal",
  index,
  eyebrow,
  children,
  href,
  cta,
  external = false,
  fil = false,
  photo,
  photoShape = "top",
  photoSizes = "(min-width: 1024px) 26rem, (min-width: 768px) 45vw, 100vw",
  tone = "surface",
  size = "md",
  tilt = false,
  footer,
  id,
  className = "",
  revealIndex,
}: {
  title: string;
  headingLevel?: 2 | 3 | 4;
  icon?: string;
  iconTone?: IconTone;
  index?: string;
  eyebrow?: ReactNode;
  children?: ReactNode;
  href?: string;
  cta?: string;
  external?: boolean;
  fil?: boolean;
  photo?: Photo;
  photoShape?: "top" | "side";
  photoSizes?: string;
  tone?: CardTone;
  size?: "md" | "lg";
  tilt?: boolean;
  footer?: ReactNode;
  id?: string;
  className?: string;
  revealIndex?: number;
}) {
  const H = `h${headingLevel}` as "h2" | "h3" | "h4";
  const dark = tone === "navy" || tone === "teal";
  const r = reveal(revealIndex);
  const side = photo && photoShape === "side";
  const titleInner = href ? (
    external ? (
      <a href={href} target="_blank" rel="noopener noreferrer" className="stretched-link focus-visible:outline-offset-4">
        {title}
        <span className="sr-only"> {fil ? NEW_TAB.fil : NEW_TAB.en}</span>
      </a>
    ) : (
      <Link href={href} className="stretched-link focus-visible:outline-offset-4">
        {title}
      </Link>
    )
  ) : (
    title
  );
  const tileTone: IconTone = dark && iconTone === "teal" ? "dark" : iconTone;

  const card = (
    <article
      id={id}
      className={`ds-card lift group relative flex h-full min-w-0 overflow-hidden rounded-feature shadow-soft ${side ? "flex-col md:flex-row" : "flex-col"} ${CARD_TONE[tone]} ${r.className} ${tilt ? "" : className}`}
      style={r.style}
    >
      {photo ? (
        <div className={`media-zoom relative shrink-0 bg-mist ${side ? "aspect-[16/10] md:aspect-auto md:w-[40%]" : "aspect-[16/10]"}`}>
          <Image src={photo.src} alt="" fill sizes={photoSizes} className="object-cover" />
        </div>
      ) : null}
      <div className={`flex min-w-0 flex-1 flex-col ${size === "lg" ? "p-7 md:p-9" : "p-6 md:p-7"}`}>
        {icon || index ? (
          <div className="flex items-start justify-between gap-4">
            {icon ? <IconTile name={icon} size={size === "lg" ? "lg" : "md"} tone={tileTone} /> : <span />}
            {index ? (
              <span aria-hidden="true" className="outline-num -mr-1 -mt-1 text-[clamp(3rem,5vw,4.5rem)]">
                {index}
              </span>
            ) : null}
          </div>
        ) : null}
        {eyebrow ? <div className={`${icon || index ? "mt-5" : ""} text-[0.9375rem] font-bold ${dark ? "text-aqua" : "text-blue"}`}>{eyebrow}</div> : null}
        <H className={`${size === "lg" ? "title-card md:text-[2rem]" : "title-card"} ${icon || index || eyebrow ? "mt-3" : ""} ${dark ? "text-white" : "text-ink"} [overflow-wrap:anywhere]`}>{titleInner}</H>
        {children ? <div className={`mt-3 text-base leading-relaxed ${dark ? "text-white/85" : "text-muted"} [&_a]:relative [&_a]:z-[1]`}>{children}</div> : null}
        {footer || (href && cta) ? (
          <div className="mt-auto flex flex-wrap items-center gap-3 pt-6 [&_a]:relative [&_a]:z-[1] [&_button]:relative [&_button]:z-[1]">
            {footer}
            {href && cta ? (
              <span aria-hidden="true" className={`inline-flex items-center gap-2 font-bold ${dark ? "text-aqua" : "text-blue"}`}>
                {cta}
                <Icon name={external ? "arrow-up-right" : "arrow"} size={18} className="arrow-nudge" />
              </span>
            ) : null}
          </div>
        ) : null}
      </div>
    </article>
  );
  return tilt ? (
    <PointerTilt rest={false} max={3} className={`h-full ${className}`}>
      {card}
    </PointerTilt>
  ) : (
    card
  );
}

/**
 * Horizontal row card (openings, search results, phone directory): icon tile / media, title + meta,
 * round arrow. With `href` the whole row is one link (stretched); `action` renders a separate
 * control on the right instead of the arrow (e.g. a Call button, kept above the stretched link).
 */
export function ListRow({
  title,
  href,
  external = false,
  fil = false,
  icon,
  iconTone = "teal",
  media,
  meta,
  children,
  action,
  headingLevel = 3,
  className = "",
  revealIndex,
}: {
  title: ReactNode;
  href?: string;
  external?: boolean;
  fil?: boolean;
  icon?: string;
  iconTone?: IconTone;
  media?: ReactNode;
  meta?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  headingLevel?: 2 | 3 | 4;
  className?: string;
  revealIndex?: number;
}) {
  const H = `h${headingLevel}` as "h2" | "h3" | "h4";
  const r = reveal(revealIndex);
  const link = href ? (
    external ? (
      <a href={href} target="_blank" rel="noopener noreferrer" className="stretched-link">
        {title}
        <span className="sr-only"> {fil ? NEW_TAB.fil : NEW_TAB.en}</span>
      </a>
    ) : (
      <Link href={href} className="stretched-link">
        {title}
      </Link>
    )
  ) : (
    title
  );
  return (
    <div className={`ds-card lift group relative flex min-h-[4.5rem] items-center gap-4 rounded-2xl border border-line bg-surface p-3 pr-4 shadow-soft sm:p-4 ${r.className} ${className}`} style={r.style}>
      {media ?? (icon ? <IconTile name={icon} tone={iconTone} /> : null)}
      <div className="min-w-0 flex-1">
        <H className="text-[1.0625rem] font-extrabold leading-snug text-ink [overflow-wrap:anywhere] group-hover:text-blue">{link}</H>
        {meta ? <div className="mt-0.5 text-[0.9375rem] leading-snug text-muted">{meta}</div> : null}
        {children ? <div className="mt-1.5 text-[0.9375rem] leading-snug text-muted">{children}</div> : null}
      </div>
      {action ? (
        <div className="relative z-[1] shrink-0">{action}</div>
      ) : href ? (
        <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-mist text-blue transition-colors group-hover:bg-action group-hover:text-white">
          <Icon name={external ? "arrow-up-right" : "arrow"} size={18} className="arrow-nudge" />
        </span>
      ) : null}
    </div>
  );
}

/** One labelled info row (icon + label + value), e.g. hours, address, phone lines inside cards and asides. */
export function InfoRow({ icon, label, children, tone = "teal", className = "" }: { icon: string; label: ReactNode; children: ReactNode; tone?: IconTone; className?: string }) {
  return (
    <div className={`flex items-start gap-3 ${className}`}>
      <IconTile name={icon} size="sm" tone={tone} />
      <div className="min-w-0 pt-0.5">
        <div className="text-[0.8125rem] font-bold uppercase tracking-[0.08em] text-muted">{label}</div>
        <div className="font-semibold leading-snug text-ink [overflow-wrap:anywhere]">{children}</div>
      </div>
    </div>
  );
}

/* ---------- Stats ---------- */

/**
 * Stat tile. Numbers use SlotNumber (the real value is server-rendered, so it never shows 0
 * without JS, in print or with reduced motion); strings render as is.
 * tone: surface (card) | navy | teal | bare (no box, light) | bare-dark (no box, inside a navy StatGrid).
 */
export function StatTile({
  value,
  suffix,
  label,
  icon,
  tone = "surface",
  source,
  revealDelayMs = 0,
  className = "",
}: {
  value: number | string;
  suffix?: string;
  label: string;
  icon?: string;
  tone?: "surface" | "navy" | "teal" | "bare" | "bare-dark";
  source?: { label: string; href: string; fil?: boolean };
  revealDelayMs?: number;
  className?: string;
}) {
  const dark = tone === "navy" || tone === "teal" || tone === "bare-dark";
  const box =
    tone === "surface"
      ? "rounded-feature border border-line bg-surface p-6 shadow-soft md:p-7"
      : tone === "navy"
        ? "navy-band on-dark rounded-feature p-6 shadow-lift md:p-7"
        : tone === "teal"
          ? "surface-teal on-dark rounded-feature p-6 shadow-lift md:p-7"
          : "p-5 md:p-6";
  return (
    <div className={`reveal flex min-w-0 flex-col gap-4 ${box} ${className}`} style={{ "--reveal-delay": `${revealDelayMs}ms` } as CSSProperties}>
      {icon ? <IconTile name={icon} size="sm" tone={dark ? "dark" : "teal"} /> : null}
      <div>
        <div className={`stat-value ${dark ? "text-white" : "text-ink"}`}>
          {typeof value === "number" ? <SlotNumber value={value} suffix={suffix} delayMs={revealDelayMs} /> : (
            <>
              {value}
              {suffix}
            </>
          )}
        </div>
        <div className={`mt-2 text-base font-semibold leading-snug ${dark ? "text-white" : "text-ink"}`}>{label}</div>
        {source ? (
          <a
            href={source.href}
            target="_blank"
            rel="noopener noreferrer"
            className={`mt-2 inline-flex min-h-11 items-center gap-1.5 text-[0.9375rem] font-semibold ${LINK_HOVER} ${dark ? "text-aqua" : "text-blue"}`}
          >
            {source.label}
            <Icon name="external" size={14} className="shrink-0" />
            <span className="sr-only"> {source.fil ? NEW_TAB.fil : NEW_TAB.en}</span>
          </a>
        ) : null}
      </div>
    </div>
  );
}

/** Grid for StatTiles: 2 cols on phones, 4 from lg. tone navy/teal = one band with hairline dividers (use StatTile tone="bare-dark"). */
export function StatGrid({ children, tone = "plain", cols = 4, className = "" }: { children: ReactNode; tone?: "plain" | "navy" | "teal"; cols?: 2 | 3 | 4; className?: string }) {
  const lg = cols === 2 ? "lg:grid-cols-2" : cols === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4";
  if (tone === "plain") return <div className={`grid grid-cols-2 gap-3 md:gap-4 ${lg} ${className}`}>{children}</div>;
  return (
    <div className={`${tone === "navy" ? "navy-band" : "surface-teal grain"} on-dark overflow-hidden rounded-panel shadow-lift ${className}`}>
      <div className={`stat-grid-divided grid grid-cols-2 ${lg}`}>{children}</div>
    </div>
  );
}

/* ---------- Steps ---------- */

export type StepItem = { title: string; body?: ReactNode; icon?: string; meta?: ReactNode };

/**
 * Numbered steps.
 * - rail (default): vertical list, big numbers on a rail that fills as the visitor scrolls.
 * - cards: numbered cards in a row with a connector line (lg); the rail on phones.
 * - timeline: dated row on lg (meta above each title), vertical rail on phones.
 * Semantics: an <ol> (or <ul> with ordered={false}); the visible numbers are aria-hidden.
 */
export function Steps({
  items,
  variant = "rail",
  start = 1,
  headingLevel = 3,
  ordered = true,
  tone = "light",
  className = "",
}: {
  items: StepItem[];
  variant?: "rail" | "cards" | "timeline";
  start?: number;
  headingLevel?: 3 | 4;
  ordered?: boolean;
  tone?: "light" | "navy";
  className?: string;
}) {
  const H = `h${headingLevel}` as "h3" | "h4";
  const List = ordered ? "ol" : "ul";
  const dark = tone === "navy";
  const row = variant !== "rail";
  const n = items.length;
  const num = (i: number) => String(start + i).padStart(2, "0");
  const textMain = dark ? "text-white" : "text-ink";
  const textSoft = dark ? "text-white/85" : "text-muted";
  const metaCls = `text-[0.9375rem] font-bold ${dark ? "text-aqua" : "text-blue"}`;

  return (
    <div className={`rail-scope relative ${dark ? "on-dark" : ""} ${className}`}>
      {/* Vertical rail: always on phones; the only rail for the rail variant. */}
      <span aria-hidden="true" className={`rail bottom-6 left-[1.6875rem] top-6 w-0.5 ${row ? "lg:hidden" : ""}`}>
        <span className="rail-fill" />
      </span>
      {row ? (
        <span aria-hidden="true" className="rail rail--x left-[calc(100%/var(--steps-n)/2)] right-[calc(100%/var(--steps-n)/2)] top-[1.6875rem] hidden h-0.5 lg:block" style={{ "--steps-n": n } as CSSProperties}>
          <span className="rail-fill" />
        </span>
      ) : null}
      <List
        start={ordered && start !== 1 ? start : undefined}
        role="list"
        className={`relative grid gap-6 ${row ? "lg:grid-cols-[repeat(var(--steps-n),minmax(0,1fr))] lg:gap-5" : "gap-8"}`}
        style={{ "--steps-n": n } as CSSProperties}
      >
        {items.map((s, i) => (
          <li
            key={`${s.title}-${i}`}
            className={`reveal pop relative grid grid-cols-[3.375rem_minmax(0,1fr)] items-start gap-4 ${row ? "lg:flex lg:flex-col lg:items-center lg:text-center" : ""}`}
            style={{ "--reveal-delay": `${Math.min(i * 80, 320)}ms` } as CSSProperties}
          >
            <span
              aria-hidden="true"
              className={`relative z-[1] grid h-[3.375rem] w-[3.375rem] place-items-center rounded-full text-lg font-extrabold tabular-nums shadow-soft ${
                dark ? "bg-[#053f5c] text-amber ring-2 ring-white/25" : "bg-surface text-blue ring-2 ring-sky/40"
              }`}
            >
              {s.icon ? <Icon name={s.icon} size={22} /> : num(i)}
            </span>
            <div
              className={`min-w-0 ${
                variant === "cards"
                  ? `rounded-feature p-5 lg:mt-2 lg:w-full lg:flex-1 lg:p-6 ${dark ? "glass-dark" : "border border-line bg-surface shadow-soft"}`
                  : "pt-2 lg:pt-0"
              } ${variant === "timeline" ? "lg:mt-3" : ""}`}
            >
              {s.meta ? <div className={`${metaCls} ${variant === "timeline" ? "" : "mb-1"}`}>{s.meta}</div> : null}
              {s.icon ? <div className={`text-[0.8125rem] font-bold uppercase tracking-[0.1em] ${dark ? "text-amber" : "text-blue"}`} aria-hidden="true">{num(i)}</div> : null}
              <H className={`title-sm text-balance ${textMain}`}>{s.title}</H>
              {s.body ? <div className={`mt-2 text-base leading-relaxed ${textSoft}`}>{s.body}</div> : null}
            </div>
          </li>
        ))}
      </List>
    </div>
  );
}

/* ---------- Facts, callouts, CTA, empty ---------- */

/** <dl> of small fact tiles (profile heroes, "at a glance" asides). */
export function KeyFacts({
  items,
  cols = 2,
  phoneCols = 1,
  tone = "card",
  className = "",
}: {
  items: { icon: string; label: string; value: ReactNode; href?: string }[];
  cols?: 1 | 2 | 4;
  /** 2 = two columns on phones too (icon tiles hide below 640px so values keep their room). */
  phoneCols?: 1 | 2;
  tone?: "glass" | "card" | "plain";
  className?: string;
}) {
  const grid = cols === 4 ? "sm:grid-cols-2 lg:grid-cols-4" : cols === 2 ? "sm:grid-cols-2" : "";
  const two = phoneCols === 2 && cols !== 1;
  const tile = tone === "glass" ? "glass rounded-2xl" : tone === "card" ? "rounded-2xl border border-line bg-surface shadow-soft" : "";
  return (
    <dl className={`grid gap-2.5 ${two ? "grid-cols-2" : ""} ${grid} ${className}`}>
      {items.map((f) => (
        <div key={f.label} className={`flex min-h-16 min-w-0 items-center gap-3 p-3 ${two ? "max-sm:px-3.5" : ""} pr-4 ${tile}`}>
          <IconTile name={f.icon} size="sm" className={two ? "max-sm:hidden" : ""} />
          <div className="flex min-w-0 flex-col">
            <dt className="text-[0.8125rem] font-bold uppercase tracking-[0.08em] text-muted">{f.label}</dt>
            <dd className="font-extrabold leading-snug text-ink [overflow-wrap:anywhere]">
              {f.href ? (
                <Link href={f.href} className={`group inline-flex min-h-11 items-center gap-1 text-blue ${LINK_HOVER}`}>
                  {f.value}
                  <Icon name="arrow" size={15} className="arrow-nudge shrink-0" />
                </Link>
              ) : (
                f.value
              )}
            </dd>
          </div>
        </div>
      ))}
    </dl>
  );
}

export type CalloutTone = "info" | "er" | "ok" | "sample" | "amber";
const CALLOUT: Record<Exclude<CalloutTone, "sample">, { box: string; icon: string; tile: IconTone; title: string }> = {
  info: { box: "bg-mist border border-line", icon: "info", tile: "teal", title: "text-ink" },
  er: { box: "bg-er-soft border-[1.5px] border-er-text", icon: "alert", tile: "er", title: "text-er-text" },
  ok: { box: "bg-mint-soft border border-line", icon: "check", tile: "ok", title: "text-ok" },
  amber: { box: "bg-amber-soft border border-amber/35", icon: "info", tile: "amber", title: "text-ink" },
};

/**
 * Callout box. tone "er": er-soft with an er-text border and alert icon (never animated).
 * tone "sample": the page's ONE discreet sample note (one line, info icon, muted text).
 */
export function Callout({
  tone,
  icon,
  title,
  children,
  action,
  size = "md",
  role = "note",
  className = "",
}: {
  tone: CalloutTone;
  icon?: string;
  title?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  size?: "sm" | "md";
  role?: "note" | "alert" | "status";
  className?: string;
}) {
  if (tone === "sample") {
    return (
      <p role={role === "note" ? undefined : role} className={`flex items-start gap-2 text-[0.9375rem] leading-snug text-muted ${className}`}>
        <Icon name={icon ?? "info"} size={18} className="mt-0.5 shrink-0 text-blue" />
        <span>{children ?? title}</span>
      </p>
    );
  }
  const t = CALLOUT[tone];
  return (
    <div role={role} className={`flex flex-col gap-4 rounded-2xl sm:flex-row sm:items-center ${size === "sm" ? "p-4" : "p-5 md:p-6"} ${t.box} ${className}`}>
      <div className="flex min-w-0 flex-1 items-start gap-4">
        <IconTile name={icon ?? t.icon} size={size === "sm" ? "sm" : "md"} tone={t.tile} />
        <div className="min-w-0 pt-0.5">
          {title ? <p className={`font-extrabold leading-snug ${t.title} ${size === "sm" ? "text-base" : "text-[1.0625rem]"}`}>{title}</p> : null}
          {children ? <div className={`${title ? "mt-1" : ""} text-base leading-relaxed text-ink`}>{children}</div> : null}
        </div>
      </div>
      {/* Phones: actions go full width and may wrap their label, so a long "Call ER 0917 …" never pokes out of the box. */}
      {action ? <div className="flex shrink-0 flex-wrap gap-3 max-sm:*:w-full max-sm:*:whitespace-normal max-sm:*:text-center sm:pl-2">{action}</div> : null}
    </div>
  );
}

/**
 * Closing navy slab (every page ends with one, before the footer). h2 at the lg size, white text,
 * grain + glow; `aside` = e.g. a CopyNumber or small photo on the right.
 */
export function CtaSlab({
  id,
  kicker,
  index,
  title,
  accent = 1,
  accentStyle = "mark",
  lead,
  actions,
  aside,
  tone = "navy",
  watermark,
  className = "",
}: {
  id: string;
  kicker?: string;
  index?: string;
  title: string;
  accent?: number;
  accentStyle?: AccentStyle;
  lead?: ReactNode;
  actions: ReactNode;
  aside?: ReactNode;
  tone?: "navy" | "teal";
  watermark?: string;
  className?: string;
}) {
  const titleId = `${id}-title`;
  return (
    <section id={id} aria-labelledby={titleId} className={`section-pad-sm ${className}`}>
      <div className="container-page">
        <div className={`${tone === "navy" ? "navy-band" : "surface-teal grain"} on-dark relative overflow-hidden rounded-panel px-6 py-12 shadow-float sm:px-10 md:px-14 md:py-16`}>
          {watermark ? (
            <span aria-hidden="true" className="outline-word watermark-fade absolute -bottom-[0.15em] right-[-0.04em] -z-[1] max-lg:hidden">
              {watermark}
            </span>
          ) : null}
          <span aria-hidden="true" className="dot-grid absolute -left-10 -top-10 -z-[1] h-56 w-56 opacity-40" />
          <div className={`relative grid items-center gap-10 ${aside ? "lg:grid-cols-12" : ""}`}>
            <div className={aside ? "min-w-0 lg:col-span-7" : "min-w-0 max-w-3xl"}>
              <SectionTitle id={titleId} index={index} kicker={kicker ?? ""} title={title} accent={accent} accentStyle={accentStyle} lead={lead} dark size="lg" />
              <div className="mt-8 flex flex-wrap items-center gap-3">{actions}</div>
            </div>
            {aside ? <div className="min-w-0 lg:col-span-5">{aside}</div> : null}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Empty / no-results state: centred glass card with an xl icon on a dot grid, up to two actions, optional chips. */
export function EmptyState({
  icon,
  title,
  body,
  actions,
  chips,
  headingLevel = 2,
  className = "",
}: {
  icon: string;
  title: string;
  body?: ReactNode;
  actions?: ReactNode;
  chips?: ReactNode;
  headingLevel?: 2 | 3;
  className?: string;
}) {
  const H = `h${headingLevel}` as "h2" | "h3";
  return (
    <div className={`glass mx-auto flex max-w-2xl flex-col items-center rounded-panel px-6 py-10 text-center md:px-10 md:py-12 ${className}`}>
      <div className="relative">
        <span aria-hidden="true" className="dot-grid absolute -inset-10 -z-[1]" />
        <IconTile name={icon} size="xl" />
      </div>
      <H className="title-card mt-6 text-ink">{title}</H>
      {body ? <div className="mt-3 max-w-[52ch] text-base leading-relaxed text-muted">{body}</div> : null}
      {actions ? <div className="mt-7 flex flex-wrap justify-center gap-3">{actions}</div> : null}
      {chips ? <div className="mt-6 flex flex-wrap justify-center gap-2">{chips}</div> : null}
    </div>
  );
}
