"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import "./tour.css";
import { CubeIcon } from "./HeroBits";
import { OPEN_TOUR_EVENT } from "./motion/gate";
import { Icon } from "./Icon";
import { useEscDismiss } from "./useEscDismiss";
import { BuildingIllustration } from "../three/building/BuildingIllustration";
import type { BuildingScene, CameraStop, SafeArea } from "../three/building/scene";
import type { Lang } from "@/lib/i18n";

type Stop = {
  key: string;
  cam: CameraStop;
  kicker: [string, string];
  title: [string, string];
  body: [string, string];
  link?: { href: string; label: [string, string] };
};

// Keep in step with floorBaseY() in three/building/model.ts (not imported, so three.js stays out of
// the page bundle until the tour opens).
const floorBase = (i: number) => 2.8 + (i === 0 ? 0 : 4.4 + 3.6 * (i - 1));

/**
 * Looking down on a revealed floor: from the right-hand side on wide screens (the long body runs
 * across the screen), from the front on phones (it runs up the screen). The scene fits the plan
 * into the space beside the story card.
 */
const floorCam = (i: number): CameraStop => {
  const b = floorBase(i);
  return { position: [55, b + 80, -12], portrait: [14, b + 84, 18], target: [0, b, -32], reveal: i, hotspots: false };
};

// Points each outside stop keeps in view (x, y, z in metres; +z faces the highway).
const FIT_ARRIVE: CameraStop["fit"] = [
  [-11, 27.5, 4.4],
  [-4.7, 27.5, 4.4],
  [11, 24.3, 6],
  [-11, 0, 32],
  [11, 0, 32],
  [-11, 23, -50],
];
const FIT_ER: CameraStop["fit"] = [
  [-11, 7.4, 4.4],
  [-4.7, 7.4, 4.4],
  [-7.9, 2.8, 4.6],
  [-5.4, 2.8, 11.5],
  [-11, 2.8, 12],
];
const FIT_ENTRANCE: CameraStop["fit"] = [
  [-4.5, 8.5, 7],
  [11, 8.5, 6],
  [-6, 0, 16],
  [6, 0, 16],
  [11, 0, 26],
];
const FIT_ALL: CameraStop["fit"] = [
  [-11, 0, -70],
  [11, 0, -70],
  [-11, 27, -70],
  [11, 23, -70],
  [-11, 27.5, 6],
  [11, 24.3, 7],
  [-11, 0, 32],
  [11, 0, 32],
];

