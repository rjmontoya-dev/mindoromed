"use client";

import { useId, useMemo, useRef, useState } from "react";
import { Callout, EmptyState, HeroPanel } from "./Blocks";
import { DotField } from "./Decor";
import { Icon } from "./Icon";
import { EyebrowNum } from "./motion/SectionTitle";
import { DoctorCard, type HmoLogo } from "./pages/doctors/DoctorCard";
import { isStockPortrait } from "./pages/doctors/schedule";
import { deptName } from "@/lib/deptNames";
import { DAY_LABELS } from "@/lib/doctors";
import { DAY_ORDER } from "@/lib/format";
import { DOCTOR_PHOTO_NOTE } from "@/lib/media";
import type { Day, Doctor } from "@/lib/types";
import { LINK_HOVER } from "@/components/site/Links";

type Props = {
  doctors: Doctor[];
  departments: { id: string; name: string }[];
  lang: "en" | "fil";
  /** Accepted payers' logos for the cards (verified payers only). */
  hmoLogos?: HmoLogo[];
  /** Clinic appointments line (empty state "Call the clinic"). */
  clinic?: { tel: string; display: string };
  /** Extra search words per doctor id (condition names in EN and FIL), built on the server. */
  searchExtra?: Record<string, string>;
  /** Optional starting filters, e.g. from /doctors?q=...&dept=dep-im&specialty=Cardiology&day=Tue&hmo=1 */
  initialQuery?: string;
  initialDepartment?: string;
  initialSpecialty?: string;
  initialDay?: Day;
  initialHmo?: boolean;
};

/**
 * Doctor directory: a glass filter panel that overlaps the directory hero (search, department,
 * specialty, clinic day, "Accepts HMO" switch), the page's one sample note, then the results grid.
 * Results update instantly; the count is announced in a polite status region.
 */
