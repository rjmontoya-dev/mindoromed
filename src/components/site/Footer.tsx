import Link from "next/link";
import type { ReactNode } from "react";
import { BrandLogo } from "./BrandLogo";
import { Icon, type IconName } from "./Icon";
import type { Dict, Lang } from "@/lib/i18n";
import { localLandmark } from "@/lib/landmark";
import type { Service, Settings } from "@/lib/types";

const NEW_TAB = { en: "(opens in a new tab)", fil: "(magbubukas sa bagong tab)" };

// Text on the navy band: white for names and links, SOFT for secondary lines.
// Both stay at 7:1 or better on #053F5C and pass AA on the aqua glow (#1b5771); see scripts/contrast.mjs.
const SOFT = "text-[#bfe3ee]";

/** "Delivering Valued Care" with the middle word in the italic serif gradient (falls back to plain text). */
function Tagline({ text }: { text: string }) {
  const words = text.split(" ");
  if (words.length !== 3) return <>{text}</>;
  return (
    <>
      {words[0]} <span className="accent-serif accent-grad pr-[0.06em]">{words[1]}</span> {words[2]}
    </>
  );
}

/**
 * Deep navy footer in both themes: a closing brand band (tagline, Call ER, directions), then four
 * link columns with the full contact list. `text` is the footer's CMS text (Website content >
 * Shared content > Footer; defaults in src/lib/pageText.ts).
 */
