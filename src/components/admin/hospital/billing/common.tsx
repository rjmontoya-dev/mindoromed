"use client";

// Shared pieces for the billing screens (visit account, billing worklist, cashier).

import { useState, type ReactNode } from "react";
import { toCentavos, peso, METHOD_LABEL } from "@/lib/hospital/billing";
import type { PaymentMethod } from "@/lib/hospital/types";
import { Icon, type IconName } from "../../icons";

/** What the signed-in role may do on the billing screens. Built on the server with can(). */
export type Perms = { charges: boolean; billing: boolean; cashier: boolean; admissions: boolean; er: boolean; patients: boolean; chart: boolean; orders: boolean };

export function Section({ title, icon, actions, children, className = "" }: { title: string; icon?: IconName; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card p-5 md:p-6 ${className}`}>
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-bold text-ink">
          {icon && <Icon name={icon} size={18} className="text-blue" />}
          {title}
        </h2>
        {actions}
      </header>
      {children}
    </section>
  );
}

export function Field({ label, htmlFor, hint, children }: { label: string; htmlFor?: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <label className="label" htmlFor={htmlFor}>{label}</label>
      {children}
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

/** Text input for pesos that shows how the amount will be read. */
export function PesoInput({ id, value, onChange, placeholder = "0.00" }: { id: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  const parsed = value.trim() ? toCentavos(value) : null;
  return (
    <div>
      <div className="relative">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted">₱</span>
        <input id={id} inputMode="decimal" className="field pl-7 tabular-nums" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      </div>
      {value.trim() && parsed === null && <p className="mt-1 text-xs font-semibold text-er">Enter pesos like 1,250.50</p>}
    </div>
  );
}

export function MethodSelect({ id, value, onChange }: { id: string; value: PaymentMethod; onChange: (v: PaymentMethod) => void }) {
  return (
    <select id={id} className="field" value={value} onChange={(e) => onChange(e.target.value as PaymentMethod)}>
      {(Object.keys(METHOD_LABEL) as PaymentMethod[]).map((m) => (
        <option key={m} value={m}>{METHOD_LABEL[m]}</option>
      ))}
    </select>
  );
}

/** A small "Remove / Cancel receipt" control that asks for a reason before it acts. */
export function ConfirmWithReason({
  label,
  confirmLabel,
  prompt,
  busy,
  onConfirm,
}: {
  label: string;
  confirmLabel: string;
  prompt: string;
  busy?: boolean;
  onConfirm: (reason: string) => Promise<unknown> | void;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="rounded-lg px-2 py-1 text-xs font-semibold text-er transition hover:bg-er-soft">
        {label}
      </button>
    );
  }
  return (
    <form
      className="mt-2 flex w-full flex-wrap items-center gap-2 rounded-xl border border-[#f4c7cb] bg-er-soft p-2"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!reason.trim()) return;
        await onConfirm(reason.trim());
        setOpen(false);
        setReason("");
      }}
    >
      <label className="sr-only" htmlFor={`reason-${label}`}>{prompt}</label>
      <input id={`reason-${label}`} autoFocus className="field min-h-0 flex-1 py-1.5 text-sm" placeholder={prompt} value={reason} onChange={(e) => setReason(e.target.value)} />
      <button type="submit" disabled={!reason.trim() || busy} className="btn btn-er min-h-0 px-3 py-1.5 text-xs">{busy ? "Saving…" : confirmLabel}</button>
      <button type="button" onClick={() => setOpen(false)} className="btn btn-ghost min-h-0 px-3 py-1.5 text-xs">Keep</button>
    </form>
  );
}

export function SuccessNote({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="flex items-start gap-2 rounded-xl border border-[#bfe8d8] bg-[#e3f6ef] px-3 py-2 text-sm text-[#0b6b4e]">
      <Icon name="check" size={16} className="mt-0.5 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

/** Centavos → "1250.50" for prefilling peso inputs. */
export const pesoInput = (centavos: number) => (Math.max(0, centavos) / 100).toFixed(2);

export const plainPeso = peso;

/** Today's date in Manila plus n days, as YYYY-MM-DD. */
export function manilaDay(offsetDays = 0) {
  const d = new Date(Date.now() + offsetDays * 86_400_000);
  return d.toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });
}
