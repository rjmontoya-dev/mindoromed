"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { DoctorAvatar } from "./Blocks";
import { Icon } from "./Icon";
import { DAY_LONG, DAY_ORDER, scheduleLines, todayKey } from "@/lib/format";
import type { Day, Doctor, Phone } from "@/lib/types";
import { useClientValue } from "@/lib/useClientValue";

type Props = {
  doctors: Doctor[];
  departments: { id: string; name: string }[];
  initialId?: string;
  lang: "en" | "fil";
  phone: Phone;
};

export function DoctorDirectory({ doctors, departments, initialId, lang, phone }: Props) {
  const fil = lang === "fil";
  const specialties = useMemo(() => [...new Set(doctors.map((d) => d.specialty))].sort(), [doctors]);
  const [q, setQ] = useState("");
  const [specialty, setSpecialty] = useState("all");
  const [day, setDay] = useState<Day | "all">("all");
  const [hmoOnly, setHmoOnly] = useState(false);
  const [selected, setSelected] = useState<Doctor | null>(() => doctors.find((d) => d.id === initialId) ?? null);
  const today = useClientValue(todayKey);

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSelected(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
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

  return (
    <section className="container-page pb-24">
      {/* Filters */}
      <div className="sticky top-[72px] z-20 -mx-5 -mt-8 mb-8 bg-cloud/90 px-5 pb-4 pt-4 backdrop-blur-xl md:mx-0 md:rounded-3xl md:border md:border-line md:bg-white/90 md:p-4 md:shadow-soft">
        <div className="grid gap-3 md:grid-cols-[1.4fr_1fr_auto]">
          <label className="relative">
            <span className="sr-only">{fil ? "Maghanap" : "Search"}</span>
            <Icon name="search" size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={fil ? "Pangalan o espesyalidad" : "Name or specialty"} className="field !pl-10" />
          </label>
          <select value={specialty} onChange={(e) => setSpecialty(e.target.value)} className="field" aria-label={fil ? "Espesyalidad" : "Specialty"}>
            <option value="all">{fil ? "Lahat ng espesyalidad" : "All specialties"}</option>
            {specialties.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <label className="flex min-h-[2.875rem] cursor-pointer items-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-semibold text-navy">
            <input type="checkbox" checked={hmoOnly} onChange={(e) => setHmoOnly(e.target.checked)} className="h-4 w-4 accent-[#1b2a6b]" />
            {fil ? "Tumatanggap ng HMO" : "Accepts HMO"}
          </label>
        </div>
        <div className="mt-3 flex gap-2 overflow-x-auto [scrollbar-width:none]" role="group" aria-label={fil ? "Araw" : "Day"}>
          {(["all", ...DAY_ORDER] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDay(d)}
              aria-pressed={day === d}
              className={`shrink-0 rounded-full px-4 py-2 text-[13px] font-bold transition ${day === d ? "bg-navy text-white" : "bg-mist text-navy hover:bg-glass/60"}`}
            >
              {d === "all" ? (fil ? "Anumang araw" : "Any day") : d}
              {d === today ? <span className="ml-1.5 text-[10px] font-semibold opacity-70">{fil ? "ngayon" : "today"}</span> : null}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-5 flex items-center justify-between gap-4">
        <p className="text-sm font-semibold text-muted" aria-live="polite">
          {list.length} {fil ? "doktor" : list.length === 1 ? "doctor" : "doctors"}
        </p>
        <span className="sample-tag">{fil ? "Sample na listahan para sa preview" : "Sample directory for this preview"}</span>
      </div>

      {list.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((d) => {
            const inToday = today ? d.schedule.some((s) => s.day === today) : false;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => setSelected(d)}
                className="card group flex flex-col p-5 text-left transition hover:-translate-y-1 hover:border-sky hover:shadow-lift"
                style={{ animation: "rise 0.45s var(--ease-out-soft) both" }}
              >
                <div className="flex items-start gap-4">
                  <DoctorAvatar doctor={d} size={68} />
                  <div className="min-w-0">
                    <p className="font-bold leading-tight text-ink group-hover:text-blue">{d.name}</p>
                    <p className="mt-1 text-[13px] font-semibold text-blue">{d.specialty}</p>
                    <p className="mt-1 text-[12px] text-muted">{d.credentials}</p>
                  </div>
                </div>
                <div className="mt-4 grid gap-1.5 text-[13px] text-muted">
                  {scheduleLines(d.schedule).map((s) => (
                    <p key={s.days} className="flex items-start gap-2"><Icon name="calendar" size={15} className="mt-0.5 shrink-0 text-blue" /> <span><b className="font-semibold text-ink">{s.days}</b> · {s.hours}</span></p>
                  ))}
                  <p className="flex items-center gap-2"><Icon name="pin" size={15} className="shrink-0 text-blue" /> {d.room}</p>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {inToday ? <span className="rounded-full bg-[#e3f6ef] px-2.5 py-1 text-[11px] font-bold text-ok">{fil ? "May clinic ngayon" : "In clinic today"}</span> : null}
                  {d.acceptsHmo ? <span className="rounded-full bg-mist px-2.5 py-1 text-[11px] font-bold text-navy">HMO</span> : null}
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="card grid place-items-center gap-3 p-12 text-center">
          <Icon name="search" size={32} className="text-muted" />
          <p className="font-semibold">{fil ? "Walang tugma." : "No doctors match those filters."}</p>
          <button type="button" className="btn btn-ghost" onClick={() => { setQ(""); setSpecialty("all"); setDay("all"); setHmoOnly(false); }}>
            {fil ? "I-reset ang filter" : "Clear filters"}
          </button>
        </div>
      )}

      {/* Profile drawer */}
      {selected ? (
        <div className="fixed inset-0 z-[80] flex items-end justify-center md:items-center" role="dialog" aria-modal="true" aria-label={selected.name}>
          <div className="absolute inset-0 bg-ink/50 backdrop-blur-sm" style={{ animation: "fade 0.3s both" }} onClick={() => setSelected(null)} />
          <div className="relative max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-[2rem] bg-white shadow-lift md:rounded-[2rem]" style={{ animation: "rise 0.45s var(--ease-out-soft) both" }}>
            <div className="hero-bg relative flex items-end gap-5 p-7 pb-6 text-white">
              <div className="petal-pattern absolute inset-0 opacity-40" />
              <DoctorAvatar doctor={selected} size={96} />
              <div className="relative">
                <p className="text-xl font-extrabold leading-tight">{selected.name}</p>
                <p className="mt-1 font-semibold text-gold">{selected.specialty}</p>
                <p className="text-sm text-white/70">{selected.credentials} · {dept(selected.departmentId)}</p>
              </div>
              <button type="button" onClick={() => setSelected(null)} className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-white/10 hover:bg-white/20" aria-label="Close">
                <Icon name="x" size={18} />
              </button>
            </div>
            <div className="grid gap-6 p-7">
              <p className="leading-relaxed text-muted">{selected.bio}</p>
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue">{fil ? "Iskedyul ng clinic" : "Clinic schedule"}</p>
                <div className="mt-3 grid grid-cols-7 gap-1.5">
                  {DAY_ORDER.map((d) => {
                    const slot = selected.schedule.find((s) => s.day === d);
                    return (
                      <div key={d} className={`rounded-xl p-2 text-center ${slot ? "bg-navy text-white" : "bg-mist text-muted"} ${d === today ? "ring-2 ring-gold" : ""}`} title={slot ? `${DAY_LONG[d]}` : ""}>
                        <p className="text-[11px] font-bold">{d}</p>
                        <p className="mt-1 text-[10px] leading-tight">{slot ? "●" : "–"}</p>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-3 grid gap-1 text-sm">
                  {scheduleLines(selected.schedule).map((s) => <p key={s.days}><b>{s.days}</b> · {s.hours}</p>)}
                  <p className="text-muted">{selected.room}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link href={`/appointment?doctor=${selected.id}`} className="btn btn-primary flex-1">{fil ? "Magpa-appointment" : "Request appointment"}</Link>
                <a href={`tel:${phone.tel}`} className="btn btn-ghost flex-1"><Icon name="phone" size={16} /> {fil ? "Tumawag" : "Call"}</a>
              </div>
              <p className="text-xs text-muted">{fil ? "Sample na doktor para sa preview na ito. Mainam na tumawag para makumpirma ang iskedyul." : "Sample doctor for this preview. Please call ahead to confirm the schedule."}</p>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