export function Footer({ t, lang, settings, services, text }: { t: Dict; lang: Lang; settings: Settings; services: Service[]; text: Record<string, string> }) {
  const c: Record<string, string> = { ...text, newTab: NEW_TAB[lang] };
  // The motto is English in both languages; mark it so only while it still is.
  const taglineLang = lang === "en" || c.tagline === "Delivering Valued Care" ? "en" : undefined;
  const landmark = localLandmark(settings.landmark, lang === "fil");
  const er = settings.phones.find((p) => p.emergency) ?? settings.phones[0];
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(settings.mapQuery)}`;

  const quick: [string, string][] = [
    ["/about", t.nav.about],
    ["/doctors", t.nav.doctors],
    ["/news", t.nav.news],
    ["/careers", t.nav.careers],
    ["/search", c.search],
  ];
  const serviceLinks: [string, string][] = [
    ...services.map((s): [string, string] => [`/services#${s.slug}`, s.name]),
    ["/services", c.allServices],
    ["/departments", t.nav.departments],
  ];
  const patients: [string, string][] = [
    ["/patient-guide", t.nav.guide],
    ["/conditions", c.conditions],
    ["/appointment", t.requestAppointment],
    ["/feedback", t.feedback],
    ["/contact", t.findUs],
  ];

  return (
    <footer className={`navy-band on-dark relative overflow-hidden pb-10 md:pb-12 ${SOFT}`}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-aqua/50 to-transparent" />

      {/* Closing band: tagline + the two things a visitor most often needs. */}
      <div className="container-page relative pt-14 md:pt-20">
        <div className="grid items-end gap-8 border-b border-white/15 pb-12 md:pb-16 lg:grid-cols-12 lg:gap-12">
          <div className="min-w-0 lg:col-span-7">
            <div className="flex items-center gap-3">
              <BrandLogo size={52} className="shadow-lift" />
              <p className="leading-tight text-white">
                <span className="block text-lg font-extrabold">Mindoro Medical Center</span>
                <span className={`block text-sm font-bold uppercase tracking-[0.2em] ${SOFT}`}>Calapan</span>
              </p>
            </div>
            {/* MMCC's own tagline, in English in both languages. */}
            <p lang={taglineLang} className="display-lg mt-6 max-w-[14ch] text-white">
              <Tagline text={c.tagline} />
            </p>
          </div>
          <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap lg:col-span-5 lg:justify-end">
            <a href={`tel:${er.tel}`} className="btn btn-er !min-h-[52px] !px-5">
              <Icon name="phone" size={18} />
              <span>
                {t.callEr} · <span className="tabular-nums">{er.display}</span>
              </span>
            </a>
            <a href={directions} target="_blank" rel="noopener noreferrer" className="btn btn-glass group !min-h-[52px] !px-5">
              <Icon name="route" size={18} />
              {c.directions}
              <Icon name="arrow-up-right" size={16} className="arrow-nudge" />
              <span className="sr-only"> {c.newTab}</span>
            </a>
          </div>
        </div>
      </div>

      <div className="container-page relative mt-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-[0.85fr_1fr_1fr_1.45fr] lg:gap-8">
        <LinkColumn id="footer-quick" title={c.quick} links={quick} />
        <LinkColumn id="footer-services" title={c.services} links={serviceLinks} />
        <LinkColumn id="footer-patients" title={c.patients} links={patients} />

        {/* Contact */}
        <section aria-labelledby="footer-contact" className="min-w-0">
          <ColumnHeading id="footer-contact">{c.contact}</ColumnHeading>
          <ul className="mt-4 grid gap-2.5">
            <ContactRow icon="pin">
              <address className="not-italic leading-relaxed text-white">{settings.address}</address>
              <p className={`mt-1 ${SOFT}`} lang={landmark.en ? "en" : undefined}>
                {landmark.text}
              </p>
            </ContactRow>
            {settings.phones.map((p) => (
              <li key={p.tel}>
                <a href={`tel:${p.tel}`} className="glass-dark group flex min-h-11 items-center gap-3 rounded-2xl px-2.5 py-2 transition-colors hover:bg-white/15">
                  <span aria-hidden="true" className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${p.emergency ? "bg-er text-white" : "bg-white/10 text-aqua"}`}>
                    <Icon name="phone" size={18} />
                  </span>
                  <span className="min-w-0">
                    <span className={`block text-sm leading-snug ${SOFT}`}>{p.label}</span>
                    <span className="block text-base font-semibold tabular-nums text-white">{p.display}</span>
                  </span>
                </a>
              </li>
            ))}
            <li>
              {/* Narrow columns wrap the address after the @, not mid-word. */}
              <a href={`mailto:${settings.email}`} className="glass-dark flex min-h-11 items-center gap-3 rounded-2xl px-2.5 py-2 font-semibold text-white [overflow-wrap:anywhere] transition-colors hover:bg-white/15">
                <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/10 text-aqua">
                  <Icon name="mail" size={18} />
                </span>
                <span className="min-w-0">
                  {settings.email.split("@")[0]}@<wbr />
                  {settings.email.split("@").slice(1).join("@")}
                </span>
              </a>
            </li>
            <li>
              <a href={settings.facebook} target="_blank" rel="noopener noreferrer" className="glass-dark group flex min-h-11 items-center gap-3 rounded-2xl px-2.5 py-2 font-semibold text-white transition-colors hover:bg-white/15">
                <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/10 text-aqua">
                  <Icon name="facebook" size={18} />
                </span>
                <span className="min-w-0">facebook.com/mindoromed</span>
                <Icon name="arrow-up-right" size={16} className="arrow-nudge ml-auto shrink-0 text-aqua" />
                <span className="sr-only"> {c.newTab}</span>
              </a>
            </li>
            <ContactRow icon="clock">
              <p className="font-semibold text-white">{t.erOpen}</p>
            </ContactRow>
          </ul>
        </section>
      </div>
    </footer>
  );
}

function ColumnHeading({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h2 id={id} className="eyebrow-num eyebrow-num--dark">
      {children}
    </h2>
  );
}

function LinkColumn({ id, title, links }: { id: string; title: string; links: [string, string][] }) {
  return (
    <nav aria-labelledby={id}>
      <ColumnHeading id={id}>{title}</ColumnHeading>
      <ul className="mt-3 grid">
        {links.map(([href, label]) => (
          <li key={href}>
            <Link href={href} className="group flex min-h-11 items-center gap-2 text-base text-white/90 transition-colors hover:text-white">
              <Icon name="arrow" size={16} className="arrow-nudge shrink-0 text-aqua" />
              <span className="group-hover:underline group-hover:underline-offset-4">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function ContactRow({ icon, children }: { icon: IconName; children: ReactNode }) {
  return (
    <li className="flex items-start gap-3 px-2.5 py-1 text-base">
      {/* The icon repeats what the row says in words, so it stays hidden from screen readers. */}
      <span aria-hidden="true" className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/10 text-aqua">
        <Icon name={icon} size={18} />
      </span>
      <div className="min-w-0">{children}</div>
    </li>
  );
}
