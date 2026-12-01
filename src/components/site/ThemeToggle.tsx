"use client";

import { useSyncExternalStore } from "react";

export type ThemeChoice = "system" | "light" | "dark";
export const THEME_KEY = "mmcc-theme";

/** The <html data-site-theme> attribute is the source of truth (set before paint from storage, and by apply()). */
function readChoice(): ThemeChoice {
  const v = document.documentElement.getAttribute("data-site-theme");
  return v === "light" || v === "dark" ? v : "system";
}

function apply(choice: ThemeChoice) {
  const root = document.documentElement;
  if (choice === "system") root.removeAttribute("data-site-theme");
  else root.setAttribute("data-site-theme", choice);
  try {
    if (choice === "system") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, choice);
  } catch {
    /* storage blocked: the choice lasts for this page only */
  }
  window.dispatchEvent(new CustomEvent("mmcc:theme", { detail: choice }));
}

/** Every toggle (header bar and phone/tablet menu) reads the same store, so they never disagree. */
function subscribe(cb: () => void) {
  window.addEventListener("mmcc:theme", cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener("mmcc:theme", cb);
    window.removeEventListener("storage", cb);
  };
}
const serverChoice = (): ThemeChoice => "system";

const NEXT: Record<ThemeChoice, ThemeChoice> = { system: "light", light: "dark", dark: "system" };

const LABEL: Record<"en" | "fil", Record<ThemeChoice, string>> = {
  en: { system: "Theme: match device", light: "Theme: light", dark: "Theme: dark" },
  fil: { system: "Tema: sundan ang device", light: "Tema: maliwanag", dark: "Tema: madilim" },
};

/** Cycles device → light → dark. Always shows its current state in words for screen readers. */
export function ThemeToggle({ lang = "en", className = "" }: { lang?: "en" | "fil"; className?: string }) {
  const choice = useSyncExternalStore(subscribe, readChoice, serverChoice);
  const label = LABEL[lang][choice];

  return (
    <button
      type="button"
      onClick={() => {
        apply(NEXT[choice]);
      }}
      className={`grid h-11 w-11 place-items-center rounded-full border-[1.5px] border-field bg-surface text-ink transition hover:border-blue hover:bg-mist hover:text-blue ${className}`}
      aria-label={`${label}. ${lang === "fil" ? "Pindutin para palitan" : "Press to change"}`}
      title={label}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {choice === "light" ? (
          <>
            <circle cx="12" cy="12" r="4.2" />
            <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
          </>
        ) : choice === "dark" ? (
          <path d="M20.5 14.3A8.5 8.5 0 0 1 9.7 3.5a8.5 8.5 0 1 0 10.8 10.8z" />
        ) : (
          <>
            <rect x="3" y="4" width="18" height="12.5" rx="2" />
            <path d="M8.5 20.5h7M12 16.5v4" />
            <path d="M12 7.2a3.1 3.1 0 0 0 0 6.2z" fill="currentColor" />
          </>
        )}
      </svg>
    </button>
  );
}
