"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { BrandLogo } from "./BrandLogo";
import { CubeIcon } from "./HeroBits";
import { OPEN_TOUR_EVENT } from "./motion/gate";
import { SEARCH_BEFORE_OPEN_EVENT, SearchButton, openSiteSearch } from "./GlobalSearch";
import { Icon, IconTile } from "./Icon";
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
  // goes home, Departments sits under Services, and News, Appointment, Careers
  // and Feedback are a smaller secondary group in the menu (and in the footer).
  const links = [
    { href: "/about", label: t.nav.about },
    { href: "/services", label: t.nav.services, also: ["/departments"] },
    { href: "/doctors", label: t.nav.doctors },
    { href: "/conditions", label: t.nav.conditions },
    { href: "/patient-guide", label: t.nav.guide },
    { href: "/contact", label: t.nav.contact },
  ];
  const moreLinks = [
    { href: "/news", label: t.nav.news },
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
      // A modal dialog on top (e.g. site search) owns the keyboard; never trap Tab under it.
      if (document.querySelector("dialog[open]")) return;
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
    // However search opens (button, menu or Ctrl/⌘+K), close the menu first and leave focus
    // on the menu button, so closing the search dialog returns focus there.
    const onSearch = () => {
      setOpen(false);
      menuButtonRef.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    window.addEventListener(SEARCH_BEFORE_OPEN_EVENT, onSearch);
    return () => {
      document.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
      window.removeEventListener(SEARCH_BEFORE_OPEN_EVENT, onSearch);
    };
  }, [open]);

  function toggleMenu() {
    if (!open) setPanelTop(Math.max(0, Math.round(headerRef.current?.getBoundingClientRect().bottom ?? 72)));
    setOpen((v) => !v);
  }

  /** Before the search dialog opens: close the phone menu and leave focus on the menu button, so Esc returns there. */
  function beforeSearch() {
    if (!open) return;
    setOpen(false);
    menuButtonRef.current?.focus();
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

      {/* Glass bar: surface 85% + blur so the page shows through softly (solid where backdrop-filter is
          unsupported, and while the menu is open). Hairline + shadow once scrolled. */}
      <header
        ref={headerRef}
        className={`sticky top-0 border-b transition-[box-shadow,border-color,background-color] duration-300 ${open ? "z-[65] bg-surface" : "z-50 bg-surface/85 backdrop-blur-[16px] backdrop-saturate-[1.35] supports-[not_(backdrop-filter:blur(1px))]:bg-surface"} ${
          scrolled || open ? "border-line shadow-soft" : "border-line/70"
        }`}
      >
        {/* Scroll progress hairline (scroll-linked to the visitor's own scrolling; hidden when motion is off). */}
        <span aria-hidden="true" className="header-progress" />
        {/* Same 78rem column and side padding as container-page, so the logo and
            ER pill line up with the page content on wide screens. */}
        <div className="mx-auto flex h-[72px] w-full max-w-[78rem] items-center gap-2 px-4 sm:gap-3 sm:px-5 md:px-8">
          <Link href="/" className="flex min-w-0 items-center gap-2.5 rounded-xl py-1 sm:gap-3 xl:shrink-0" aria-label="Mindoro Medical Center-Calapan, home">
            {/* The real MMCC emblem; the name beside it carries the meaning, so alt="". */}
            <BrandLogo size={44} className="!h-10 !w-10 sm:!h-11 sm:!w-11" />
            <span className="min-w-0 leading-tight">
              {/* From 1280px the name wraps to two lines so the six links, search and ER pill fit (also in Filipino). */}
              {/* Phones: never clamped, so the full name always shows (the ER pill shrinks to "ER" under 380px to make room). */}
              <span className="block text-[14px] font-extrabold leading-[1.15] tracking-tight text-ink sm:line-clamp-2 sm:text-[15px] sm:leading-tight xl:max-w-[8.5rem]">Mindoro Medical Center</span>
              <span className="block text-xs font-bold uppercase tracking-[0.2em] text-blue">Calapan</span>
            </span>
          </Link>

          <nav className="ml-auto hidden min-w-0 items-center xl:flex" aria-label={t.ui.mainNav}>
            <ul className="flex items-center gap-x-1">
              {links.map((l) => {
                const page = isPage(l.href);
                const current = inSection(l.href, l.also);
                return (
                  <li key={l.href}>
                    {/* Current section: a soft tinted pill with bold teal text (shape + weight, not colour
                        alone, and never an underline); other links get the same pill on hover. */}
                    <Link
                      href={l.href}
                      aria-current={page ? "page" : current ? "true" : undefined}
                      className={`relative flex min-h-11 items-center whitespace-nowrap rounded-full pr-2.5 text-[15px] transition-colors ${
                        current ? "bg-mist pl-[1.125rem] font-bold text-blue" : "pl-2.5 font-semibold text-ink hover:bg-mist hover:text-blue"
                      }`}
                    >
                      {/* Current section: a small teal dot in the pill's wider left padding (shape cue, never
                          an underline; the gaps between links stay the same). */}
                      {current ? <span aria-hidden="true" className="absolute left-2 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-sky" /> : null}
                      {l.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-2 xl:ml-2 xl:gap-1.5">
            {/* Site search (Ctrl/⌘+K or "/"). The dialog is mounted once by the site layout. */}
            {/* Phones under 640px use the quick-action bar and the menu instead, so the name is never cut. */}
            <SearchButton lang={lang} onBeforeOpen={beforeSearch} className="hidden sm:grid" />
            {/* The name stays in the page language; only the visible target-language word carries lang. */}
            <button
              type="button"
              onClick={switchLang}
              className="hidden h-11 items-center gap-1.5 rounded-full border-[1.5px] border-field bg-surface px-3.5 text-[15px] font-semibold text-ink transition hover:border-blue hover:bg-mist hover:text-blue md:inline-flex"
              aria-label={`${t.langSwitchShort}: ${t.langSwitchLabel}`}
              title={t.langSwitchLabel}
            >
              {/* Wide bar: the short code alone, so the bar fits in Filipino too. */}
              <Icon name="globe" size={18} className="xl:hidden" />
              <span lang={lang === "en" ? "fil" : "en"} className="xl:hidden">{t.langSwitch}</span>
              <span lang={lang === "en" ? "fil" : "en"} className="hidden xl:inline">{t.langSwitchShort}</span>
            </button>
            <span className="hidden md:block">
              <ThemeToggle lang={lang} />
            </span>
            {/* ER status in words plus the number, one tap from every page. */}
            <a href={`tel:${er.tel}`} className="btn btn-er !min-h-11 shrink-0 !gap-2 !px-3.5 !text-[15px] max-[379px]:!gap-1.5 max-[379px]:!px-3 sm:!px-4 xl:!py-1.5">
              <Icon name="phone" size={18} />
              <span className="sm:hidden">
                {t.callErHeaderSr ? <span className="sr-only">{t.callErHeaderSr} </span> : null}
                {/* Under 380px only "ER" shows; the leading word stays in the accessible name. */}
                {t.callErHeader.endsWith(" ER") ? (
                  <>
                    <span className="max-[379px]:sr-only">{t.callErHeader.slice(0, -3)} </span>ER
                  </>
                ) : (
                  t.callErHeader
                )}
              </span>
              <span className="hidden lg:inline xl:hidden">{t.erPill}</span>
              {/* From 1280px "ER 24/7" sits above the number (two short lines), which frees room
                  for roomier nav links in both languages; below that they stay on one line. */}
              <span className="contents xl:flex xl:flex-col xl:items-start xl:gap-0.5 xl:leading-none">
                <span className="hidden sm:inline lg:hidden xl:inline xl:text-[12px] xl:font-extrabold xl:uppercase xl:tracking-[0.08em]">{t.erPillShort}</span>
                <span aria-hidden="true" className="hidden sm:inline xl:hidden">·</span>
                <span className="sr-only tabular-nums sm:not-sr-only">{er.display}</span>
              </span>
            </a>
            <button
              ref={menuButtonRef}
              type="button"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full border-[1.5px] border-field bg-surface text-ink transition hover:border-blue hover:bg-mist hover:text-blue xl:hidden"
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
          className={`absolute inset-x-0 top-full overflow-y-auto overscroll-contain border-t border-line bg-surface/[0.97] shadow-float xl:hidden ${open ? "menu-panel-in" : ""}`}
          style={{ maxHeight: `calc(100dvh - ${panelTop}px)` }}
        >
          <nav aria-label={t.ui.menuNav} className="mx-auto w-full max-w-2xl px-4 pb-8 pt-3 sm:px-5">
            <ul className="grid gap-1">
              {links.map((l, i) => {
                const page = isPage(l.href);
                return (
                  <li key={l.href}>
                    <MenuLink href={l.href} label={l.label} index={i + 1} current={inSection(l.href, l.also)} page={page} onNavigate={() => closeMenu()} />
                  </li>
                );
              })}
            </ul>

            {/* Quick actions: Call ER first (red, number visible), then Find us, Doctors, Search. */}
            <ul className="mt-5 grid grid-cols-2 gap-2.5 border-t border-line pt-5">
              <li>
                <a href={`tel:${er.tel}`} className="flex min-h-[4.5rem] flex-col justify-center gap-0.5 rounded-2xl bg-er px-4 py-3 text-white transition-colors hover:bg-[#a8222a]">
                  <span className="flex items-center gap-2 text-base font-extrabold">
                    <Icon name="phone" size={18} className="shrink-0" /> {t.callErShort}
                  </span>
                  <span className="text-[15px] font-semibold tabular-nums">{er.display}</span>
                </a>
              </li>
              <li>
                <QuickTile href="/contact" icon="pin" label={t.findUs} onNavigate={() => closeMenu()} />
              </li>
              <li>
                <QuickTile href="/doctors" icon="stethoscope" label={t.nav.doctors} onNavigate={() => closeMenu()} />
              </li>
              <li>
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => {
                    beforeSearch();
                    openSiteSearch();
                  }}
                  className="group flex min-h-[4.5rem] w-full items-center gap-3 rounded-2xl border border-line bg-surface px-3 py-3 text-left text-base font-bold text-ink shadow-soft transition-colors hover:border-blue hover:text-blue"
                >
                  <IconTile name="search" size="sm" />
                  {lang === "fil" ? "Maghanap" : "Search"}
                </button>
              </li>
            </ul>

            <div className="mt-5 border-t border-line pt-4">
              <h2 className="px-4 text-sm font-bold uppercase tracking-[0.12em] text-muted">{t.ui.menuMore}</h2>
              <ul className="mt-1 grid gap-1">
                {moreLinks.map((l) => (
                  <li key={l.href}>
                    <MenuLink href={l.href} label={l.label} current={isPage(l.href)} page={isPage(l.href)} secondary onNavigate={() => closeMenu()} />
                  </li>
                ))}
                {/* The 3D tour: on phones it has no floating button, so it opens from here. */}
                <li className="js-only">
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    onClick={() => {
                      closeMenu();
                      window.dispatchEvent(new CustomEvent<number>(OPEN_TOUR_EVENT, { detail: 0 }));
                    }}
                    className="group flex min-h-12 w-full items-center gap-3 rounded-2xl px-4 py-2.5 text-left text-base font-medium text-ink transition-colors hover:bg-mist hover:text-blue"
                  >
                    <CubeIcon size={20} className="shrink-0 text-blue" />
                    <span className="min-w-0 flex-1">{lang === "fil" ? "Mag-3D tour ng gusali" : "Take the 3D tour"}</span>
                    <Icon name="chevron" size={20} className="arrow-nudge text-muted" />
                  </button>
                </li>
              </ul>
            </div>

            <div className="mt-5 flex items-center gap-3 border-t border-line pt-5">
              <button type="button" onClick={switchLang} className="btn btn-ghost flex-1 !min-h-[52px]" aria-label={`${t.langSwitch}: ${t.langSwitchLabel}`}>
                <Icon name="globe" size={18} /> <span lang={lang === "en" ? "fil" : "en"}>{t.langSwitch}</span>
              </button>
              <ThemeToggle lang={lang} className="!h-[52px] !w-[52px] shrink-0" />
            </div>
          </nav>
        </div>
      </header>

      {open ? <div aria-hidden="true" className="scrim-in fixed inset-0 z-[64] bg-navy/30 backdrop-blur-sm xl:hidden" onClick={() => closeMenu(true)} /> : null}
    </>
  );
}

function QuickTile({ href, icon, label, onNavigate }: { href: string; icon: string; label: string; onNavigate: () => void }) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      className="group flex min-h-[4.5rem] items-center gap-3 rounded-2xl border border-line bg-surface px-3 py-3 text-base font-bold text-ink shadow-soft transition-colors hover:border-blue hover:text-blue"
    >
      <IconTile name={icon} size="sm" />
      {label}
    </Link>
  );
}

function MenuLink({
  href,
  label,
  index,
  current,
  page,
  secondary = false,
  onNavigate,
}: {
  href: string;
  label: string;
  /** 1-based row number shown as "01" (decorative, aria-hidden). */
  index?: number;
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
      className={`group relative flex items-center gap-3 rounded-2xl px-4 transition-colors ${
        secondary ? "min-h-12 py-2.5 text-base" : "min-h-14 py-3 text-lg"
      } ${current ? "bg-mist font-bold text-blue" : `${secondary ? "font-medium" : "font-semibold"} text-ink hover:bg-mist hover:text-blue`}`}
    >
      {current ? <span aria-hidden="true" className="absolute inset-y-3 left-0 w-1 rounded-full bg-blue" /> : null}
      {index ? (
        <span aria-hidden="true" className="w-7 shrink-0 text-[0.8125rem] font-extrabold tabular-nums tracking-[0.1em] text-blue">
          {String(index).padStart(2, "0")}
        </span>
      ) : null}
      <span className="min-w-0 flex-1">{label}</span>
      <Icon name="chevron" size={20} className={`arrow-nudge ${current ? "text-blue" : "text-muted"}`} />
    </Link>
  );
}