export function DoctorDirectory({
  doctors,
  departments,
  lang,
  hmoLogos = [],
  clinic,
  searchExtra = {},
  initialQuery = "",
  initialDepartment = "all",
  initialSpecialty = "all",
  initialDay,
  initialHmo = false,
}: Props) {
  const fil = lang === "fil";
  const uid = useId();
  const resultsRef = useRef<HTMLHeadingElement>(null);

  const deptNameOf = (id: string) => deptName(departments.find((x) => x.id === id)?.name ?? "", fil);
  const deptOptions = useMemo(() => departments.filter((dep) => doctors.some((d) => d.departmentId === dep.id)), [departments, doctors]);
  const validDept = deptOptions.some((d) => d.id === initialDepartment) ? initialDepartment : "all";

  const [q, setQ] = useState(initialQuery);
  const [dept, setDept] = useState(validDept);
  const [specialty, setSpecialty] = useState(initialSpecialty);
  const [day, setDay] = useState<Day | "all">(initialDay ?? "all");
  const [hmoOnly, setHmoOnly] = useState(initialHmo);

  // Specialty choices follow the chosen department.
  const specOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const d of doctors) {
      if (dept !== "all" && d.departmentId !== dept) continue;
      if (!map.has(d.specialty)) map.set(d.specialty, fil && d.specialtyFil ? d.specialtyFil : d.specialty);
    }
    return [...map.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [doctors, dept, fil]);
  const activeSpecialty = specialty === "all" || specOptions.some(([v]) => v === specialty) ? specialty : "all";
  const specLabel = specOptions.find(([v]) => v === activeSpecialty)?.[1] ?? activeSpecialty;

  const term = q.trim().toLowerCase();
  const list = doctors.filter((d) => {
    if (term) {
      const hay = [d.name, d.specialty, d.specialtyFil, d.title, d.titleFil, d.bio, deptNameOf(d.departmentId), departments.find((x) => x.id === d.departmentId)?.name, searchExtra[d.id], ...(d.expertise ?? []), ...(d.expertiseFil ?? [])]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!hay.includes(term)) return false;
    }
    if (dept !== "all" && d.departmentId !== dept) return false;
    if (activeSpecialty !== "all" && d.specialty !== activeSpecialty) return false;
    if (day !== "all" && !d.schedule.some((s) => s.day === day)) return false;
    if (hmoOnly && !d.acceptsHmo) return false;
    return true;
  });

  const dayName = (d: Day) => (fil ? DAY_LABELS[d].fil : DAY_LABELS[d].en);
  const dayShort = (d: Day) => (fil ? DAY_LABELS[d].filShort : DAY_LABELS[d].enShort);
  const showNote = doctors.some((d) => d.sample || isStockPortrait(d));

  /** Removing a filter chip unmounts it: keep keyboard focus on the results heading. */
  const focusResults = () => resultsRef.current?.focus();

  const active: { key: string; label: string; clear: () => void }[] = [];
  if (term) active.push({ key: "q", label: `“${q.trim()}”`, clear: () => setQ("") });
  if (dept !== "all") active.push({ key: "dept", label: deptNameOf(dept), clear: () => setDept("all") });
  if (activeSpecialty !== "all") active.push({ key: "spec", label: specLabel, clear: () => setSpecialty("all") });
  if (day !== "all") active.push({ key: "day", label: dayName(day), clear: () => setDay("all") });
  if (hmoOnly) active.push({ key: "hmo", label: fil ? "Tumatanggap ng HMO" : "Accepts HMO", clear: () => setHmoOnly(false) });
  const filtered = active.length > 0;

  const clearFilters = () => {
    setQ("");
    setDept("all");
    setSpecialty("all");
    setDay("all");
    setHmoOnly(false);
  };

  const countWord = fil ? "doktor" : list.length === 1 ? "doctor" : "doctors";

  return (
    <>
      {/* ---------- Filter panel (glass, overlapping the hero) ---------- */}
      <HeroPanel>
        <form role="search" aria-label={fil ? "Maghanap ng doktor" : "Find a doctor"} onSubmit={(e) => e.preventDefault()}>
          <div className="grid items-end gap-3 md:grid-cols-2 md:gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)]">
            <div className="float-field md:col-span-2 lg:col-span-1" data-icon="">
              <input
                id={`${uid}-q`}
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder=" "
                className="field"
                autoComplete="off"
                enterKeyHint="search"
              />
              <label htmlFor={`${uid}-q`}>{fil ? "Pangalan, espesyalidad o kondisyon" : "Name, specialty or condition"}</label>
              <Icon name="search" size={20} className="float-icon" />
            </div>
            <div className="min-w-0">
              <label htmlFor={`${uid}-dept`} className="label">
                {fil ? "Departamento" : "Department"}
              </label>
              <select id={`${uid}-dept`} value={dept} onChange={(e) => setDept(e.target.value)} className="field min-h-14">
                <option value="all">{fil ? "Lahat ng departamento" : "All departments"}</option>
                {deptOptions.map((d) => (
                  <option key={d.id} value={d.id}>
                    {deptName(d.name, fil)}
                  </option>
                ))}
              </select>
            </div>
            <div className="min-w-0">
              <label htmlFor={`${uid}-spec`} className="label">
                {fil ? "Espesyalidad" : "Specialty"}
              </label>
              <select id={`${uid}-spec`} value={activeSpecialty} onChange={(e) => setSpecialty(e.target.value)} className="field min-h-14">
                <option value="all">{fil ? "Lahat ng espesyalidad" : "All specialties"}</option>
                {specOptions.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-4 border-t border-line pt-5 lg:flex-row lg:items-end lg:justify-between">
            <fieldset className="min-w-0">
              <legend className="label">{fil ? "Araw ng clinic" : "Clinic day"}</legend>
              {/* Scrolls sideways inside its own box on phones; the page never scrolls sideways. */}
              <div className="-mx-1 max-w-full overflow-x-auto overscroll-x-contain px-1 py-1">
                <div className="segmented segmented--row">
                  {(["all", ...DAY_ORDER] as const).map((d) => {
                    const on = day === d;
                    return (
                      <button key={d} type="button" onClick={() => setDay(d)} aria-pressed={on}>
                        <Icon name="check" size={16} className="seg-check" />
                        <span aria-hidden={d === "all" ? undefined : true}>{d === "all" ? (fil ? "Anumang araw" : "Any day") : dayShort(d)}</span>
                        {d !== "all" ? <span className="visually-hidden">{dayName(d)}</span> : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            </fieldset>

            <label className="flex min-h-12 shrink-0 cursor-pointer items-center gap-3 self-start rounded-full py-1 pr-2 text-base font-semibold text-ink lg:self-auto">
              <input type="checkbox" role="switch" checked={hmoOnly} onChange={(e) => setHmoOnly(e.target.checked)} className="peer sr-only" />
              <span
                aria-hidden="true"
                className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full p-1 ring-1 ring-inset ring-black/5 peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring motion-ok:transition-colors ${
                  hmoOnly ? "bg-action" : "bg-field"
                }`}
              >
                <span
                  className={`grid h-6 w-6 place-items-center rounded-full bg-white text-blue shadow-soft motion-ok:transition-transform ${hmoOnly ? "translate-x-6" : ""}`}
                >
                  {hmoOnly ? <Icon name="check" size={14} strokeWidth={2.6} /> : null}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Icon name="card" size={18} className="text-blue" />
                {fil ? "Tumatanggap ng HMO lang" : "Accepts HMO only"}
              </span>
            </label>
          </div>
        </form>
      </HeroPanel>

      {showNote ? (
        <div className="container-page mt-5">
          <Callout tone="sample">{fil ? DOCTOR_PHOTO_NOTE.fil : DOCTOR_PHOTO_NOTE.en}</Callout>
        </div>
      ) : null}

      {/* ---------- Results ---------- */}
      <div className="relative isolate">
        <DotField />
        <section id="doctor-results" aria-labelledby="doctor-results-title" className="container-page scroll-mt-28 pb-[clamp(4rem,8vw,6rem)] pt-[clamp(2.5rem,5vw,4rem)]">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
            <div className="min-w-0">
              <EyebrowNum index="01">{fil ? "Direktoryo" : "Directory"}</EyebrowNum>
              <h2 id="doctor-results-title" ref={resultsRef} tabIndex={-1} className="title-card mt-2 text-ink focus-visible:outline-offset-4">
                {filtered ? (fil ? "Mga tugmang doktor" : "Matching doctors") : fil ? "Lahat ng doktor" : "All doctors"}
              </h2>
            </div>
            <p className="text-lg font-bold tabular-nums text-ink" role="status" aria-live="polite" aria-atomic="true">
              {list.length} {countWord}
              {filtered ? <span className="font-semibold text-muted"> {fil ? "ang tugma" : "match"}</span> : null}
            </p>
          </div>

          {filtered ? (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-[0.9375rem] font-semibold text-muted">{fil ? "Mga filter:" : "Filters:"}</span>
              <ul className="flex flex-wrap gap-2">
                {active.map((a) => (
                  <li key={a.key}>
                    <button
                      type="button"
                      onClick={() => {
                        a.clear();
                        focusResults();
                      }}
                      className="chip gap-1.5 !bg-mist hover:!border-blue hover:!text-blue"
                    >
                      <span className="visually-hidden">{fil ? "Alisin ang filter:" : "Remove filter:"} </span>
                      <span className="max-w-[16rem] truncate">{a.label}</span>
                      <Icon name="x" size={16} className="shrink-0" />
                    </button>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => {
                  clearFilters();
                  focusResults();
                }}
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-[0.9375rem] font-bold text-blue ${LINK_HOVER}`}
              >
                {fil ? "I-clear lahat" : "Clear all"}
              </button>
            </div>
          ) : null}

          {list.length ? (
            <ul className="mt-8 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 lg:gap-5 xl:grid-cols-4">
              {list.map((d, i) => (
                <li key={d.id} className="flex min-w-0">
                  <DoctorCard doctor={d} fil={fil} department={deptNameOf(d.departmentId)} hmoLogos={hmoLogos} revealIndex={i} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              className="mt-8"
              headingLevel={3}
              icon="search"
              title={fil ? "Walang doktor na tugma sa filter" : "No doctors match those filters"}
              body={fil ? "Subukan ang ibang pangalan o espesyalidad, o i-clear ang mga filter." : "Try another name or specialty, or clear the filters."}
              actions={
                <>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      clearFilters();
                      focusResults();
                    }}
                  >
                    <Icon name="x" size={18} /> {fil ? "I-clear ang filter" : "Clear filters"}
                  </button>
                  {clinic ? (
                    <a href={`tel:${clinic.tel}`} className="btn btn-ghost">
                      <Icon name="phone" size={18} /> {fil ? "Tumawag sa clinic" : "Call the clinic"} <span className="tabular-nums">{clinic.display}</span>
                    </a>
                  ) : null}
                </>
              }
            />
          )}
        </section>
      </div>
    </>
  );
}
