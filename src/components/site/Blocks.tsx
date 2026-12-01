import type { ReactNode } from "react";
import { LogoMark } from "../three/LogoMark";
import type { Doctor } from "@/lib/types";

export function SectionHeading({ kicker, title, lead, align = "left", dark = false }: { kicker: string; title: ReactNode; lead?: ReactNode; align?: "left" | "center"; dark?: boolean }) {
  return (
    <div className={`reveal max-w-2xl ${align === "center" ? "mx-auto text-center" : ""}`}>
      <p className={`eyebrow ${dark ? "!text-sky" : ""}`}>
        <span className={`h-px w-6 ${dark ? "bg-sky" : "bg-blue"}`} />
        {kicker}
      </p>
      <h2 className={`mt-3 text-[clamp(1.8rem,3.6vw,2.75rem)] font-extrabold leading-[1.08] tracking-tight ${dark ? "text-white" : "text-ink"}`}>{title}</h2>
      {lead ? <p className={`mt-4 text-[17px] leading-relaxed ${dark ? "text-white/70" : "text-muted"}`}>{lead}</p> : null}
    </div>
  );
}

/** Dark banner at the top of inner pages. */
export function PageHero({ kicker, title, lead, children }: { kicker: string; title: ReactNode; lead?: ReactNode; children?: ReactNode }) {
  return (
    <section className="hero-bg relative overflow-hidden text-white">
      <div className="petal-pattern absolute inset-0 opacity-40" />
      <LogoMark size={460} className="pointer-events-none absolute -right-28 top-1/2 -translate-y-1/2 opacity-[0.09] animate-float" />
      <div className="container-page relative py-16 md:py-24">
        <p className="eyebrow !text-sky" style={{ animation: "rise 0.6s var(--ease-out-soft) both" }}>
          <span className="h-px w-6 bg-sky" /> {kicker}
        </p>
        <h1 className="mt-4 max-w-3xl text-[clamp(2.2rem,5vw,3.75rem)] font-extrabold leading-[1.04] tracking-tight" style={{ animation: "rise 0.7s var(--ease-out-soft) 0.08s both" }}>
          {title}
        </h1>
        {lead ? (
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/75" style={{ animation: "rise 0.7s var(--ease-out-soft) 0.16s both" }}>
            {lead}
          </p>
        ) : null}
        {children ? <div className="mt-8" style={{ animation: "rise 0.7s var(--ease-out-soft) 0.24s both" }}>{children}</div> : null}
      </div>
    </section>
  );
}

/** Illustrated avatar so no real person's photo is presented as an MMCC doctor. */
export function DoctorAvatar({ doctor, size = 88 }: { doctor: Pick<Doctor, "avatar" | "name">; size?: number }) {
  const { skin, hair, hairStyle, coat } = doctor.avatar;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={`Illustration for ${doctor.name}`} className="shrink-0">
      <defs>
        <linearGradient id={`bg-${doctor.name.length}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#dcefff" />
          <stop offset="1" stopColor="#b9dcf4" />
        </linearGradient>
      </defs>
      <rect width="100" height="100" rx="50" fill={`url(#bg-${doctor.name.length})`} />
      {hairStyle === "long" ? <path d="M27 44c0-18 10-27 23-27s23 9 23 27v30H27z" fill={hair} /> : null}
      <path d="M18 100c2-18 15-26 32-26s30 8 32 26z" fill={coat} stroke="#c9dcee" />
      <path d="M43 74l7 12 7-12" fill="#1a6fb5" />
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
