"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LogoMark } from "../three/LogoMark";
import { Icon } from "./Icon";
import { LANG_COOKIE, type Dict, type Lang } from "@/lib/i18n";
import type { Phone } from "@/lib/types";

type Props = { t: Dict; lang: Lang; er: Phone; advisory: { active: boolean; text: string; level: "info" | "urgent" } };

export function Header({ t, lang, er, advisory }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const links = [
    { href: "/about", label: t.nav.about },
    { href: "/services", label: t.nav.services },
    { href: "/departments", label: t.nav.departments },
    { href: "/doctors", label: t.nav.doctors },
    { href: "/patient-guide", label: t.nav.guide },
    { href: "/news", label: t.nav.news },
    { href: "/careers", label: t.nav.careers },
    { href: "/contact", label: t.nav.contact },
  ];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
  }, [open]);

  function switchLang() {
    const next = lang === "en" ? "fil" : "en";
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = next === "fil" ? "fil" : "en";
    router.refresh();
  }

  const active = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      {advisory.active && advisory.text ? (
        <div className={`${advisory.level === "urgent" ? "bg-er text-white" : "bg-gold text-ink"} text-[13px]`}>
          <div className="container-page flex items-center justify-center gap-2 py-2 text-center font-medium">
            <Icon name={advisory.level === "urgent" ? "alert" : "info"} size={16} className="shrink-0" />
            <span>{advisory.text}</span>
          </div>
        </div>
      ) : null}

      <header className={`sticky top-0 z-50 transition-all duration-300 ${scrolled ? "bg-white/85 shadow-soft backdrop-blur-xl" : "bg-white"}`}>
        <div className="container-page flex h-[72px] items-center gap-4">
          <Link href="/" className="flex min-w-0 shrink-0 items-center gap-3" aria-label="Mindoro Medical Center-Calapan, home">
            <LogoMark size={44} className="shrink-0 transition-transform duration-500 hover:rotate-[22.5deg]" />
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-[15px] font-extrabold tracking-tight text-navy">Mindoro Medical Center</span>
              <span className="block text-[11px] font-semibold uppercase tracking-[0.2em] text-blue">Calapan</span>
            </span>
          </Link>

          <nav className="ml-auto hidden items-center xl:flex" aria-label="Main">
            {links.filter((l) => l.href !== "/careers").map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={`relative whitespace-nowrap rounded-full px-2.5 py-2 text-[14px] font-semibold transition-colors 2xl:px-3 ${active(l.href) ? "text-navy" : "text-muted hover:text-navy"}`}
              >
                {l.label}
                {active(l.href) ? <span className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-gold" /> : null}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2 xl:ml-2">
            <button
              type="button"
              onClick={switchLang}
              className="hidden items-center gap-1.5 rounded-full border border-line px-3 py-2 text-[13px] font-semibold text-navy transition hover:border-sky hover:bg-mist sm:inline-flex"
              aria-label={`Switch language to ${t.langSwitch}`}
            >
              <Icon name="globe" size={16} />
              <span className="xl:hidden 2xl:inline">{t.langSwitch}</span>
              <span className="hidden xl:inline 2xl:hidden">{lang === "en" ? "FIL" : "EN"}</span>
            </button>
            <a href={`tel:${er.tel}`} className="btn btn-er !min-h-10 shrink-0 !px-4 !text-[13px]">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white/80" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-white" />
              </span>
              <span className="hidden sm:inline xl:hidden 2xl:inline">{t.er}</span>
              <span className="tabular-nums">{er.display}</span>
            </a>
            <button
              type="button"
              className="grid h-10 w-10 place-items-center rounded-full border border-line text-navy xl:hidden"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="mobile-nav"
              aria-label={open ? "Close menu" : "Open menu"}
            >
              <Icon name={open ? "x" : "menu"} size={20} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile drawer */}
      <div
        id="mobile-nav"
        className={`fixed inset-0 z-40 xl:hidden ${open ? "visible" : "invisible"}`}
        aria-hidden={!open}
      >
        <div className={`absolute inset-0 bg-ink/40 backdrop-blur-sm transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`} onClick={() => setOpen(false)} />
        <nav
          className={`absolute inset-x-0 top-0 max-h-dvh overflow-y-auto rounded-b-3xl bg-white px-5 pb-8 pt-24 shadow-lift transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${open ? "translate-y-0" : "-translate-y-full"}`}
          aria-label="Mobile"
        >
          <ul className="grid gap-1">
            {[{ href: "/", label: t.nav.home }, ...links].map((l) => (
              <li key={l.href}>
                <Link href={l.href} onClick={() => setOpen(false)} className={`flex items-center justify-between rounded-2xl px-4 py-3.5 text-lg font-semibold ${active(l.href) && l.href !== "/" ? "bg-mist text-navy" : "text-ink"}`}>
                  {l.label}
                  <Icon name="chevron" size={18} className="text-muted" />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <Link href="/appointment" onClick={() => setOpen(false)} className="btn btn-primary">{t.requestAppointment}</Link>
            <button type="button" onClick={switchLang} className="btn btn-ghost">
              <Icon name="globe" size={16} /> {t.langSwitch}
            </button>
          </div>
        </nav>
      </div>
    </>
  );
}
