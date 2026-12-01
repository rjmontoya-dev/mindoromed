import Link from "next/link";
import { LogoMark } from "../three/LogoMark";
import { Icon } from "./Icon";
import type { Dict } from "@/lib/i18n";
import type { Settings } from "@/lib/types";

// Deep band in both themes: white text on #0a1633–#0c1e49 (white/80 or more stays above 10:1).
export function Footer({ t, settings }: { t: Dict; settings: Settings }) {
  const year = new Date().getFullYear();
  const explore = [
    ["/about", t.nav.about],
    ["/services", t.nav.services],
    ["/departments", t.nav.departments],
    ["/doctors", t.nav.doctors],
    ["/patient-guide", t.nav.guide],
    ["/news", t.nav.news],
    ["/careers", t.nav.careers],
    ["/appointment", t.requestAppointment],
    ["/feedback", t.feedback],
  ];
  const heading = "text-sm font-bold uppercase tracking-[0.14em] text-white";
  return (
    // Bottom padding keeps the last line clear of the floating chat and tour buttons.
    <footer className="surface-deep relative overflow-hidden pb-24 pt-16 text-white/85 md:pb-28 md:pt-20">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-sky/50 to-transparent" />
      <div className="container-page relative grid gap-10 sm:grid-cols-2 md:gap-12 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <span aria-hidden="true" className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white shadow-lift">
              <LogoMark size={44} />
            </span>
            <p className="leading-tight text-white">
              <span className="block text-lg font-extrabold">Mindoro Medical Center</span>
              <span className="block text-sm font-bold uppercase tracking-[0.2em] text-white/85">Calapan</span>
            </p>
          </div>
          <p className="mt-5 max-w-xs text-xl font-semibold leading-snug tracking-tight text-white">{t.footer.tagline}</p>
          <a
            href={settings.facebook}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full border-[1.5px] border-white/55 px-4 text-base font-semibold text-white transition hover:bg-white/10"
          >
            <Icon name="facebook" size={18} /> facebook.com/mindoromed
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>

        <section aria-labelledby="footer-visit">
          <h2 id="footer-visit" className={heading}>{t.footer.visit}</h2>
          <address className="mt-4 text-base not-italic leading-relaxed text-white/90">{settings.address}</address>
          <p className="mt-2 text-base text-white/80">{settings.landmark}</p>
          <Link href="/contact" className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-base font-semibold text-white underline decoration-white/40 underline-offset-4 hover:decoration-white">
            {t.findUs} <Icon name="arrow" size={18} />
          </Link>
        </section>

        <section aria-labelledby="footer-call">
          <h2 id="footer-call" className={heading}>{t.footer.call}</h2>
          <ul className="mt-3 grid gap-1">
            {settings.phones.map((p) => (
              <li key={p.tel}>
                <a href={`tel:${p.tel}`} className="group flex min-h-11 flex-col justify-center rounded-lg py-1.5">
                  <span className="block text-sm text-white/80">{p.label}</span>
                  <span className="flex items-center gap-1.5 text-base font-semibold tabular-nums text-white group-hover:underline group-hover:underline-offset-4">
                    {p.emergency ? <Icon name="phone" size={16} /> : null}
                    {p.display}
                  </span>
                </a>
              </li>
            ))}
            <li>
              <a href={`mailto:${settings.email}`} className="flex min-h-11 items-center break-all text-base font-semibold text-white hover:underline hover:underline-offset-4">
                {settings.email}
              </a>
            </li>
          </ul>
        </section>

        <nav aria-labelledby="footer-explore">
          <h2 id="footer-explore" className={heading}>{t.footer.explore}</h2>
          <ul className="mt-3 grid grid-cols-2 gap-x-4 sm:grid-cols-1">
            {explore.map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="flex min-h-11 items-center text-base text-white/90 transition hover:text-white hover:underline hover:underline-offset-4">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="container-page relative mt-12 flex flex-col gap-3 border-t border-white/15 pt-6 text-base text-white/80 md:flex-row md:items-start md:justify-between md:gap-8">
        <p>© {year} Mindoro Medical Center-Calapan</p>
        <p className="max-w-[68ch] md:text-right">{t.footer.concept}</p>
      </div>
    </footer>
  );
}