const STOPS: Stop[] = [
  {
    key: "arrive",
    cam: { position: [-40, 24, 76], portrait: [-30, 30, 100], target: [0, 9, 0], fit: FIT_ARRIVE, reveal: null },
    kicker: ["Welcome", "Maligayang pagdating"],
    title: ["Mindoro Medical Center-Calapan", "Mindoro Medical Center-Calapan"],
    body: [
      "On the Strong Republic Nautical Highway in Masipit, Calapan City. Look for the blue glass tower with our emblem.",
      "Nasa Strong Republic Nautical Highway, Masipit, Lungsod ng Calapan. Hanapin ang asul na glass tower na may aming simbolo.",
    ],
    link: { href: "/contact", label: ["Get directions", "Paano pumunta"] },
  },
  {
    key: "er",
    cam: { position: [-24, 8, 32], portrait: [-26, 10, 40], target: [-7.5, 5, 6], fit: FIT_ER, reveal: null },
    kicker: ["Emergency entrance", "Pasukan ng Emergency"],
    title: ["Emergency Room, open 24 hours", "Emergency Room, bukas 24 oras"],
    body: [
      "The ER has its own entrance beside the glass tower, with a covered drop-off for ambulances and private cars. A triage nurse sees every patient on arrival.",
      "May sariling pasukan ang ER sa tabi ng glass tower, may bubong para sa ambulansya at sasakyan. Sinusuri ng triage nurse ang bawat pasyente pagdating.",
    ],
    link: { href: "tel:+639175678103", label: ["Call the ER", "Tawagan ang ER"] },
  },
  {
    key: "entrance",
    cam: { position: [16, 8, 42], portrait: [18, 10, 48], target: [2, 5, 7], fit: FIT_ENTRANCE, reveal: null },
    kicker: ["Main entrance", "Pangunahing pasukan"],
    title: ["Lobby and front desk", "Lobby at front desk"],
    body: [
      "Under the main canopy: reception, admitting, the HMO desk and the 24-hour cashier and pharmacy are all on the ground floor.",
      "Sa ilalim ng main canopy: reception, admitting, HMO desk, at ang 24-oras na cashier at botika, lahat nasa ground floor.",
    ],
    link: { href: "/patient-guide", label: ["Patient guide", "Gabay ng pasyente"] },
  },
  {
    key: "gf",
    cam: floorCam(0),
    kicker: ["Ground floor", "Ground floor"],
    title: ["Emergency, lobby, laboratory and imaging", "Emergency, lobby, laboratoryo at imaging"],
    body: [
      "The ER at the front beside the glass tower, the lobby and front desk behind the main entrance, and the laboratory and imaging at the rear.",
      "Ang ER sa harap, katabi ng glass tower, ang lobby at front desk sa likod ng main entrance, at ang laboratoryo at imaging sa dulong bahagi.",
    ],
    link: { href: "/services", label: ["See services", "Mga serbisyo"] },
  },
  {
    key: "f2",
    cam: floorCam(1),
    kicker: ["2nd floor", "Ikalawang palapag"],
    title: ["Critical care, surgery and maternity", "Critical care, operasyon at maternity"],
    body: [
      "ICU and NICU, the operating and delivery suite, the maternity wing and the specialist clinics.",
      "ICU at NICU, operating at delivery suite, maternity wing at mga specialist clinic.",
    ],
    link: { href: "/departments", label: ["See departments", "Mga departamento"] },
  },
  {
    key: "f3",
    cam: floorCam(2),
    kicker: ["3rd floor", "Ikatlong palapag"],
    title: ["Wards and the pediatric wing", "Mga ward at pediatric wing"],
    body: [
      "Ward and semi-private rooms for adults, and private rooms for children in the pediatric wing.",
      "Ward at semi-private na kuwarto para sa matatanda, at private na kuwarto para sa mga bata.",
    ],
    link: { href: "/patient-guide#visiting-hours", label: ["Visiting hours", "Oras ng dalaw"] },
  },
  {
    key: "f4",
    cam: floorCam(3),
    kicker: ["4th floor", "Ikaapat na palapag"],
    title: ["Private rooms and executive suites", "Private rooms at executive suites"],
    body: [
      "Quiet private rooms with their own bathroom, and suites with a lounge for family at the curved front.",
      "Tahimik na private rooms na may sariling banyo, at mga suite na may lounge para sa pamilya.",
    ],
    link: { href: "/patient-guide#admission", label: ["How admission works", "Paano ang admission"] },
  },
  {
    key: "finale",
    cam: { position: [70, 38, 16], target: [0, 9, -26], fit: FIT_ALL, reveal: null },
    kicker: ["See you soon", "Hanggang sa muli"],
    title: ["Here for Mindoro, day and night", "Para sa Mindoro, araw at gabi"],
    body: [
      "Ready to visit? Request an appointment online, or ask our assistant anything about doctors, HMO and visiting hours.",
      "Handa nang bumisita? Magpa-appointment online, o itanong sa aming assistant ang tungkol sa doktor, HMO at oras ng dalaw.",
    ],
    link: { href: "/appointment", label: ["Request an appointment", "Magpa-appointment"] },
  },
];

const FLOOR_BUTTONS: { label: string; floor: number | null }[] = [
  { label: "5F", floor: 4 },
  { label: "4F", floor: 3 },
  { label: "3F", floor: 2 },
  { label: "2F", floor: 1 },
  { label: "GF", floor: 0 },
  { label: "Outside", floor: null },
];

