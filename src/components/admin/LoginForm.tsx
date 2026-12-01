"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api } from "@/lib/admin/client";
import type { Role } from "@/lib/types";
import { Icon, type IconName } from "./icons";
import { ErrorNote } from "./ui";

const DEMO: { role: Role; label: string; hint: string; icon: IconName }[] = [
  { role: "admin", label: "Enter as Hospital administrator", hint: "Management: census, reports, ops summary, users", icon: "shield" },
  { role: "admitting", label: "Enter as Admitting and ER desk", hint: "Register patients, ER arrivals, admit and discharge", icon: "userPlus" },
  { role: "nurse", label: "Enter as Nurse station", hint: "Vital signs, notes, medicines given, charges", icon: "bed" },
  { role: "doctor", label: "Enter as Doctor", hint: "Assessment, lab orders, admit and discharge orders", icon: "stethoscope" },
  { role: "medtech", label: "Enter as Medical technologist", hint: "Lab queue: receive, enter and release results", icon: "flask" },
  { role: "billing", label: "Enter as Billing and HMO", hint: "Charge check, PhilHealth and HMO, final statement", icon: "receipt" },
  { role: "cashier", label: "Enter as Cashier", hint: "Payments, receipts, shift close-out", icon: "wallet" },
  { role: "editor", label: "Enter as Editor", hint: "News, doctors, careers, feedback", icon: "pen" },
];

export function LoginForm({ demoMode }: { demoMode: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function signIn(key: string, body: Record<string, string>) {
    setBusy(key);
    setError("");
    try {
      await api("/api/admin/login", { method: "POST", body });
      router.replace("/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in.");
      setBusy(null);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void signIn("form", { email, password });
  }

  return (
    <div className="space-y-6">
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <div>
          <label className="label" htmlFor="email">Work email</label>
          <input id="email" type="email" autoComplete="username" className="field" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input id="password" type="password" autoComplete="current-password" className="field" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        {error && <ErrorNote message={error} />}
        <button type="submit" className="btn btn-primary w-full" disabled={busy !== null}>
          {busy === "form" ? "Signing in…" : "Sign in"}
        </button>
      </form>

      {demoMode && (
        <div>
          <div className="mb-3 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.14em] text-muted">
            <span className="h-px flex-1 bg-line" />
            Presentation shortcuts
            <span className="h-px flex-1 bg-line" />
          </div>
          <div className="space-y-2">
            {DEMO.map((d) => (
              <button
                key={d.role}
                type="button"
                disabled={busy !== null}
                onClick={() => void signIn(d.role, { demoRole: d.role })}
                className="group flex w-full items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3 text-left transition hover:border-sky hover:bg-mist disabled:opacity-60"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-mist text-blue transition group-hover:bg-white">
                  <Icon name={d.icon} size={19} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-ink">{busy === d.role ? "Opening…" : d.label}</span>
                  <span className="block truncate text-xs text-muted">{d.hint}</span>
                </span>
                <Icon name="chevron" size={16} className="text-muted transition group-hover:translate-x-0.5 group-hover:text-blue" />
              </button>
            ))}
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted">
            These open seeded demo accounts so you can show each role. Turn them off with <code className="rounded bg-mist px-1">DEMO_MODE=false</code> before going live.
          </p>
        </div>
      )}
    </div>
  );
}
