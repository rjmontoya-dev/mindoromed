import Link from "next/link";
import type { ReactNode } from "react";
import { BrandLogo } from "./BrandLogo";
import { Icon, type IconName } from "./Icon";
import type { Dict, Lang } from "@/lib/i18n";
import { PHOTO_NOTE } from "@/lib/media";
import type { Service, Settings } from "@/lib/types";

const COPY = {
  en: {
    quick: "Quick links",
    services: "Our services",
    allServices: "All services",
    patients: "For patients",
    contact: "Contact us",
    newTab: "(opens in a new tab)",
  },
  fil: {
    quick: "Mabilisang link",
    services: "Aming mga serbisyo",
    allServices: "Lahat ng serbisyo",
    patients: "Para sa pasyente",
    contact: "Makipag-ugnayan",
    newTab: "(magbubukas sa bagong tab)",
  },
};

// Text on the navy band: white for names and links, SOFT for secondary lines.
// Both stay at 7:1 or better on #053F5C and above 5:1 on the teal glow.
const SOFT = "text-[#bfe3ee]";

/** Deep navy footer in both themes: brand, four link columns, then the concept and photo notes. */
export function Footer({ t, lang, settings, services }: { t: Dict; lang: Lang; settings: Settings; services: Service[] }) {
  const c = COPY[lang];
  const year = new Date().getFullYear();

  const quick: [string, string][] = [
    ["/about", t.nav.about],
    ["/doctors", t.nav.doctors],
    ["/news", t.nav.news],
    ["/careers", t.nav.careers],
  ];
  const serviceLinks: [string, string][] = [
    ...services.map((s): [string, string] => [`/services#${s.slug}`, s.name]),
    ["/services", c.allServices],
    ["/departments", t.nav.departments],
  ];
  const patients: [string, string][] = [
    ["/patient-guide", t.nav.guide],
    ["/appointment", t.requestAppointment],
    ["/feedback", t.feedback],
    ["/contact", t.findUs],
  ];

  return (
    <footer className={`surface-deep relative overflow-hidden pb-10 pt-16 md:pb-12 md:pt-20 ${SOFT}`}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-aqua/50 to-transparent" />
      <div className="container-page relative grid gap-10 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-[1.3fr_0.85fr_1fr_1fr_1.5fr] xl:gap-8">
        {/* Brand */}
        <div className="sm:col-span-2 lg:col-span-4 xl:col-span-1">
          <div className="flex items-center gap-3">
            <BrandLogo size={56} className="shadow-lift" />
            <p className="leading-tight text-white">
              <span className="block text-lg font-extrabold">Mindoro Medical Center</span>
              <span className={`block text-sm font-bold uppercase tracking-[0.2em] ${SOFT}`}>Calapan</span>
            </p>
          </div>
          <p className="mt-5 max-w-xs text-xl font-semibold leading-snug tracking-tight text-white">{t.footer.tagline}</p>
          <a
            href={settings.facebook}
            target="_blank"
            rel="noopener noreferrer"
            className="group mt-6 inline-flex min-h-11 items-center gap-3 rounded-full py-1 pr-2 text-base font-semibold text-white"
          >
            <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-full border-[1.5px] border-white/55 transition group-hover:border-white group-hover:bg-white/10">
              <Icon name="facebook" size={20} />
            </span>
            <span className="group-hover:underline group-hover:underline-offset-4">facebook.com/mindoromed</span>
            <span className="sr-only"> {c.newTab}</span>
          </a>
        </div>

        <LinkColumn id="footer-quick" title={c.quick} links={quick} />
        <LinkColumn id="footer-services" title={c.services} links={serviceLinks} />
        <LinkColumn id="footer-patients" title={c.patients} links={patients} />

        {/* Contact */}
        <section aria-labelledby="footer-contact">
          <ColumnHeading id="footer-contact">{c.contact}</ColumnHeading>
          <ul className="mt-4 grid gap-3">
            <ContactRow icon="pin">
              <address className="not-italic leading-relaxed text-white">{settings.address}</address>
              <p className={`mt-1 ${SOFT}`}>{settings.landmark}</p>
            </ContactRow>
            {settings.phones.map((p) => (
              <ContactRow key={p.tel} icon="phone" emergency={p.emergency}>
                <a href={`tel:${p.tel}`} className="group flex min-h-11 flex-col justify-center">
                  <span className={`block text-sm ${SOFT}`}>{p.label}</span>
                  <span className="text-base font-semibold tabular-nums text-white group-hover:underline group-hover:underline-offset-4">{p.display}</span>
                </a>
              </ContactRow>
            ))}
            <ContactRow icon="mail">
              {/* Narrow columns wrap the address after the @, not mid-word. */}
              <a href={`mailto:${settings.email}`} className="flex min-h-11 items-center font-semibold text-white [overflow-wrap:anywhere] hover:underline hover:underline-offset-4">
                <span>
                  {settings.email.split("@")[0]}@<wbr />
                  {settings.email.split("@").slice(1).join("@")}
                </span>
              </a>
            </ContactRow>
            <ContactRow icon="clock">
              <p className="font-semibold text-white">{t.erOpen}</p>
            </ContactRow>
          </ul>
        </section>
      </div>

      {/* Bottom bar. The right padding keeps the text clear of the floating tour and chat buttons. */}
      <div className="container-page relative mt-12">
        <div className={`flex flex-col gap-3 border-t border-white/15 pr-[4.5rem] pt-6 text-base leading-relaxed md:flex-row md:items-start md:justify-between md:gap-8 2xl:pr-0 ${SOFT}`}>
          <p className="shrink-0">© {year} Mindoro Medical Center-Calapan</p>
          <div className="grid max-w-[68ch] gap-2 md:text-right">
            <p>{t.footer.concept}</p>
            <p>{PHOTO_NOTE[lang]}</p>
          </div>
        </div>
      </div>
    </footer>
  );
}

function ColumnHeading({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h2 id={id} className="flex items-center gap-2 text-sm font-bold uppercase tracking-[0.14em] text-white">
      <span aria-hidden="true" className="h-0.5 w-5 rounded-full bg-aqua" />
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
            <Link href={href} className="group flex min-h-11 items-center gap-2 text-base text-white/90 transition hover:text-white">
              <Icon name="chevron" size={16} className="shrink-0 text-aqua transition-transform group-hover:translate-x-0.5" />
              <span className="group-hover:underline group-hover:underline-offset-4">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function ContactRow({ icon, emergency = false, children }: { icon: IconName; emergency?: boolean; children: ReactNode }) {
  return (
    <li className="flex items-start gap-3 text-base">
      {/* The icon repeats what the row says in words, so it stays hidden from screen readers. */}
      <span
        aria-hidden="true"
        className={`mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-xl ${emergency ? "bg-er text-white" : "bg-white/10 text-aqua"}`}
      >
        <Icon name={icon} size={18} />
      </span>
      <div className="min-w-0">{children}</div>
    </li>
  );
}
