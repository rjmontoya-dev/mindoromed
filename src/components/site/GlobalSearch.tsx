"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { Icon, IconTile } from "./Icon";
import { Highlight } from "./pages/forms-search/highlight";
import type { Lang } from "@/lib/i18n";
import type { SearchGroup, SearchResponse, SearchResult } from "@/lib/searchIndex";

/** Window event the header buttons fire to open the single search dialog. */
const OPEN_EVENT = "mmcc:open-search";

const COPY = {
  en: {
    open: "Search the site",
    title: "Search the site",
    label: "Search doctors, conditions, services and pages",
    placeholder: "Try a doctor, a condition or a service",
    close: "Close search",
    popular: "Popular",
    loading: "Searching…",
    error: "Search is not available right now. Try the full search page.",
    noResults: (q: string) => `No results for “${q}”. Try a doctor's name, a condition or a service.`,
    count: (n: number) => (n === 1 ? "1 result. Use the up and down arrows to move, Enter to open." : `${n} results. Use the up and down arrows to move, Enter to open.`),
    popularCount: (n: number) => `${n} popular pages. Use the up and down arrows to move, Enter to open.`,
    seeAll: (q: string) => `See all results for “${q}”`,
    hintMove: "to move",
    hintOpen: "to open",
    hintClose: "to close",
    emergency: "Emergency? Call the ER",
    emergencyShort: "Call ER",
  },
  fil: {
    open: "Maghanap sa site",
    title: "Maghanap sa site",
    label: "Maghanap ng doktor, sakit, serbisyo at pahina",
    placeholder: "Subukan ang doktor, sakit o serbisyo",
    close: "Isara ang paghahanap",
    popular: "Madalas hanapin",
    loading: "Naghahanap…",
    error: "Hindi gumagana ang paghahanap ngayon. Subukan ang buong pahina ng paghahanap.",
    noResults: (q: string) => `Walang resulta para sa “${q}”. Subukan ang pangalan ng doktor, isang sakit o serbisyo.`,
    count: (n: number) => (n === 1 ? "1 resulta. Gamitin ang arrow pataas at pababa, Enter para buksan." : `${n} resulta. Gamitin ang arrow pataas at pababa, Enter para buksan.`),
    popularCount: (n: number) => `${n} madalas hanapin. Gamitin ang arrow pataas at pababa, Enter para buksan.`,
    seeAll: (q: string) => `Tingnan lahat ng resulta para sa “${q}”`,
    hintMove: "para lumipat",
    hintOpen: "para buksan",
    hintClose: "para isara",
    emergency: "Emergency? Tumawag sa ER",
    emergencyShort: "Tawag sa ER",
  },
};

type Status = "idle" | "loading" | "done" | "error";

/** Fired just before the search dialog opens, whatever opened it (button, menu, Ctrl/⌘+K). */
export const SEARCH_BEFORE_OPEN_EVENT = "mmcc:before-open-search";

/** Opens the site search dialog from anywhere (header buttons, menus, the keyboard shortcut). */
export function openSiteSearch() {
  // Listeners (e.g. the header's phone menu) close and move focus first, so the dialog
  // remembers a visible element to return focus to.
  window.dispatchEvent(new Event(SEARCH_BEFORE_OPEN_EVENT));
  window.dispatchEvent(new Event(OPEN_EVENT));
}

/**
 * Round 44px magnifier button for the header. `onBeforeOpen` lets the header close its
 * phone menu first. The dialog itself is mounted once by the site layout (<GlobalSearch />).
 */
export function SearchButton({ lang, className = "", wide = false, onBeforeOpen }: { lang: Lang; className?: string; wide?: boolean; onBeforeOpen?: () => void }) {
  const c = COPY[lang];
  if (wide) {
    // Stretched search bar: magnifier + the word "Search" + the shortcut hint. The accessible
    // name ("Search the site") starts with the visible word, so voice control finds it.
    return (
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={c.open}
        title={`${c.open} (Ctrl+K)`}
        aria-keyshortcuts="Control+K Meta+K"
        onClick={() => {
          onBeforeOpen?.();
          openSiteSearch();
        }}
        className={`group h-11 items-center gap-2.5 rounded-full border-[1.5px] border-field bg-surface pl-4 pr-2 text-left text-[15px] font-semibold text-ink transition hover:border-blue hover:bg-mist hover:text-blue ${className}`}
      >
        <Icon name="search" size={18} className="shrink-0 text-blue" />
        <span className="min-w-0 flex-1 truncate">{lang === "fil" ? "Maghanap" : "Search"}</span>
        <kbd aria-hidden="true" className="hidden shrink-0 rounded-full border border-line bg-mist px-2 py-0.5 font-sans text-xs font-bold text-muted lg:inline">
          Ctrl K
        </kbd>
      </button>
    );
  }
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={c.open}
      title={`${c.open} (Ctrl+K)`}
      aria-keyshortcuts="Control+K Meta+K"
      onClick={() => {
        onBeforeOpen?.();
        openSiteSearch();
      }}
      className={`h-11 w-11 shrink-0 place-items-center rounded-full border-[1.5px] border-field bg-surface text-ink transition hover:border-blue hover:bg-mist hover:text-blue ${className || "grid"}`}
    >
      <Icon name="search" size={20} />
    </button>
  );
}

