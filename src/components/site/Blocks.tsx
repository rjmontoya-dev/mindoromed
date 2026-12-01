import Image from "next/image";
import type { ReactNode } from "react";
import { Icon } from "./Icon";
import type { Photo } from "@/lib/media";
import type { Doctor } from "@/lib/types";

export function SectionHeading({ kicker, title, lead, align = "left", dark = false, id }: { kicker: string; title: ReactNode; lead?: ReactNode; align?: "left" | "center"; dark?: boolean; id?: string }) {
  return (
    <div className={`reveal max-w-2xl ${align === "center" ? "mx-auto text-center" : ""}`}>
      {/* On navy bands the eyebrow uses palette aqua (8:1 on navy); palette teal is too low for small text there. */}
      <p className={`eyebrow ${dark ? "!text-aqua" : ""}`}>
        <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${dark ? "bg-aqua" : "bg-blue"}`} />
        {kicker}
      </p>
      <h2 id={id} className={`mt-3 text-[clamp(1.875rem,3.6vw,2.75rem)] font-extrabold leading-[1.1] tracking-[-0.03em] ${dark ? "text-white" : "text-ink"}`}>{title}</h2>
      {lead ? <p className={`mt-4 max-w-[62ch] text-lg leading-relaxed ${align === "center" ? "mx-auto" : ""} ${dark ? "text-white/85" : "text-muted"}`}>{lead}</p> : null}
    </div>
  );
}

/** Small white card that floats over the corner of a hero photo (text never sits on the photo itself). */
export type PhotoBadge = { icon: string; title: ReactNode; text?: ReactNode };

/**
 * Light, airy banner at the top of inner pages (light and dark).
 * Optional `photo` (from src/lib/media.ts) shows at the right on large screens and below the text
 * on phones, in a rounded frame with a soft aqua circle behind it. `photoBadge` adds a small
 * floating info card over the photo's lower corner.
 */
export function PageHero({ kicker, title, lead, children, photo, photoBadge }: { kicker: string; title: ReactNode; lead?: ReactNode; children?: ReactNode; photo?: Photo; photoBadge?: PhotoBadge }) {
  return (
    <section aria-labelledby="page-hero-title" className="relative isolate overflow-hidden border-b border-line bg-gradient-to-b from-mist to-cloud">
      {/* Static soft shapes. bg-glass is a theme token, so ink/muted text keeps AA contrast if it overlaps. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <span className="absolute -right-40 -top-48 h-[34rem] w-[34rem] rounded-full bg-glass/50" />
        <span className="absolute -left-24 bottom-[-9rem] h-64 w-64 rounded-full bg-glass/30" />
      </div>
      <div className={`container-page relative ${photo ? "grid items-center gap-10 pb-16 pt-12 md:pb-20 md:pt-16 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14 lg:py-20" : "py-14 md:py-20"}`}>
        <div className="min-w-0">
          <p className="eyebrow">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-blue" /> {kicker}
          </p>
          <h1 id="page-hero-title" className={`mt-4 max-w-3xl font-extrabold leading-[1.08] tracking-[-0.03em] text-ink ${photo ? "text-[clamp(2.1rem,4.4vw,3.4rem)]" : "text-[clamp(2.25rem,5vw,3.75rem)]"}`}>
            {title}
          </h1>
          {lead ? <p className="mt-5 max-w-[60ch] text-lg leading-relaxed text-muted">{lead}</p> : null}
          {children ? <div className="mt-8">{children}</div> : null}
        </div>
        {photo ? <HeroPhoto photo={photo} badge={photoBadge} /> : null}
      </div>
    </section>
  );
}

function HeroPhoto({ photo, badge }: { photo: Photo; badge?: PhotoBadge }) {
  return (
    <div className={`relative mx-auto w-full max-w-2xl lg:max-w-none ${badge ? "pb-8" : ""}`}>
      {/* Soft aqua circle and a small amber dot behind the frame: decorative only */}
      <span aria-hidden="true" className="absolute -right-6 -top-8 aspect-square w-[62%] rounded-full bg-glass md:-right-10 md:-top-10" />
      <span aria-hidden="true" className="absolute -left-2 top-6 h-5 w-5 rounded-full bg-amber md:-left-4" />
      <div className="relative rounded-[1.75rem] border border-line bg-surface p-2 shadow-lift">
        <div className="relative aspect-[16/10] max-h-60 w-full overflow-hidden rounded-[1.25rem] sm:max-h-80 lg:aspect-[4/3] lg:max-h-[30rem]">
          <Image
            src={photo.src}
            alt={photo.alt}
            fill
            loading="eager"
            sizes="(min-width: 1248px) 34rem, (min-width: 1024px) 44vw, (min-width: 672px) 42rem, 100vw"
            className="object-cover"
          />
        </div>
      </div>
      {badge ? (
        <div className="card absolute bottom-0 left-3 flex max-w-[calc(100%-1.5rem)] items-center gap-3 !rounded-2xl px-4 py-3 shadow-lift sm:left-6 md:-left-6">
          <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-mist text-blue">
            <Icon name={badge.icon} size={22} />
          </span>
          <span className="min-w-0">
            <span className="block text-base font-bold leading-snug text-ink">{badge.title}</span>
            {badge.text ? <span className="block text-base leading-snug text-muted">{badge.text}</span> : null}
          </span>
        </div>
      ) : null}
    </div>
  );
}

/** Photo-top block for cards: rounded top, fixed aspect, object-cover. Put it first inside a `card overflow-hidden`. */
export function CardPhoto({ photo, aspect = "aspect-[16/10]", sizes = "(min-width: 1280px) 26rem, (min-width: 768px) 45vw, 100vw", decorative = false }: { photo: Photo; aspect?: string; sizes?: string; decorative?: boolean }) {
  return (
    <div className={`relative w-full overflow-hidden bg-mist ${aspect}`}>
      <Image src={photo.src} alt={decorative ? "" : photo.alt} fill sizes={sizes} className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
    </div>
  );
}

/** Pill link used in light banners (jump links, filters). 44px tall via the chip utility. */
export const heroChip = "chip shadow-soft hover:border-blue hover:text-blue";
/** Selected filter: filled. Pair it with aria-current on the link so the state is not colour alone. */
export const heroChipActive = "chip !border-action !bg-action !text-white shadow-soft";

/** Accent word inside a heading: same weight, in text-safe teal (clean style, no italic serif). */
export function Accent({ children }: { children: ReactNode }) {
  return <span className="text-blue">{children}</span>;
}

/** Illustrated avatar so no real person's photo is presented as an MMCC doctor. */
export function DoctorAvatar({ doctor, size = 88 }: { doctor: Pick<Doctor, "avatar" | "name">; size?: number }) {
  const { skin, hair, hairStyle, coat } = doctor.avatar;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={`Illustration for ${doctor.name}`} className="shrink-0">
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

export function SampleNote({ children = "Sample content for this preview" }: { children?: ReactNode }) {
  return <span className="sample-tag">{children}</span>;
}
