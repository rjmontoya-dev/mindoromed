import type { ReactNode } from "react";
import type { Doctor } from "@/lib/types";

export function SectionHeading({ kicker, title, lead, align = "left", dark = false, id }: { kicker: string; title: ReactNode; lead?: ReactNode; align?: "left" | "center"; dark?: boolean; id?: string }) {
  return (
    <div className={`reveal max-w-2xl ${align === "center" ? "mx-auto text-center" : ""}`}>
      <p className={`eyebrow ${dark ? "!text-sky" : ""}`}>
        <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${dark ? "bg-sky" : "bg-blue"}`} />
        {kicker}
      </p>
      <h2 id={id} className={`mt-3 text-[clamp(1.875rem,3.6vw,2.75rem)] font-extrabold leading-[1.1] tracking-[-0.03em] ${dark ? "text-white" : "text-ink"}`}>{title}</h2>
      {lead ? <p className={`mt-4 max-w-[62ch] text-lg leading-relaxed ${align === "center" ? "mx-auto" : ""} ${dark ? "text-white/85" : "text-muted"}`}>{lead}</p> : null}
    </div>
  );
}

/** Calm, solid banner at the top of inner pages (light and dark). */
export function PageHero({ kicker, title, lead, children }: { kicker: string; title: ReactNode; lead?: ReactNode; children?: ReactNode }) {
  return (
    <section aria-labelledby="page-hero-title" className="relative isolate overflow-hidden border-b border-line bg-mist">
      {/* Static, low-opacity colour; too faint to affect text contrast */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <span className="orb -right-24 -top-32 h-[26rem] w-[26rem] bg-sky/15" />
        <span className="orb -left-32 top-10 h-[22rem] w-[22rem] bg-blue/10" />
      </div>
      <div className="container-page relative py-14 md:py-20">
        <p className="eyebrow">
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-blue" /> {kicker}
        </p>
        <h1 id="page-hero-title" className="mt-4 max-w-3xl text-[clamp(2.25rem,5vw,3.75rem)] font-extrabold leading-[1.06] tracking-[-0.03em] text-ink">
          {title}
        </h1>
        {lead ? <p className="mt-5 max-w-[60ch] text-lg leading-relaxed text-muted">{lead}</p> : null}
        {children ? <div className="mt-8">{children}</div> : null}
      </div>
    </section>
  );
}

/** Pill link used in light banners (jump links, filters). 44px tall via the chip utility. */
export const heroChip = "chip shadow-soft hover:border-blue hover:text-blue";
/** Selected filter: filled. Pair it with aria-current on the link so the state is not colour alone. */
export const heroChipActive = "chip !border-action !bg-action !text-white shadow-soft";

/** Accent word inside a heading. */
export function Accent({ children }: { children: ReactNode }) {
  return <span className="font-serif font-normal italic text-blue">{children}</span>;
}

/** Illustrated avatar so no real person's photo is presented as an MMCC doctor. */
export function DoctorAvatar({ doctor, size = 88 }: { doctor: Pick<Doctor, "avatar" | "name">; size?: number }) {
  const { skin, hair, hairStyle, coat } = doctor.avatar;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={`Illustration for ${doctor.name}`} className="shrink-0">
      <defs>
        <linearGradient id={`bg-${doctor.name.length}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#eef4ff" />
          <stop offset="1" stopColor="#cfe2ff" />
        </linearGradient>
      </defs>
      <rect width="100" height="100" rx="50" fill={`url(#bg-${doctor.name.length})`} />
      {hairStyle === "long" ? <path d="M27 44c0-18 10-27 23-27s23 9 23 27v30H27z" fill={hair} /> : null}
      <path d="M18 100c2-18 15-26 32-26s30 8 32 26z" fill={coat} stroke="#c9dcee" />
      <path d="M43 74l7 12 7-12" fill="#1f5bd8" />
      <path d="M40 74l10 18 10-18" fill="none" stroke="#c9dcee" />
      <path d="M33 84c0 6 4 9 8 9" fill="none" stroke="#1b2a6b" strokeWidth="2" strokeLinecap="round" />
      <circle cx="41" cy="94" r="2.5" fill="#1b2a6b" />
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
      <circle cx="44" cy="48" r="1.8" fill="#1b2a6b" />
      <circle cx="56" cy="48" r="1.8" fill="#1b2a6b" />
      <path d="M45 55c3 2.5 7 2.5 10 0" fill="none" stroke="#9a5b3c" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function SampleNote({ children = "Sample content for this preview" }: { children?: ReactNode }) {
  return <span className="sample-tag">{children}</span>;
}
