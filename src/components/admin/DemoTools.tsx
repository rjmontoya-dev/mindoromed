"use client";

import { useState } from "react";
import { api } from "@/lib/admin/client";
import { Icon, type IconName } from "./icons";
import { ErrorNote } from "./ui";

type Action = "reset" | "wipe";

const TOOLS: { action: Action; word: string; title: string; text: string; button: string; icon: IconName; danger: boolean }[] = [
  {
    action: "reset", word: "RESET", icon: "refresh", danger: false,
    title: "Reset demo data",
    text: "Puts everything back to the original sample set: patients, visits, bills, payments, beds, doctors, news, feedback, appointments and applications. Anything added or edited since is replaced. Use this before each presentation.",
    button: "Reset demo data",
  },
  {
    action: "wipe", word: "REMOVE", icon: "trash", danger: true,
    title: "Remove all sample data",
    text: "Deletes every record tagged as sample, including sample patients and their bills, leaving real entries, site settings and staff accounts. Beds and the price list stay, so you can start admitting real patients. Do this once, when the hospital's real data is ready to go in.",
    button: "Remove sample data",
  },
];

export function DemoTools({ counts }: { counts: { sample: number; real: number } }) {
  const [open, setOpen] = useState<Action | null>(null);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  async function run(action: Action, word: string) {
    setBusy(true);
    setError("");
    try {
      const result = await api<{ message: string }>("/api/admin/demo", { method: "POST", body: { action, confirm: word } });
      setDone(result.message);
      setOpen(null);
      setTyped("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not complete that.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="mb-5 grid gap-3 sm:grid-cols-2">
        <div className="card p-4"><p className="text-3xl font-bold text-ink">{counts.sample}</p><p className="text-sm text-muted">sample records in the system</p></div>
        <div className="card p-4"><p className="text-3xl font-bold text-ink">{counts.real}</p><p className="text-sm text-muted">real records (not tagged as sample)</p></div>
      </div>

      {done && (
        <p className="mb-5 flex flex-wrap items-center gap-2 rounded-xl border border-[#bfe6d6] bg-[#e3f6ef] px-4 py-3 text-sm text-[#0b6b4e]">
          <Icon name="check" size={16} /> {done}
          <button type="button" className="font-semibold underline" onClick={() => window.location.reload()}>Refresh this page</button>
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        {TOOLS.map((t) => (
          <section key={t.action} className={`card p-5 md:p-6 ${t.danger ? "border-[#f4c7cb]!" : ""}`}>
            <span className={`mb-3 flex h-11 w-11 items-center justify-center rounded-2xl ${t.danger ? "bg-er-soft text-er" : "bg-mist text-blue"}`}><Icon name={t.icon} size={20} /></span>
            <h2 className="text-base font-bold text-ink">{t.title}</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">{t.text}</p>

            {open === t.action ? (
              <div className="mt-4 rounded-2xl bg-cloud p-4">
                <label className="label" htmlFor={`confirm-${t.action}`}>Type <b>{t.word}</b> to confirm. This cannot be undone.</label>
                <input id={`confirm-${t.action}`} className="field" autoComplete="off" autoFocus value={typed} onChange={(e) => setTyped(e.target.value.toUpperCase())} />
                {error && <div className="mt-3"><ErrorNote message={error} /></div>}
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" className={`btn ${t.danger ? "btn-er" : "btn-primary"}`} disabled={busy || typed !== t.word} onClick={() => void run(t.action, t.word)}>
                    {busy ? "Working…" : t.button}
                  </button>
                  <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => { setOpen(null); setTyped(""); setError(""); }}>Cancel</button>
                </div>
              </div>
            ) : (
              <button type="button" className={`btn mt-4 ${t.danger ? "btn-ghost text-er!" : "btn-ghost"}`} onClick={() => { setOpen(t.action); setTyped(""); setError(""); setDone(""); }}>
                <Icon name={t.icon} size={16} /> {t.button}…
              </button>
            )}
          </section>
        ))}
      </div>
    </>
  );
}
