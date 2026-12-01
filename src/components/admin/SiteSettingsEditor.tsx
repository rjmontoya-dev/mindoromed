"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { api } from "@/lib/admin/client";
import type { Phone, Settings } from "@/lib/types";
import { useData } from "./hooks";
import { Icon } from "./icons";
import { ErrorNote, PageHeader, SkeletonRows } from "./ui";

export function SiteSettingsEditor() {
  const { data, error, loading } = useData<{ settings: Settings }>("/api/admin/site-settings");
  const [form, setForm] = useState<Settings | null>(null);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saved, setSaved] = useState(false);

  // Fill the form once, when the settings first arrive.
  if (data && !form) setForm(data.settings);

  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => {
    setSaved(false);
    setForm((f) => (f ? { ...f, [key]: value } : f));
  };
  const setPhone = (i: number, patch: Partial<Phone>) => form && set("phones", form.phones.map((p, n) => (n === i ? { ...p, ...patch } : p)));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    setBusy(true);
    setSaveError("");
    try {
      const result = await api<{ settings: Settings }>("/api/admin/site-settings", { method: "PUT", body: form });
      setForm(result.settings);
      setSaved(true);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Website content"
        title="Site settings"
        description="Contact details and the advisory banner shown across the public site."
        actions={<Link href="/admin/content" className="btn btn-ghost"><Icon name="chevron" size={15} className="rotate-180" /> All content</Link>}
      />

      {loading && <SkeletonRows rows={4} />}
      {error && <ErrorNote message={error} />}

      {form && (
        <form onSubmit={submit} className="grid gap-5 lg:grid-cols-2">
          <section className="card p-5 md:p-6 lg:col-span-2">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-ink">Advisory banner</h2>
                <p className="text-sm text-muted">A strip at the very top of every page. Use it for urgent notices.</p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-line px-3.5 py-2 text-sm font-semibold text-navy">
                <input type="checkbox" className="h-4 w-4 accent-[#1b2a6b]" checked={form.advisory.active} onChange={(e) => set("advisory", { ...form.advisory, active: e.target.checked })} />
                Show on the website
              </label>
            </div>
            <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
              <div>
                <label className="label" htmlFor="adv-text">Message</label>
                <input id="adv-text" className="field" maxLength={240} value={form.advisory.text} onChange={(e) => set("advisory", { ...form.advisory, text: e.target.value })} />
              </div>
              <div>
                <label className="label" htmlFor="adv-level">Level</label>
                <select id="adv-level" className="field" value={form.advisory.level} onChange={(e) => set("advisory", { ...form.advisory, level: e.target.value === "urgent" ? "urgent" : "info" })}>
                  <option value="info">Information</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>
            <div className="mt-4">
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted">Preview</p>
              <div className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium ${!form.advisory.active ? "bg-cloud text-muted line-through" : form.advisory.level === "urgent" ? "bg-er text-white" : "bg-navy text-white"}`}>
                <Icon name={form.advisory.level === "urgent" ? "alert" : "info"} size={16} className="shrink-0" />
                {form.advisory.text || "Your message will appear here."}
              </div>
            </div>
          </section>

          <section className="card p-5 md:p-6">
            <h2 className="mb-4 text-base font-bold text-ink">Phone numbers</h2>
            <div className="space-y-3">
              {form.phones.map((p, i) => (
                <div key={i} className="rounded-xl border border-line p-3">
                  <div className="grid gap-2 sm:grid-cols-2">
                    <input aria-label="Label" className="field" placeholder="Label" value={p.label} onChange={(e) => setPhone(i, { label: e.target.value })} />
                    <input aria-label="Number as shown" className="field" placeholder="Number as shown" value={p.display} onChange={(e) => setPhone(i, { display: e.target.value })} />
                    <input aria-label="Number to dial" className="field" placeholder="Dial format, e.g. +63917…" value={p.tel} onChange={(e) => setPhone(i, { tel: e.target.value })} />
                    <div className="flex items-center justify-between gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-navy">
                        <input type="checkbox" className="h-4 w-4 accent-[#d92d3a]" checked={!!p.emergency} onChange={(e) => setPhone(i, { emergency: e.target.checked })} />
                        Emergency line
                      </label>
                      <button type="button" aria-label="Remove number" disabled={form.phones.length <= 1} className="rounded-lg p-2 text-muted hover:bg-er-soft hover:text-er disabled:opacity-40" onClick={() => set("phones", form.phones.filter((_, n) => n !== i))}>
                        <Icon name="trash" size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <button type="button" className="btn btn-ghost mt-3 min-h-9! py-1.5! text-sm" disabled={form.phones.length >= 6} onClick={() => set("phones", [...form.phones, { label: "", display: "", tel: "" }])}>
              <Icon name="plus" size={15} /> Add number
            </button>
          </section>

          <section className="card space-y-4 p-5 md:p-6">
            <h2 className="text-base font-bold text-ink">Details</h2>
            <div>
              <label className="label" htmlFor="s-tagline">Tagline</label>
              <input id="s-tagline" className="field" value={form.tagline} onChange={(e) => set("tagline", e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="s-email">Email</label>
              <input id="s-email" type="email" className="field" value={form.email} onChange={(e) => set("email", e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="s-address">Address</label>
              <input id="s-address" className="field" value={form.address} onChange={(e) => set("address", e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="s-landmark">Landmark</label>
              <input id="s-landmark" className="field" value={form.landmark} onChange={(e) => set("landmark", e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="s-visiting">Visiting hours</label>
              <textarea id="s-visiting" className="field" rows={3} value={form.visitingHours} onChange={(e) => set("visitingHours", e.target.value)} />
            </div>
          </section>

          <div className="flex flex-wrap items-center justify-end gap-3 lg:col-span-2">
            {saveError && <div className="flex-1"><ErrorNote message={saveError} /></div>}
            {saved && <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ok"><Icon name="check" size={16} /> Saved. The website is updated.</span>}
            <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? "Saving…" : "Save settings"}</button>
          </div>
        </form>
      )}
    </>
  );
}
