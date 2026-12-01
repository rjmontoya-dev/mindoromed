"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { DoctorAvatar } from "./Blocks";
import { Icon } from "./Icon";
import { DAY_LONG, DAY_ORDER, scheduleLines, time12, todayKey } from "@/lib/format";
import type { Day, Doctor, Phone } from "@/lib/types";
import { useClientValue } from "@/lib/useClientValue";

type Props = {
  doctors: Doctor[];
  departments: { id: string; name: string }[];
  initialId?: string;
  lang: "en" | "fil";
  phone: Phone;
};

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function DoctorDirectory({ doctors, departments, initialId, lang, phone }: Props) {
  const fil = lang === "fil";
  const uid = useId();
  const specialties = useMemo(() => [...new Set(doctors.map((d) => d.specialty))].sort(), [doctors]);
  const [q, setQ] = useState("");
  const [specialty, setSpecialty] = useState("all");
  const [day, setDay] = useState<Day | "all">("all");
  const [hmoOnly, setHmoOnly] = useState(false);
  const [selected, setSelected] = useState<Doctor | null>(() => doctors.find((d) => d.id === initialId) ?? null);
  const today = useClientValue(todayKey);

  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const router = useRouter();

  // Closing a profile that was opened from a /doctors?d=<id> link also drops ?d= from the URL,
  // so a reload does not open the dialog again.
  const closeDialog = () => {
    setSelected(null);
    const params = new URLSearchParams(window.location.search);
    if (params.has("d")) {
      params.delete("d");
      const rest = params.toString();
      router.replace(`${window.location.pathname}${rest ? `?${rest}` : ""}`, { scroll: false });
    }
  };
  const closeRefFn = useRef(closeDialog);
  useEffect(() => {
    closeRefFn.current = closeDialog;
  });

  // Dialog behaviour: focus moves in, Esc closes, Tab stays inside, page behind does not scroll,
  // and focus returns to the card that opened it (or, after a deep-link open, to that doctor's card).
  useEffect(() => {
    if (!selected) return;
    const opener = openerRef.current;
    const id = selected.id;
    const root = document.documentElement;
    const prevOverflow = root.style.overflow;
    root.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeRefFn.current();
        return;
      }
      if (e.key !== "Tab") return;
      const panel = panelRef.current;
      if (!panel) return;
      const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || !panel.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !panel.contains(active))) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      root.style.overflow = prevOverflow;
      if (opener && opener.isConnected) opener.focus();
      else document.querySelector<HTMLElement>(`[data-doctor-id="${CSS.escape(id)}"]`)?.focus();
    };
  }, [selected]);

  const list = doctors.filter((d) => {
    const term = q.trim().toLowerCase();
    if (term && !`${d.name} ${d.specialty} ${d.bio}`.toLowerCase().includes(term)) return false;
    if (specialty !== "all" && d.specialty !== specialty) return false;
    if (day !== "all" && !d.schedule.some((s) => s.day === day)) return false;
    if (hmoOnly && !d.acceptsHmo) return false;
    return true;
  });

  const dept = (id: string) => departments.find((x) => x.id === id)?.name ?? "";
  const clearFilters = () => {
    setQ("");
    setSpecialty("all");
    setDay("all");
    setHmoOnly(false);
  };
  const filtered = q.trim() !== "" || specialty !== "all" || day !== "all" || hmoOnly;
  const nameId = `${uid}-doc-name`;
  const todayWord = fil ? "ngayon" : "today";

  return (
    <section className="container-page pb-16 md:pb-24" aria-label={fil ? "Direktoryo ng doktor" : "Doctor directory"}>
      {/* Filters: sticky only on large, tall screens, so phones and short laptops keep the screen for results. */}
      <form
        role="search"
        aria-label={fil ? "Salain ang mga doktor" : "Filter doctors"}
        onSubmit={(e) => e.preventDefault()}
        className="card relative z-20 -mt-8 mb-8 !rounded-3xl p-4 shadow-lift md:p-6 lg:bg-surface/95 lg:backdrop-blur-xl [@media(min-width:1024px)_and_(min-height:900px)]:sticky [@media(min-width:1024px)_and_(min-height:900px)]:top-[84px]"
      >
        <div className="grid items-end gap-4 md:grid-cols-[1.4fr_1fr_auto]">
          <div>
            <label htmlFor={`${uid}-q`} className="label">{fil ? "Maghanap ng doktor" : "Search doctors"}</label>
            <div className="relative">
              <Icon name="search" size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-subtle" />
              <input
                id={`${uid}-q`}
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={fil ? "Pangalan o espesyalidad" : "Name or specialty"}
                className="field !pl-10"
                autoComplete="off"
              />
            </div>
          </div>
          <div>
            <label htmlFor={`${uid}-spec`} className="label">{fil ? "Espesyalidad" : "Specialty"}</label>
            <select id={`${uid}-spec`} value={specialty} onChange={(e) => setSpecialty(e.target.value)} className="field">
              <option value="all">{fil ? "Lahat ng espesyalidad" : "All specialties"}</option>
              {specialties.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-[0.9rem] border-[1.5px] border-field bg-surface px-4 text-base font-semibold text-ink transition hover:border-blue hover:bg-mist">
            <input type="checkbox" checked={hmoOnly} onChange={(e) => setHmoOnly(e.target.checked)} className="h-5 w-5 shrink-0 accent-action" />
            {fil ? "Tumatanggap ng HMO" : "Accepts HMO"}
          </label>
        </div>
        <fieldset className="mt-4">
          <legend className="label">{fil ? "Araw ng clinic" : "Clinic day"}</legend>
          <div className="flex flex-wrap gap-2">
            {(["all", ...DAY_ORDER] as const).map((d) => {
              const on = day === d;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDay(d)}
                  aria-pressed={on}
                  title={d === "all" ? undefined : DAY_LONG[d]}
                  className={`chip relative ${on ? "!border-action !bg-action !text-white" : "hover:!border-blue hover:!text-blue"}`}
                >
                  {on ? <Icon name="check" size={16} className="-ml-1" /> : null}
                  <span className={on ? "font-extrabold" : "font-semibold"}>
                    {d === "all" ? (fil ? "Anumang araw" : "Any day") : d}
                  </span>
                  {d !== "all" ? <span className="visually-hidden">{DAY_LONG[d]}</span> : null}
                  {d === today ? <span className={`text-[13px] font-semibold ${on ? "text-white" : "text-subtle"}`}>({todayWord})</span> : null}
                </button>
              );
            })}
          </div>
        </fieldset>
      </form>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-base font-semibold text-muted" role="status" aria-live="polite" aria-atomic="true">
          {list.length} {fil ? "doktor" : list.length === 1 ? "doctor" : "doctors"}
          {filtered ? <span className="visually-hidden"> {fil ? "ang tugma sa filter" : "match your filters"}</span> : null}
        </p>
        <span className="sample-tag">{fil ? "Sample na listahan para sa preview" : "Sample directory for this preview"}</span>
      </div>

      {list.length ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((d) => {
            const inToday = today ? d.schedule.some((s) => s.day === today) : false;
            const cardId = `${uid}-card-${d.id}`;
            return (
              <li key={d.id} className="flex">
                <button
                  type="button"
                  data-doctor-id={d.id}
                  aria-labelledby={`${cardId}-name ${cardId}-view`}
                  aria-describedby={`${cardId}-spec`}
                  onClick={(e) => {
                    openerRef.current = e.currentTarget;
                    setSelected(d);
                  }}
                  aria-haspopup="dialog"
                  className="card group flex w-full flex-col !rounded-3xl p-5 text-left transition hover:-translate-y-0.5 hover:border-blue hover:shadow-lift md:p-6"
                >
                  <span className="flex items-start gap-4">
                    <span aria-hidden="true" className="flex shrink-0 rounded-full bg-surface p-1 ring-1 ring-line"><DoctorAvatar doctor={d} size={64} /></span>
                    <span className="min-w-0">
                      <span id={`${cardId}-name`} className="block text-lg font-bold leading-snug text-ink group-hover:text-blue">{d.name}</span>
                      <span id={`${cardId}-spec`} className="mt-1 block text-base font-semibold text-blue">{d.specialty}</span>
                      <span className="mt-0.5 block text-base text-subtle">{d.credentials}</span>
                    </span>
                  </span>
                  <span className="mt-4 grid gap-1.5 rounded-2xl bg-mist/70 p-3 text-base text-muted">
                    {scheduleLines(d.schedule).map((s) => (
                      <span key={s.days} className="flex items-start gap-2">
                        <Icon name="calendar" size={16} className="mt-1 shrink-0 text-blue" />
                        <span><b className="font-semibold text-ink">{s.days}</b> · {s.hours}</span>
                      </span>
                    ))}
                    <span className="flex items-start gap-2"><Icon name="pin" size={16} className="mt-1 shrink-0 text-blue" /> {d.room}</span>
                  </span>
                  <span className="mt-4 flex flex-1 flex-wrap content-start gap-2">
                    {inToday ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-mint-soft px-3 py-1 text-sm font-bold text-ok">
                        <Icon name="check" size={14} /> {fil ? "May clinic ngayon" : "In clinic today"}
                      </span>
                    ) : null}
                    {d.acceptsHmo ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-mist px-3 py-1 text-sm font-bold text-blue">
                        <Icon name="shield" size={14} /> HMO
                      </span>
                    ) : null}
                  </span>
                  <span className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4 text-base font-bold text-blue">
                    <span id={`${cardId}-view`}>{fil ? "Tingnan ang profile" : "View profile"}</span>
                    <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-action text-white transition-transform group-hover:translate-x-0.5">
                      <Icon name="arrow" size={16} />
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="card grid place-items-center gap-3 p-10 text-center md:p-12">
          <Icon name="search" size={32} className="text-subtle" />
          <p className="text-lg font-semibold text-ink">{fil ? "Walang tugma." : "No doctors match those filters."}</p>
          <button type="button" className="btn btn-ghost" onClick={clearFilters}>
            {fil ? "I-reset ang filter" : "Clear filters"}
          </button>
        </div>
      )}

      {/* Profile dialog */}
      {selected ? (
        <div className="fixed inset-0 z-[80] flex items-end justify-center md:items-center md:p-6">
          <div aria-hidden="true" className="absolute inset-0 bg-navy/70 backdrop-blur-sm" style={{ animation: "fade 0.25s both" }} onClick={closeDialog} />
          <div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={nameId}
            className="relative max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-surface shadow-lift md:rounded-3xl"
            style={{ animation: "rise 0.35s var(--ease-out-soft) both" }}
          >
            <div className="hero-bg relative flex items-end gap-4 p-6 pb-6 pr-16 text-white sm:gap-5 md:p-7 md:pr-16">
              <span aria-hidden="true" className="flex shrink-0"><DoctorAvatar doctor={selected} size={88} /></span>
              <div className="relative min-w-0">
                <h2 id={nameId} className="text-xl font-extrabold leading-tight text-white md:text-2xl">{selected.name}</h2>
                <p className="mt-1 font-semibold text-white">{selected.specialty}</p>
                <p className="text-[15px] text-white/85">{selected.credentials} · {dept(selected.departmentId)}</p>
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={closeDialog}
                className="absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-full border border-white/40 bg-white/15 text-white transition hover:bg-white/25"
                aria-label={fil ? "Isara" : "Close"}
              >
                <Icon name="x" size={20} />
              </button>
            </div>
            <div className="grid gap-6 p-6 md:p-7">
              <p className="text-[17px] leading-relaxed text-muted">{selected.bio}</p>
              <div>
                <h3 className="text-sm font-bold uppercase tracking-[0.12em] text-blue">{fil ? "Iskedyul ng clinic" : "Clinic schedule"}</h3>
                <ul className="mt-3 grid grid-cols-7 gap-1.5">
                  {DAY_ORDER.map((d) => {
                    const slot = selected.schedule.find((s) => s.day === d);
                    const isToday = d === today;
                    const label = `${DAY_LONG[d]}${isToday ? ` (${todayWord})` : ""}: ${
                      slot ? `${fil ? "may clinic" : "clinic"} ${time12(slot.start)}–${time12(slot.end)}` : fil ? "walang clinic" : "no clinic"
                    }`;
                    return (
                      <li
                        key={d}
                        className={`relative grid min-h-14 place-items-center rounded-xl border-[1.5px] px-0.5 py-2 text-center ${
                          slot ? "border-action bg-action text-white" : "border-line bg-mist text-subtle"
                        } ${isToday ? "outline outline-[3px] outline-offset-2 outline-ring" : ""}`}
                      >
                        <span className="visually-hidden">{label}</span>
                        <span aria-hidden="true" className={`text-xs ${isToday ? "font-extrabold underline underline-offset-2" : "font-bold"}`}>{d}</span>
                        <span aria-hidden="true" className="mt-0.5">
                          {slot ? <Icon name="check" size={14} /> : <span className="text-sm font-bold leading-none">–</span>}
                        </span>
                      </li>
                    );
                  })}
                </ul>
                <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-subtle">
                  <span className="inline-flex items-center gap-1"><Icon name="check" size={14} /> {fil ? "May clinic" : "Clinic day"}</span>
                  <span>– {fil ? "Walang clinic" : "No clinic"}</span>
                  {today ? <span>{fil ? "May guhit sa ilalim: ngayon" : "Underlined: today"}</span> : null}
                </p>
                <div className="mt-4 grid gap-1.5 text-base">
                  {scheduleLines(selected.schedule).map((s) => (
                    <p key={s.days} className="flex items-start gap-2 text-ink">
                      <Icon name="calendar" size={16} className="mt-1 shrink-0 text-blue" />
                      <span><b className="font-semibold">{s.days}</b> · {s.hours}</span>
                    </p>
                  ))}
                  <p className="flex items-start gap-2 text-muted"><Icon name="pin" size={16} className="mt-1 shrink-0 text-blue" /> {selected.room}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link href={`/appointment?doctor=${selected.id}`} className="btn btn-primary flex-1">{fil ? "Magpa-appointment" : "Request appointment"}</Link>
                <a href={`tel:${phone.tel}`} className="btn btn-ghost flex-1"><Icon name="phone" size={16} /> {fil ? "Tumawag" : "Call"}</a>
              </div>
              <p className="text-base text-subtle">{fil ? "Sample na doktor para sa preview na ito. Mainam na tumawag para makumpirma ang iskedyul." : "Sample doctor for this preview. Please call ahead to confirm the schedule."}</p>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
