"use client";

// Building blocks shared by the front-desk screens: dialogs, doctor list, patient search, form fields.

import Link from "next/link";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { api } from "@/lib/admin/client";
import { useData, useEscape } from "../../hooks";
import { Icon } from "../../icons";
import { ErrorNote, Pill } from "../../ui";
import { PatientName, type DoctorOption, type PriceList } from "../shared";
import type { Patient } from "@/lib/hospital/types";

export type SearchPatient = Patient & { lastVisit: string | null; active: { id: string; encNo: string; type: string; status: string } | null };

export const manilaDay = (iso: string | Date = new Date()) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });

/** Centered dialog on desktop, bottom sheet on phones. */
export function Dialog({ title, subtitle, onClose, children, wide }: { title: string; subtitle?: ReactNode; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEscape(onClose, true);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" aria-label="Close" className="absolute inset-0 bg-ink/45 backdrop-blur-[2px]" onClick={onClose} />
      <div className={`animate-rise relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-lift sm:rounded-3xl ${wide ? "sm:max-w-3xl" : "sm:max-w-lg"}`}>
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-ink">{title}</h2>
            {subtitle ? <div className="mt-0.5 text-sm text-muted">{subtitle}</div> : null}
          </div>
          <button type="button" onClick={onClose} aria-label="Close dialog" className="rounded-lg p-2 text-muted hover:bg-mist hover:text-ink">
            <Icon name="close" size={20} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}

/** Doctors come with the price list endpoint. */
export function useDoctors() {
  const { data } = useData<PriceList>("/api/admin/hospital/price-list");
  return data?.doctors ?? [];
}

export function DoctorSelect({ value, onChange, doctors, id, required, placeholder = "Choose a doctor" }: { value: string; onChange: (v: string) => void; doctors: DoctorOption[]; id: string; required?: boolean; placeholder?: string }) {
  return (
    <select id={id} className="field" value={value} onChange={(e) => onChange(e.target.value)} required={required}>
      <option value="">{placeholder}</option>
      {doctors.map((d) => (
        <option key={d.id} value={d.id}>{d.name} · {d.specialty}</option>
      ))}
    </select>
  );
}

export function Field({ label, htmlFor, children, hint, className = "" }: { label: string; htmlFor: string; children: ReactNode; hint?: string; className?: string }) {
  return (
    <div className={className}>
      <label className="label" htmlFor={htmlFor}>{label}</label>
      {children}
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

/** Error box that adds a link to the account when billing clearance is the problem. */
export function ActionError({ message, encounterId }: { message: string; encounterId?: string }) {
  if (!message) return null;
  const clearance = /clearance|still owed/i.test(message);
  return (
    <div className="space-y-2">
      <ErrorNote message={message} />
      {clearance && encounterId ? (
        <Link href={`/admin/encounters/${encounterId}`} className="btn btn-gold w-full">
          <Icon name="receipt" size={16} /> Open account to settle
        </Link>
      ) : null}
    </div>
  );
}

/** Debounced patient search used when picking a patient for an arrival or admission. */
export function PatientSearch({ onPick, autoFocus, placeholder = "Search name, hospital no. or phone" }: { onPick: (p: SearchPatient) => void; autoFocus?: boolean; placeholder?: string }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<SearchPatient[] | null>(null);
  const [error, setError] = useState("");

  const search = useCallback(async (term: string) => {
    try {
      const { patients } = await api<{ patients: SearchPatient[] }>(`/api/admin/hospital/patients?q=${encodeURIComponent(term)}`);
      setResults(patients);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed.");
    }
  }, []);

  useEffect(() => {
    if (q.trim().length < 2) return;
    const t = window.setTimeout(() => void search(q.trim()), 250);
    return () => window.clearTimeout(t);
  }, [q, search]);

  const shown = q.trim().length >= 2 ? results : null;

  return (
    <div>
      <div className="relative">
        <Icon name="search" size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input className="field pl-9!" value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} autoFocus={autoFocus} aria-label="Search patients" />
      </div>
      {error ? <div className="mt-2"><ErrorNote message={error} /></div> : null}
      {shown ? (
        <ul className="mt-2 max-h-72 divide-y divide-line overflow-y-auto rounded-2xl border border-line">
          {shown.length === 0 ? <li className="px-4 py-3 text-sm text-muted">No patient found.</li> : null}
          {shown.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => onPick(p)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition hover:bg-mist">
                <PatientName p={p} link={false} size="sm" />
                <span className="ml-auto shrink-0">{p.active ? <Pill tone="blue">{p.active.encNo}</Pill> : null}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export const CONDITIONS = ["Improved", "Recovered", "Unchanged", "Transferred", "Died"];