/** Search item for the phone quick-action bar: icon over a visible word, same look as its neighbours. */
export function SearchBarButton({ lang, className = "" }: { lang: Lang; className?: string }) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={openSiteSearch}
      className={`my-1.5 flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-center text-sm font-bold leading-tight text-ink hover:bg-mist ${className}`}
    >
      <Icon name="search" size={20} className="text-blue" />
      <span>{lang === "fil" ? "Maghanap" : "Search"}</span>
    </button>
  );
}

/** Stops the page behind the open dialog from scrolling (body, so it never fights the header menu's lock on <html>). */
function lockPageScroll(on: boolean) {
  document.body.style.overflow = on ? "hidden" : "";
}

/**
 * Site-wide search: a modal dialog (full-screen sheet on phones) with an ARIA 1.2 combobox
 * and a grouped listbox of results from /api/public/search. Opens with the header button or
 * Ctrl/⌘+K (no single-character shortcut, per WCAG 2.1.4). Esc closes and focus goes back.
 * Every way of opening goes through OPEN_EVENT, so the header can close its phone menu first.
 */
export function GlobalSearch({ lang, popular, er }: { lang: Lang; popular: SearchResult[]; er: { tel: string; display: string } }) {
  const c = COPY[lang];
  const router = useRouter();
  const uid = useId();
  const ids = { title: `${uid}-title`, input: `${uid}-input`, list: `${uid}-list`, status: `${uid}-status`, hint: `${uid}-hint` };

  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const isOpenRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [groups, setGroups] = useState<SearchGroup[] | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [active, setActive] = useState(-1);
  /** The query the shown results belong to (so "no results" names what was searched). */
  const [resultsFor, setResultsFor] = useState("");

  const trimmed = query.trim();
  const showPopular = !trimmed;
  const shownGroups: SearchGroup[] = showPopular
    ? popular.length
      ? [{ type: "page", label: c.popular, results: popular }]
      : []
    : groups ?? [];
  const options = shownGroups.flatMap((g) => g.results);
  const optionId = (i: number) => `${uid}-opt-${i}`;
  const activeOption = active >= 0 && active < options.length ? options[active] : null;
  const searchHref = `/search?q=${encodeURIComponent(trimmed)}`;

  function openDialog() {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    returnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog.showModal();
    isOpenRef.current = true;
    lockPageScroll(true);
    setOpen(true);
    setActive(-1);
    inputRef.current?.focus();
    inputRef.current?.select();
  }

  function closeDialog() {
    dialogRef.current?.close();
    onClosed();
  }

  /** Runs once for every close (Esc via the close event; button, backdrop and navigation directly). */
  function onClosed() {
    if (!isOpenRef.current || dialogRef.current?.open) return;
    isOpenRef.current = false;
    lockPageScroll(false);
    setOpen(false);
    const back = returnFocusRef.current;
    returnFocusRef.current = null;
    if (back && back.isConnected) back.focus();
  }

  function runSearch(q: string) {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    fetch(`/api/public/search?q=${encodeURIComponent(q)}&lang=${lang}`, { signal: ctrl.signal })
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<SearchResponse>;
      })
      .then((data) => {
        setGroups(data.groups);
        setResultsFor(q);
        setStatus("done");
        // First result is ready for Enter; arrows move from there.
        setActive(data.total > 0 ? 0 : -1);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setStatus("error");
        setGroups([]);
        setResultsFor(q);
        setActive(-1);
      });
  }

  function onChange(value: string) {
    setQuery(value);
    if (timerRef.current) clearTimeout(timerRef.current);
    const q = value.trim();
    if (!q) {
      abortRef.current?.abort();
      setGroups(null);
      setStatus("idle");
      setActive(-1);
      return;
    }
    setStatus("loading");
    timerRef.current = setTimeout(() => runSearch(q), 150);
  }

  function go(href: string) {
    closeDialog();
    router.push(href);
  }

  function onInputKeyDown(e: ReactKeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      if (!options.length) return;
      e.preventDefault();
      setActive((i) => (i + 1) % options.length);
    } else if (e.key === "ArrowUp") {
      if (!options.length) return;
      e.preventDefault();
      setActive((i) => (i <= 0 ? options.length - 1 : i - 1));
    } else if (e.key === "Home" && e.ctrlKey && options.length) {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End" && e.ctrlKey && options.length) {
      e.preventDefault();
      setActive(options.length - 1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (activeOption) go(activeOption.href);
      else if (trimmed) go(searchHref);
    }
  }

  // Open on the open event (header buttons, menus) and on Ctrl/⌘+K anywhere. The shortcut also
  // dispatches the event, so listeners such as the header's phone menu close before the dialog opens.
  const onOpenRequest = useEffectEvent(() => openDialog());
  useEffect(() => {
    const onOpen = () => onOpenRequest();
    const onKey = (e: KeyboardEvent) => {
      if (dialogRef.current?.open) return;
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && k === "k") {
        e.preventDefault();
        openSiteSearch();
      }
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    document.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(OPEN_EVENT, onOpen);
      document.removeEventListener("keydown", onKey);
      if (timerRef.current) clearTimeout(timerRef.current);
      abortRef.current?.abort();
    };
  }, []);

  // Keep the active option in view while arrowing through a long list.
  const activeId = active >= 0 ? optionId(active) : "";
  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: "nearest" });
  }, [activeId]);

  const statusText = showPopular
    ? open && options.length
      ? c.popularCount(options.length)
      : ""
    : status === "loading"
      ? c.loading
      : status === "error"
        ? c.error
        : status === "done" && options.length === 0
          ? c.noResults(resultsFor)
          : status === "done"
            ? c.count(options.length)
            : "";
  const expanded = open && options.length > 0;
  /** Index of each group's first option in the flat list (for ids and the active row). */
  const offsets = shownGroups.map((_, gi) => shownGroups.slice(0, gi).reduce((n, g) => n + g.results.length, 0));

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={ids.title}
      aria-modal="true"
      onClose={onClosed}
      // Esc closes here (not only through the native cancel), so focus and scroll are always restored.
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          closeDialog();
        }
      }}
      // Clicks on the dimmed area (outside the panel) close the dialog.
      onClick={(e) => {
        if (e.target === e.currentTarget) closeDialog();
      }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden border-0 bg-transparent p-0 text-ink backdrop:bg-navy/40 backdrop:backdrop-blur-sm open:flex sm:items-start sm:justify-center sm:px-4 sm:pt-[8vh]"
    >
      {/* Panel: full-screen sheet on phones; frosted panel from sm. One-shot pop on open (guarded: static = no movement). */}
      <div className="flex h-full w-full flex-col bg-surface motion-ok:[animation:kit-pop_0.2s_var(--ease-out-soft)_both] sm:h-auto sm:max-h-[min(44rem,84vh)] sm:max-w-2xl sm:rounded-[2rem] sm:border sm:border-line sm:bg-surface/95 sm:shadow-float sm:backdrop-blur-xl">
        {/* Title (it is the input's visible label) and close */}
        <div className="flex items-center justify-between gap-3 px-4 pt-3 sm:px-6 sm:pt-4">
          <h2 id={ids.title} className="text-[0.8125rem] font-bold uppercase tracking-[0.1em] text-muted">
            <label htmlFor={ids.input}>{c.title}</label>
          </h2>
          <button
            type="button"
            onClick={closeDialog}
            aria-label={c.close}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full border-[1.5px] border-field bg-surface text-ink transition hover:border-blue hover:bg-mist hover:text-blue"
          >
            <Icon name="x" size={20} />
          </button>
        </div>

        {/* The form is the no-JS-friendly fallback: Enter with nothing selected opens /search. */}
        <form
          action="/search"
          method="get"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            if (trimmed) go(searchHref);
          }}
          className="border-b border-line px-4 pb-4 pt-2 sm:px-6"
        >
          <div className="relative">
            <Icon name="search" size={22} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-blue" />
            <input
              ref={inputRef}
              id={ids.input}
              name="q"
              type="search"
              role="combobox"
              aria-expanded={expanded}
              aria-controls={ids.list}
              aria-autocomplete="list"
              aria-activedescendant={expanded && activeOption ? optionId(active) : undefined}
              aria-describedby={ids.hint}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="search"
              maxLength={100}
              value={query}
              placeholder={c.placeholder}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={onInputKeyDown}
              className="field !min-h-14 !rounded-2xl !pl-12 !text-[1.0625rem] sm:!pr-16"
            />
            <span aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 sm:block">
              <Kbd>Esc</Kbd>
            </span>
          </div>
        </form>

        {/* Status for screen readers and sighted users alike (static text, no spinner). */}
        <p id={ids.status} role="status" aria-live="polite" className={showPopular || (status === "done" && options.length > 0) ? "visually-hidden" : "flex items-center gap-2 px-4 pt-3 text-base font-semibold text-muted sm:px-6"}>
          {status === "loading" && !showPopular ? <Icon name="search" size={18} className="shrink-0 text-blue" /> : null}
          {statusText}
        </p>

        {/* Results */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-3 pt-1 sm:px-3">
          <div id={ids.list} role="listbox" aria-labelledby={ids.title} className="grid gap-2">
            {shownGroups.map((g, gi) => {
              const gid = `${uid}-g-${g.type}`;
              return (
                <div key={g.type + g.label} role="group" aria-labelledby={g.note ? `${gid} ${gid}-note` : gid}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 px-3 pb-1.5 pt-3">
                    <p id={gid} className="text-[0.8125rem] font-bold uppercase tracking-[0.1em] text-muted">{g.label}</p>
                    {/* One discreet line per group when its records are still placeholders; part of the group's name so screen readers hear it. */}
                    {g.note ? <p id={`${gid}-note`} className="text-[0.9375rem] text-muted">{g.note}</p> : null}
                  </div>
                  <ul role="presentation" className={`grid gap-1 ${showPopular ? "sm:grid-cols-2" : ""}`}>
                    {g.results.map((r, ri) => {
                      const i = offsets[gi] + ri;
                      const isActive = i === active;
                      const er = r.icon === "siren";
                      return (
                        <li key={r.id} role="presentation" className="min-w-0">
                          <Link
                            id={optionId(i)}
                            href={r.href}
                            role="option"
                            aria-selected={isActive}
                            tabIndex={-1}
                            onMouseMove={() => {
                              if (!isActive) setActive(i);
                            }}
                            onClick={(e) => {
                              if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                              e.preventDefault();
                              go(r.href);
                            }}
                            className={`relative flex min-h-14 items-center gap-3 rounded-2xl border-[1.5px] px-3 py-2.5 transition-colors ${
                              isActive ? "border-blue bg-mist" : "border-transparent hover:bg-mist"
                            }`}
                          >
                            {r.image ? (
                              // Portrait beside the name: decorative here, so alt="".
                              <Image src={r.image} alt="" width={40} height={40} className="h-10 w-10 shrink-0 rounded-full bg-mist object-cover ring-2 ring-sky/30" />
                            ) : (
                              <IconTile name={r.icon} size="sm" tone={er ? "er" : "teal"} className={isActive && !er ? "!bg-surface" : ""} />
                            )}
                            <span className="min-w-0 flex-1">
                              <span className="block font-bold leading-snug text-ink">
                                <Highlight text={r.title} query={showPopular ? "" : trimmed} />
                              </span>
                              {r.subtitle && !showPopular ? (
                                <span className="mt-0.5 line-clamp-1 text-[0.9375rem] leading-snug text-muted">
                                  <Highlight text={r.subtitle} query={trimmed} />
                                </span>
                              ) : null}
                            </span>
                            {/* Arrow marks the active row too, so the state is not colour alone. */}
                            <Icon name="arrow" size={18} className={`shrink-0 text-blue transition-opacity ${isActive ? "opacity-100" : "opacity-0"}`} />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>

          {!showPopular && (status === "done" || status === "error") ? (
            <div className="px-3 pt-3">
              <Link
                href={searchHref}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                  e.preventDefault();
                  go(searchHref);
                }}
                className="group inline-flex min-h-11 items-center gap-2 rounded-full border-[1.5px] border-field bg-surface px-4 font-bold text-blue transition-colors hover:border-blue hover:bg-mist"
              >
                {c.seeAll(trimmed)}
                <Icon name="arrow" size={18} className="arrow-nudge" />
              </Link>
            </div>
          ) : null}
        </div>

        {/* Footer: keyboard hints (wide screens) and the ER line, always one tap away. */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-line px-4 py-2 sm:px-6">
          <p id={ids.hint} className="hidden flex-wrap items-center gap-x-4 gap-y-1 text-[0.9375rem] text-muted md:flex">
            <span><Kbd>↑</Kbd> <Kbd>↓</Kbd> {c.hintMove}</span>
            <span><Kbd>Enter</Kbd> {c.hintOpen}</span>
            <span><Kbd>Esc</Kbd> {c.hintClose}</span>
          </p>
          <a href={`tel:${er.tel}`} className="inline-flex min-h-11 items-center gap-2 rounded-full font-bold text-er-text underline-offset-4 hover:underline">
            <Icon name="phone" size={18} />
            <span className="sm:hidden">{c.emergencyShort}</span>
            <span className="hidden sm:inline">{c.emergency}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{er.display}</span>
          </a>
        </div>
      </div>
    </dialog>
  );
}

function Kbd({ children }: { children: string }) {
  return <kbd className="inline-grid min-w-7 place-items-center rounded-lg border border-line bg-surface px-1.5 py-0.5 font-sans text-sm font-bold text-ink shadow-[0_1px_0_var(--color-line)]">{children}</kbd>;
}
