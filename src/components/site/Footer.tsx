import Link from "next/link";
import { LogoMark } from "../three/LogoMark";
import { Icon } from "./Icon";
import type { Dict } from "@/lib/i18n";
import type { Settings } from "@/lib/types";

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
  return (
    <footer className="relative overflow-hidden bg-ink pb-28 pt-16 text-white/80 md:pb-10">
      <div className="petal-pattern pointer-events-none absolute inset-0 opacity-30" />
      <LogoMark size={520} className="pointer-events-none absolute -right-40 -top-24 opacity-[0.05]" />
      <div className="container-page relative grid gap-12 md:grid-cols-[1.3fr_1fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-white">
              <LogoMark size={44} />
            </span>
            <div className="leading-tight text-white">
              <p className="font-extrabold">Mindoro Medical Center</p>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sky">Calapan</p>
            </div>
          </div>
          <p className="mt-5 max-w-xs font-serif text-2xl italic leading-snug text-white">{t.footer.tagline}</p>
          <a href={settings.facebook} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/10">
            <Icon name="facebook" size={16} /> facebook.com/mindoromed
          </a>
        </div>

        <div>
          <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-sky">{t.footer.visit}</h2>
          <p className="mt-4 text-sm leading-relaxed">{settings.address}</p>
          <p className="mt-2 text-sm text-white/60">{settings.landmark}</p>
          <Link href="/contact" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-gold hover:underline">
            {t.findUs} <Icon name="arrow" size={16} />
          </Link>
        </div>

        <div>
          <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-sky">{t.footer.call}</h2>
          <ul className="mt-4 grid gap-3 text-sm">
            {settings.phones.map((p) => (
              <li key={p.tel}>
                <a href={`tel:${p.tel}`} className="group block">
                  <span className="block text-xs text-white/50">{p.label}</span>
                  <span className={`font-semibold tabular-nums ${p.emergency ? "text-white" : "text-white/90"} group-hover:text-gold`}>{p.display}</span>
                </a>
              </li>
            ))}
            <li>
              <a href={`mailto:${settings.email}`} className="break-all font-semibold text-white/90 hover:text-gold">{settings.email}</a>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-sky">{t.footer.explore}</h2>
          <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm md:grid-cols-1">
            {explore.map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="hover:text-gold">{label}</Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="container-page relative mt-14 flex flex-col gap-4 border-t border-white/10 pt-6 text-xs text-white/50 md:flex-row md:items-center md:justify-between">
        <p>© {year} Mindoro Medical Center-Calapan</p>
        <p className="max-w-2xl md:text-right">{t.footer.concept}</p>
      </div>
    </footer>
  );
}