export function TourLauncher({ lang }: { lang: Lang }) {
  const [open, setOpen] = useState(false);
  const [startAt, setStartAt] = useState(0);
  const fil = lang === "fil";
  const label = useEscDismiss();

  useEffect(() => {
    const onOpen = (e: Event) => {
      const stop = (e as CustomEvent<number | undefined>).detail;
      setStartAt(typeof stop === "number" ? stop : 0);
      setOpen(true);
    };
    window.addEventListener(OPEN_TOUR_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_TOUR_EVENT, onOpen);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    window.dispatchEvent(new CustomEvent("mmcc:tour-state", { detail: open }));
    root.style.overflow = open ? "hidden" : "";
    // Also kept on <html>, so a hero that starts while the tour is open knows to stay paused.
    if (open) root.dataset.tour = "open";
    return () => {
      delete root.dataset.tour;
    };
  }, [open]);

  return (
    <>
      {/* Round icon button stacked directly above the chat button: same 56px size and
          right offset, 12px gap (chat bottom + 56px + 12px). Phones: the chat button
          sits at 88px over the quick-action bar; md and up at 24px. The open chat
          panel covers this corner, so the layout hides this button meanwhile
          (HideWhileChatOpen targets it as a direct child button). */}
      <button
        type="button"
        onClick={() => {
          setStartAt(0);
          setOpen(true);
        }}
        // Phones (< 768px): no floating tour button (it covered text and controls); the tour opens from
        // the menu and the in-page "Take the 3D tour" buttons.
        className={`group fixed bottom-[calc(156px+env(safe-area-inset-bottom))] right-4 z-[60] grid h-14 w-14 place-items-center rounded-full border-[1.5px] border-field bg-surface text-blue shadow-lift transition hover:-translate-y-0.5 hover:border-blue hover:bg-mist max-md:hidden md:bottom-[92px] md:right-6 ${open ? "pointer-events-none opacity-0" : ""}`}
        aria-label={fil ? "Libutin sa 3D tour ang gusali" : "Take the 3D tour of the building"}
        aria-haspopup="dialog"
        inert={open}
        {...label.handlers}
      >
        <CubeIcon size={26} />
        {/* Visible label on hover and keyboard focus (desktop); the accessible name above already says it. Esc hides it. */}
        <span
          aria-hidden="true"
          className={`invisible absolute right-full top-1/2 mr-3 -translate-y-1/2 whitespace-nowrap rounded-full bg-navy px-3.5 py-1.5 text-[15px] font-semibold text-white opacity-0 shadow-lift transition-opacity max-md:hidden ${label.hidden ? "" : "group-hover:visible group-hover:opacity-100 group-focus-visible:visible group-focus-visible:opacity-100"}`}
        >
          {fil ? "Libutin sa 3D tour" : "Take the 3D tour"}
        </span>
      </button>
      {open ? <TourOverlay lang={lang} startAt={startAt} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function TourOverlay({ lang, startAt, onClose }: { lang: Lang; startAt: number; onClose: () => void }) {
  const L = lang === "fil" ? 1 : 0;
  const dialogRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<BuildingScene | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [index, setIndex] = useState(startAt);
  const [floor, setFloor] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const indexRef = useRef(startAt);

  const show = useCallback((i: number, seconds?: number) => {
    const next = (i + STOPS.length) % STOPS.length;
    indexRef.current = next;
    setIndex(next);
    setFloor(STOPS[next].cam.reveal);
    sceneRef.current?.goTo(STOPS[next].cam, seconds);
  }, []);

  const showFloor = useCallback((f: number | null) => {
    setFloor(f);
    const stopIndex = STOPS.findIndex((s) => s.cam.reveal === f && (f !== null || s.key === "arrive"));
    if (stopIndex >= 0) {
      indexRef.current = stopIndex;
      setIndex(stopIndex);
      sceneRef.current?.goTo(STOPS[stopIndex].cam);
    } else if (f !== null) {
      sceneRef.current?.goTo(floorCam(f));
    }
  }, []);

  // Create the 3D scene
  useEffect(() => {
    /** The part of the canvas the title, floor rail and story card leave free (the scene frames each stop into it). */
    const safeArea = (): SafeArea | null => {
      const c = canvasRef.current;
      if (!c) return null;
      const cr = c.getBoundingClientRect();
      const rel = (el: Element | null) => {
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { left: r.left - cr.left, top: r.top - cr.top, right: r.right - cr.left, bottom: r.bottom - cr.top };
      };
      const card = rel(cardRef.current);
      const title = rel(titleRef.current);
      const rail = rel(railRef.current);
      const w = cr.width;
      const h = cr.height;
      if (!card || card.right - card.left > w * 0.6) {
        // Phone layout: title and floor row on top, story card across the bottom.
        const top = Math.max(title?.bottom ?? 0, rail?.bottom ?? (title ? title.bottom + 56 : 0)) + 8;
        return { left: 8, right: w - 8, top, bottom: (card?.top ?? h) - 8 };
      }
      // Wide layout: story card bottom-left; the floor rail is a column on the right, or a row
      // along the top on short screens (landscape phones).
      const railColumn = !!rail && rail.bottom - rail.top > rail.right - rail.left;
      return {
        left: card.right + 16,
        right: rail ? (railColumn ? rail.left : w) - 16 : w - 112,
        top: Math.max(title?.bottom ?? 0, !railColumn && rail ? rail.bottom : 0) + 8,
        bottom: h - 16,
      };
    };

    let disposed = false;
    let scene: BuildingScene | null = null;
    const canvas = canvasRef.current;
    const layer = labelRef.current;
    const cleanups: (() => void)[] = [];
    (async () => {
      const mod = await import("../three/building/scene");
      if (disposed || !canvas || !layer) return;
      if (!mod.canRunBuilding3D()) {
        setState("failed");
        return;
      }
      try {
        scene = mod.createBuildingScene({
          mode: "tour",
          canvas,
          labelLayer: layer,
          safeArea,
          onUserInteract: () => setPlaying(false),
          onContextLost: () => setState("failed"),
          hotspots: [
            { key: "emergency", label: L ? "Emergency, 24 oras" : "Emergency, 24 hours", onClick: () => show(1) },
            { key: "entrance", label: L ? "Pangunahing pasukan" : "Main entrance", onClick: () => show(2) },
            { key: "tower", label: L ? "Glass tower" : "Glass tower" },
            { key: "highway", label: "Strong Republic Nautical Highway" },
          ],
        });
      } catch {
        setState("failed");
        return;
      }
      sceneRef.current = scene;
      const ro = new ResizeObserver(() => scene?.resize());
      ro.observe(canvas);
      cleanups.push(() => ro.disconnect());
      scene.goTo(STOPS[indexRef.current].cam, 0);
      setFloor(STOPS[indexRef.current].cam.reveal);
      setState("ready");
    })();
    return () => {
      disposed = true;
      cleanups.forEach((f) => f());
      scene?.dispose();
      sceneRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Focus moves into the dialog and returns to where it came from on close.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    return () => previous?.focus?.();
  }, []);

  // Keyboard: Esc closes, arrows step through the tour, Tab stays inside the dialog.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") show(indexRef.current + 1);
      else if (e.key === "ArrowLeft") show(indexRef.current - 1);
      else if (e.key === "Tab" && dialogRef.current) {
        const items = Array.from(dialogRef.current.querySelectorAll<HTMLElement>("button, a[href]")).filter((el) => el.offsetParent !== null);
        if (!items.length) return;
        const first = items[0];
        const lastItem = items[items.length - 1];
        // Focus left the dialog (e.g. a press on the canvas dropped it to <body>): bring it back.
        const inside = dialogRef.current.contains(document.activeElement);
        if (!inside) {
          e.preventDefault();
          (e.shiftKey ? lastItem : first).focus();
          return;
        }
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          lastItem.focus();
        } else if (!e.shiftKey && document.activeElement === lastItem) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, show]);

  // Autoplay
  useEffect(() => {
    sceneRef.current?.setAutoRotate(false);
    if (!playing) return;
    const t = window.setInterval(() => show(indexRef.current + 1), 7000);
    return () => window.clearInterval(t);
  }, [playing, show]);

  const stop = STOPS[index];
  const isExternal = stop.link?.href.startsWith("tel:");

  return (
    <div ref={dialogRef} className="fixed inset-0 z-[120] bg-navy" role="dialog" aria-modal="true" aria-label={L ? "3D tour ng ospital" : "3D tour of the hospital"} style={{ animation: "fade 0.35s both" }}>
      {/* tabIndex -1: a press on the scene keeps focus inside the dialog (it is never a Tab stop) */}
      <canvas
        ref={canvasRef}
        tabIndex={-1}
        className={`absolute inset-0 h-full w-full touch-none outline-none transition-opacity duration-700 ${state === "ready" ? "opacity-100" : "opacity-0"}`}
        aria-hidden="true"
      />
      <div ref={labelRef} className="pointer-events-none absolute inset-0 overflow-hidden" />

      {state !== "ready" && (
        <div className="absolute inset-0 grid place-items-center px-4 text-center">
          {state === "loading" ? (
            <div className="flex flex-col items-center gap-4 text-white" role="status">
              <span className="h-12 w-12 animate-spin rounded-full border-4 border-white/25 border-t-white" aria-hidden="true" />
              <p className="text-base text-white/90">{L ? "Inihahanda ang 3D model…" : "Preparing the 3D model…"}</p>
            </div>
          ) : (
            <div className="w-full max-w-md rounded-3xl border border-line bg-surface p-5 text-ink shadow-lift md:p-6">
              <div className="overflow-hidden rounded-2xl bg-gradient-to-b from-glass via-mist to-cloud">
                <BuildingIllustration className="block w-full" />
              </div>
              <p className="mt-4 text-lg font-bold">{L ? "Hindi kaya ng device na ito ang 3D." : "This device can't show the 3D tour."}</p>
              <p className="mt-1 text-base text-muted">{L ? "Subukan sa ibang browser o computer." : "Try another browser or a computer."}</p>
            </div>
          )}
        </div>
      )}

      {/* Title (solid surface: never text straight on the 3D view) */}
      <div ref={titleRef} className="absolute left-3 right-[68px] top-3 flex min-h-[52px] items-center gap-3 rounded-2xl border border-line bg-surface px-3 py-2 shadow-lift md:left-6 md:right-auto md:top-6 md:max-w-lg">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-action text-white" aria-hidden="true">
          <CubeIcon size={19} />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-ink">3D tour · Mindoro Medical Center-Calapan</p>
          <p className="hidden text-sm text-muted sm:block">{L ? "I-drag para umikot · scroll o pinch para mag-zoom" : "Drag to look around · scroll or pinch to zoom"}</p>
        </div>
      </div>
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        className="absolute right-3 top-3 grid h-[52px] w-[52px] place-items-center rounded-full border-[1.5px] border-field bg-surface text-ink shadow-lift transition hover:border-blue hover:text-blue md:right-6 md:top-6"
        aria-label={L ? "Isara ang tour" : "Close the tour"}
      >
        <Icon name="x" size={22} />
      </button>

      {/* Floor rail: six equal cells under the title on phones (all visible, no scrolling), a column
          on the right on larger screens (a row there too on short screens, see tour.css) */}
      {state === "ready" && (
        <nav
          ref={railRef}
          className="tour-rail absolute inset-x-3 top-[76px] grid grid-cols-6 gap-1 md:inset-x-auto md:right-6 md:top-24 md:flex md:flex-col md:gap-1.5"
          aria-label={L ? "Mga palapag" : "Floors"}
        >
          {FLOOR_BUTTONS.map((b) => {
            const active = floor === b.floor;
            const outside = b.floor === null;
            return (
              <button
                key={b.label}
                type="button"
                onClick={() => {
                  setPlaying(false);
                  showFloor(b.floor);
                }}
                aria-pressed={active}
                aria-label={outside ? (L ? "Labas" : "Outside") : undefined}
                className={`inline-flex min-h-11 min-w-0 flex-col items-center justify-center gap-0.5 whitespace-nowrap rounded-xl border-[1.5px] px-0.5 text-sm font-bold shadow-lift transition md:min-w-14 md:shrink-0 md:flex-row md:gap-1.5 md:px-3 ${
                  active ? "border-transparent bg-action text-white" : "border-field bg-surface text-ink hover:border-blue hover:text-blue"
                }`}
              >
                {/* Not colour alone: the current floor also gets a dot. */}
                {active ? <span className="h-1.5 w-1.5 rounded-full bg-white" aria-hidden="true" /> : null}
                {outside ? (
                  L ? (
                    "Labas"
                  ) : (
                    <>
                      <span className="md:hidden">Out</span>
                      <span className="hidden md:inline">Outside</span>
                    </>
                  )
                ) : (
                  b.label
                )}
              </button>
            );
          })}
        </nav>
      )}

      {/* Announces each stop to screen readers */}
      <p className="visually-hidden" aria-live="polite">
        {`${index + 1} / ${STOPS.length}: ${stop.title[L]}`}
      </p>

      {/* Story card */}
      {/* Capped at every size so it never runs under the title; short screens: see tour.css */}
      <div ref={cardRef} className="tour-card absolute inset-x-3 bottom-3 md:inset-x-auto md:bottom-6 md:left-6 md:w-[27rem]">
        <div className="tour-card-panel max-h-[56dvh] overflow-y-auto rounded-3xl border border-line bg-surface p-4 shadow-lift sm:p-5 md:max-h-[calc(100dvh-8rem)] md:p-6">
          {/* Only the text is re-keyed (a soft rise per stop), so focus stays on the buttons. */}
          <div key={stop.key} style={{ animation: "rise 0.45s var(--ease-out-soft) both" }}>
            <div className="flex items-center justify-between gap-3">
              <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-blue">{stop.kicker[L]}</p>
              <p className="text-sm font-semibold tabular-nums text-subtle">
                {index + 1} / {STOPS.length}
              </p>
            </div>
            <h2 className="mt-2 text-xl font-extrabold leading-tight tracking-tight text-ink md:text-2xl">{stop.title[L]}</h2>
            <p className="mt-2 max-w-[68ch] text-base leading-relaxed text-muted md:text-[17px]">{stop.body[L]}</p>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                show(index - 1);
              }}
              className="grid h-12 w-12 place-items-center rounded-full border-[1.5px] border-field text-ink transition hover:border-blue hover:text-blue"
              aria-label={L ? "Nakaraan" : "Previous"}
            >
              <Icon name="arrow" size={18} className="rotate-180" />
            </button>
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                show(index + 1);
              }}
              className="btn btn-primary"
            >
              {index === STOPS.length - 1 ? (L ? "Ulitin" : "Start again") : L ? "Susunod" : "Next"} <Icon name="arrow" size={16} />
            </button>
            <button type="button" onClick={() => setPlaying((p) => !p)} className="btn btn-ghost" aria-pressed={playing}>
              {playing ? (L ? "Ihinto" : "Pause") : "Auto tour"}
            </button>
            {stop.link ? (
              isExternal ? (
                <a href={stop.link.href} className="inline-flex min-h-11 items-center px-1 text-[15px] font-bold text-blue underline-offset-4 hover:underline">
                  {stop.link.label[L]}
                </a>
              ) : (
                <Link href={stop.link.href} onClick={onClose} className="inline-flex min-h-11 items-center px-1 text-[15px] font-bold text-blue underline-offset-4 hover:underline">
                  {stop.link.label[L]}
                </Link>
              )
            ) : null}
          </div>
          <div className="mt-4 flex gap-1" aria-hidden="true">
            {STOPS.map((s, i) => (
              <span key={s.key} className={`h-1 flex-1 rounded-full transition-colors ${i <= index ? "bg-blue" : "bg-line"}`} />
            ))}
          </div>
          <p className="tour-card-note mt-3 text-base leading-relaxed text-subtle">
            {L
              ? "3D model batay sa drone video ng MMCC. Tinatayang sukat lamang; halimbawa lang ang ayos ng bawat palapag."
              : "3D model based on MMCC's drone footage. Proportions are approximate and floor layouts are illustrative."}
          </p>
        </div>
      </div>
    </div>
  );
}
