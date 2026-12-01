"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { LogoMark } from "../three/LogoMark";
import { useClientValue } from "@/lib/useClientValue";
import { Icon } from "./Icon";
import { ThemeToggle } from "./ThemeToggle";
import { LANG_COOKIE, type Dict, type Lang } from "@/lib/i18n";
import type { Phone } from "@/lib/types";

type Props = { t: Dict; lang: Lang; er: Phone; advisory: { active: boolean; text: string; level: "info" | "urgent" } };

function subscribeScroll(cb: () => void) {
  window.addEventListener("scroll", cb, { passive: true });
  return () => window.removeEventListener("scroll", cb);
}
const getScrolled = () => window.scrollY > 12;
const getScrolledServer = () => false;

export function Header({ t, lang, er, advisory }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [panelTop, setPanelTop] = useState(72);
  const scrolled = useSyncExternalStore(subscribeScroll, getScrolled, getScrolledServer);
  const headerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // Six items at most, in the desktop bar and the phone menu alike. The logo
  // goes home, Departments sits under Services, and Appointment, Careers and
  // Feedback are a smaller secondary group in the menu (and in the footer).
  const links = [
    { href: "/about", label: t.nav.about },
    { href: "/services", label: t.nav.services, also: ["/departments"] },
    { href: "/doctors", label: t.nav.doctors },
    { href: "/patient-guide", label: t.nav.guide },
    { href: "/news", label: t.nav.news },
    { href: "/contact", label: t.nav.contact },
  ];
  const moreLinks = [
    { href: "/appointment", label: t.requestAppointment },
    { href: "/careers", label: t.nav.careers },
    { href: "/feedback", label: t.feedback },
  ];

  const isPage = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));
  const inSection = (href: string, also: string[] = []) => isPage(href) || also.some(isPage);

  // Lock page scroll behind the open menu; move focus into it.
  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    if (open) panelRef.current?.querySelector<HTMLElement>("a, button")?.focus();
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  // Esc closes the menu and hands focus back to the menu button; Tab stays inside.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        menuButtonRef.current?.focus();
        return;
      }
      if (e.key !== "Tab" || !panelRef.current || !menuButtonRef.current) return;
      const items = [menuButtonRef.current, ...Array.from(panelRef.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled])"))];
      const first = items[0];
      const last = items[items.length - 1];
      const current = document.activeElement as HTMLElement | null;
      const inside = current ? items.includes(current) : false;
      if (e.shiftKey && (current === first || !inside)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (current === last || !inside)) {
        e.preventDefault();
        first.focus();
      }
    };
    const wide = window.matchMedia("(min-width: 1280px)");
    const onWide = () => {
      if (wide.matches) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    return () => {
      document.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
    };
  }, [open]);

  function toggleMenu() {
    if (!open) setPanelTop(Math.max(0, Math.round(headerRef.current?.getBoundingClientRect().bottom ?? 72)));
    setOpen((v) => !v);
  }

  function closeMenu(returnFocus = false) {
    setOpen(false);
    if (returnFocus) menuButtonRef.current?.focus();
  }

  function switchLang() {
    const next = lang === "en" ? "fil" : "en";
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = next === "fil" ? "fil" : "en";
    router.refresh();
  }

  return (
    <>
      {advisory.active && advisory.text ? (
        <div
          role="region"
          aria-label={advisory.level === "urgent" ? t.ui.urgentAdvisory : t.ui.advisory}
          className={`${advisory.level === "urgent" ? "bg-er" : "bg-action"} text-white`}
        >
          <div className="container-page flex items-start justify-center gap-2 py-2.5 text-center text-[15px] font-semibold leading-snug sm:items-center">
            <Icon name={advisory.level === "urgent" ? "alert" : "info"} size={18} className="mt-0.5 shrink-0 sm:mt-0" />
            <p>
              <span className="font-extrabold">{advisory.level === "urgent" ? t.ui.urgentAdvisory : t.ui.advisory}:</span> {advisory.text}
            </p>
          </div>
        </div>
      ) : null}

      <header
        ref={headerRef}
        className={`sticky top-0 border-b bg-surface transition-[box-shadow,border-color] duration-300 ${open ? "z-[65]" : "z-50"} ${
          scrolled || open ? "border-line shadow-soft" : "border-transparent"
        }`}
      >
        {/* Same 78rem column and side padding as container-page, so the logo and
            ER pill line up with the page content on wide screens. */}
        <div className="mx-auto flex h-[72px] w-full max-w-[78rem] items-center gap-2 px-4 sm:gap-3 sm:px-5 md:px-8">
          <Link href="/" className="flex min-w-0 items-center gap-2.5 rounded-xl py-1 sm:gap-3 xl:shrink-0" aria-label="Mindoro Medical Center-Calapan, home">
            <HeaderLogo />
            <span className="min-w-0 leading-tight">
              <span className="line-clamp-2 text-[14px] font-extrabold tracking-tight text-ink sm:text-[15px]">Mindoro Medical Center</span>
              <span className="block text-xs font-bold uppercase tracking-[0.2em] text-blue">Calapan</span>
            </span>
          </Link>

          <nav className="ml-auto hidden min-w-0 items-center xl:flex" aria-label={t.ui.mainNav}>
            <ul className="flex items-center">
              {links.map((l) => {
                const page = isPage(l.href);
                const current = inSection(l.href, l.also);
                return (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      aria-current={page ? "page" : current ? "true" : undefined}
                      className={`relative flex min-h-11 items-center whitespace-nowrap rounded-full px-2 text-[14px] transition-colors ${
                        current ? "font-bold text-ink" : "font-semibold text-muted hover:bg-mist hover:text-ink"
                      }`}
                    >
                      {l.label}
                      {current ? <span aria-hidden="true" className="absolute inset-x-2 bottom-1 h-[3px] rounded-full bg-blue" /> : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-2 xl:ml-3">
            {/* The name stays in the page language; only the visible target-language word carries lang. */}
            <button
              type="button"
              onClick={switchLang}
              className="hidden h-11 items-center gap-1.5 rounded-full border-[1.5px] border-field px-3.5 text-[15px] font-semibold text-ink transition hover:border-blue hover:bg-mist hover:text-blue md:inline-flex"
              aria-label={`${t.langSwitchShort}: ${t.langSwitchLabel}`}
              title={t.langSwitchLabel}
            >
              <Icon name="globe" size={18} />
              <span lang={lang === "en" ? "fil" : "en"} className="xl:hidden">{t.langSwitch}</span>
              <span lang={lang === "en" ? "fil" : "en"} className="hidden xl:inline">{t.langSwitchShort}</span>
            </button>
            <span className="hidden md:block">
              <ThemeToggle lang={lang} />
            </span>
            {/* ER status in words plus the number, one tap from every page. */}
            <a href={`tel:${er.tel}`} className="btn btn-er !min-h-11 shrink-0 !gap-2 !px-3.5 !text-[15px] sm:!px-4">
              <Icon name="phone" size={18} />
              <span className="sm:hidden">
                {t.callErHeaderSr ? <span className="sr-only">{t.callErHeaderSr} </span> : null}
                {t.callErHeader}
              </span>
              <span className="hidden sm:inline lg:hidden xl:inline">{t.erPillShort}</span>
              <span className="hidden lg:inline xl:hidden">{t.erPill}</span>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <span className="sr-only tabular-nums sm:not-sr-only">{er.display}</span>
            </a>
            <button
              ref={menuButtonRef}
              type="button"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full border-[1.5px] border-field text-ink transition hover:border-blue hover:text-blue xl:hidden"
              onClick={toggleMenu}
              aria-expanded={open}
              aria-controls="mobile-nav"
              aria-label={open ? t.ui.closeMenu : t.ui.openMenu}
            >
              <Icon name={open ? "x" : "menu"} size={22} />
            </button>
          </div>
        </div>

        {/* Phone and tablet menu: drops below the header, above the quick-action bar. */}
        <div
          id="mobile-nav"
          ref={panelRef}
          hidden={!open}
          className="absolute inset-x-0 top-full overflow-y-auto overscroll-contain border-t border-line bg-surface shadow-lift xl:hidden"
          style={{ maxHeight: `calc(100dvh - ${panelTop}px)`, animation: open ? "fade 0.2s ease both" : undefined }}
        >
          <nav aria-label={t.ui.menuNav} className="mx-auto w-full max-w-2xl px-4 pb-8 pt-3 sm:px-5">
            <ul className="grid gap-1">
              {links.map((l) => {
                const page = isPage(l.href);
                return (
                  <li key={l.href}>
                    <MenuLink href={l.href} label={l.label} current={inSection(l.href, l.also)} page={page} onNavigate={() => closeMenu()} />
                  </li>
                );
              })}
            </ul>
            <div className="mt-5 border-t border-line pt-4">
              <h2 className="px-4 text-sm font-bold uppercase tracking-[0.12em] text-subtle">{t.ui.menuMore}</h2>
              <ul className="mt-1 grid gap-1">
                {moreLinks.map((l) => (
                  <li key={l.href}>
                    <MenuLink href={l.href} label={l.label} current={isPage(l.href)} page={isPage(l.href)} secondary onNavigate={() => closeMenu()} />
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 grid gap-3 border-t border-line pt-6">
              <a href={`tel:${er.tel}`} className="btn btn-er w-full !min-h-[52px]">
                <Icon name="phone" size={18} /> {t.erPill} · <span className="tabular-nums">{er.display}</span>
              </a>
              <div className="flex items-center gap-3">
                <button type="button" onClick={switchLang} className="btn btn-ghost flex-1 !min-h-[52px]" aria-label={`${t.langSwitch}: ${t.langSwitchLabel}`}>
                  <Icon name="globe" size={18} /> <span lang={lang === "en" ? "fil" : "en"}>{t.langSwitch}</span>
                </button>
                <ThemeToggle lang={lang} className="!h-[52px] !w-[52px] shrink-0" />
              </div>
            </div>
          </nav>
        </div>
      </header>

      {open ? <div aria-hidden="true" className="fixed inset-0 z-[64] bg-navy/50 xl:hidden" style={{ animation: "fade 0.2s ease both" }} onClick={() => closeMenu(true)} /> : null}
    </>
  );
}

function MenuLink({
  href,
  label,
  current,
  page,
  secondary = false,
  onNavigate,
}: {
  href: string;
  label: string;
  /** In this section (marks the row). */
  current: boolean;
  /** Exactly this page. */
  page: boolean;
  /** Smaller row for the "More" group. */
  secondary?: boolean;
  onNavigate: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={page ? "page" : current ? "true" : undefined}
      className={`relative flex items-center justify-between gap-3 rounded-2xl px-4 transition-colors ${
        secondary ? "min-h-12 py-2.5 text-base" : "min-h-[52px] py-3 text-lg"
      } ${current ? "bg-mist font-bold text-ink" : `${secondary ? "font-medium" : "font-semibold"} text-ink hover:bg-mist`}`}
    >
      {current ? <span aria-hidden="true" className="absolute inset-y-3 left-0 w-1 rounded-full bg-blue" /> : null}
      {label}
      <Icon name="chevron" size={20} className={current ? "text-blue" : "text-subtle"} />
    </Link>
  );
}

const LOGO_KEY = "mmcc-logo-bloom";
// Decided once per page load, so every read during rendering gives the same answer.
let bloomThisLoad: boolean | undefined;
function firstVisit() {
  if (bloomThisLoad === undefined) {
    try {
      bloomThisLoad = sessionStorage.getItem(LOGO_KEY) !== "1";
      sessionStorage.setItem(LOGO_KEY, "1");
    } catch {
      bloomThisLoad = false;
    }
  }
  return bloomThisLoad;
}

/** The MMCC emblem; its petals bloom open once per visit (static under reduced motion). */
function HeaderLogo() {
  const bloom = useClientValue(firstVisit);
  return <LogoMark size={44} animated={bloom === true} className="h-10 w-10 shrink-0 sm:h-11 sm:w-11" />;
}
