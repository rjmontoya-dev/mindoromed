"use client";

import { useRef, type KeyboardEvent, type ReactNode } from "react";

export type SectionTab = {
  key: string;
  label: string;
  /** Small marker before the label, such as the section number. */
  lead?: ReactNode;
  /** Shown after the label, such as an "edited" count. */
  badge?: ReactNode;
  /** Unsaved changes in this tab. */
  dirty?: boolean;
};

/**
 * Tabs for the parts of one editor, so staff see one part at a time instead of scrolling a long
 * form. `vertical` lists them down the side on wide screens (one scrolling row on phones);
 * otherwise they wrap onto more lines so none is hidden. Arrow keys move between tabs. Panels use id `${id}-panel-${key}` and should stay
 * mounted (hidden), so switching tabs never loses typing.
 */
export function SectionTabs({ id, label, tabs, active, onChange, vertical = false }: { id: string; label: string; tabs: SectionTab[]; active: string; onChange: (key: string) => void; vertical?: boolean }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(e: KeyboardEvent, i: number) {
    const keys = vertical ? ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"] : ["ArrowLeft", "ArrowRight"];
    if (!keys.includes(e.key) && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    const back = e.key === "ArrowUp" || e.key === "ArrowLeft";
    const next = e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : (i + (back ? -1 : 1) + tabs.length) % tabs.length;
    onChange(tabs[next].key);
    refs.current[next]?.focus();
  }

  return (
    <div
      role="tablist"
      aria-label={label}
      aria-orientation={vertical ? "vertical" : "horizontal"}
      className={`flex gap-1 rounded-2xl border border-line bg-white p-1 ${vertical ? "overflow-x-auto lg:sticky lg:top-20 lg:flex-col lg:overflow-visible" : "flex-wrap"}`}
    >
      {tabs.map((t, i) => {
        const selected = t.key === active;
        return (
          <button
            key={t.key}
            ref={(el) => {
              refs.current[i] = el;
            }}
            id={`${id}-tab-${t.key}`}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={`${id}-panel-${t.key}`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(t.key)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold transition ${vertical ? "lg:w-full" : ""} ${selected ? "bg-navy text-white" : "text-muted hover:bg-mist hover:text-navy"}`}
          >
            {t.lead !== undefined && (
              <span aria-hidden="true" className={`grid h-6 min-w-6 shrink-0 place-items-center rounded-md px-1 text-[11px] font-bold ${selected ? "bg-white/15" : "bg-mist text-blue"}`}>
                {t.lead}
              </span>
            )}
            <span className={vertical ? "lg:min-w-0 lg:flex-1 lg:leading-snug" : ""}>{t.label}</span>
            {t.badge}
            {t.dirty && (
              <span className="h-2 w-2 shrink-0 rounded-full bg-amber">
                <span className="sr-only">(unsaved changes)</span>
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
