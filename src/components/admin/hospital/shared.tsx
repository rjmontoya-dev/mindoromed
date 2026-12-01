"use client";

// Small pieces shared by every hospital screen (patients, ER, admissions, billing, cashier, census).

import Link from "next/link";
import { useCallback, useState } from "react";
import { api } from "@/lib/admin/client";
import { TRIAGE, age, fullName, peso } from "@/lib/hospital/billing";
import type { Account } from "@/lib/hospital/queries";
import type { EncounterStatus, EncounterType, Patient, PriceItem } from "@/lib/hospital/types";
import { Pill, type Tone } from "../ui";

export type { Account };

export function Money({ value, strong, tone }: { value: number; strong?: boolean; tone?: "auto" | "plain" }) {
  const color = tone === "auto" ? (value > 0 ? "text-er" : value < 0 ? "text-ok" : "text-muted") : "";
  return <span className={`tabular-nums ${strong ? "font-bold" : ""} ${color}`}>{peso(value)}</span>;
}

export function TriagePill({ level }: { level: number | null }) {
  if (!level || !TRIAGE[level]) return null;
  const t = TRIAGE[level];
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold" style={{ background: t.soft, color: t.color }}>
      <span className="h-2 w-2 rounded-full" style={{ background: t.color }} />
      {level} · {t.label}
    </span>
  );
}

const STATUS: Record<EncounterStatus, { label: string; tone: Tone }> = {
  open: { label: "Open", tone: "blue" },
  admitted: { label: "Admitted", tone: "navy" },
  discharged: { label: "Discharged", tone: "green" },
  closed: { label: "Closed", tone: "neutral" },
  cancelled: { label: "Cancelled", tone: "red" },
};

export function StatusPill({ status }: { status: EncounterStatus }) {
  return <Pill tone={STATUS[status].tone} dot>{STATUS[status].label}</Pill>;
}

const TYPE: Record<EncounterType, { label: string; tone: Tone }> = { ER: { label: "ER", tone: "red" }, OPD: { label: "Clinic", tone: "purple" }, INPATIENT: { label: "Inpatient", tone: "navy" } };

export function TypePill({ type }: { type: EncounterType }) {
  return <Pill tone={TYPE[type].tone}>{TYPE[type].label}</Pill>;
}

type PatientLike = Pick<Patient, "id" | "hospitalNo" | "lastName" | "firstName" | "middleName" | "sex" | "birthDate"> & Partial<Pick<Patient, "allergies" | "seniorId" | "pwdId" | "hmoProvider">>;

/** Name, hospital number, age/sex and the flags billing and nurses must notice. */
export function PatientName({ p, link = true, size = "md" }: { p: PatientLike; link?: boolean; size?: "sm" | "md" | "lg" }) {
  const name = fullName(p);
  const big = size === "lg" ? "text-xl" : size === "sm" ? "text-sm" : "text-[0.95rem]";
  return (
    <span className="min-w-0">
      {link ? (
        <Link href={`/admin/patients/${p.id}`} className={`block truncate font-bold text-ink hover:text-blue ${big}`}>{name}</Link>
      ) : (
        <span className={`block truncate font-bold text-ink ${big}`}>{name}</span>
      )}
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
        <span className="font-mono">{p.hospitalNo}</span>
        <span>{age(p.birthDate)} · {p.sex}</span>
        {p.seniorId ? <Pill tone="amber">Senior</Pill> : null}
        {p.pwdId ? <Pill tone="amber">PWD</Pill> : null}
        {p.hmoProvider ? <Pill tone="green">{p.hmoProvider}</Pill> : null}
        {p.allergies ? <Pill tone="red">Allergy: {p.allergies}</Pill> : null}
      </span>
    </span>
  );
}

/** POST an action to a visit and report errors in one place. */
export function useVisitAction(encounterId: string, onDone?: () => void) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const send = useCallback(
    async <T,>(action: string, body: Record<string, unknown> = {}): Promise<T | null> => {
      setBusy(action);
      setError("");
      try {
        const result = await api<T>(`/api/admin/hospital/encounters/${encounterId}`, { method: "POST", body: { action, ...body } });
        onDone?.();
        return result;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not save.");
        return null;
      } finally {
        setBusy(null);
      }
    },
    [encounterId, onDone],
  );
  return { send, busy, error, setError };
}

export type DoctorOption = { id: string; name: string; specialty: string; departmentId: string };
export type PriceList = { items: PriceItem[]; doctors: DoctorOption[] };

export function since(iso: string, now = Date.now()) {
  const mins = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  if (h < 48) return `${h} h ${mins % 60} min`;
  return `${Math.floor(h / 24)} d ${h % 24} h`;
}

export function when(iso: string) {
  return new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(iso));
}
