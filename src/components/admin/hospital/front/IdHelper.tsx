"use client";

// Registration helper agent on the patient form: reads an ID photo (Claude engine) or typed ID details
// (both engines), fills the form, and warns about a possible existing record before anything is saved.

import Link from "next/link";
import { useRef, useState } from "react";
import { api } from "@/lib/admin/client";
import type { RegistrationResult } from "@/lib/agents/hospital-types";
import type { Patient } from "@/lib/hospital/types";
import { Icon } from "../../icons";
import { EngineTag, ErrorNote, Pill } from "../../ui";
import { PatientForm } from "./forms";

/** Shrinks a phone photo to at most 1600 px on the long side, as JPEG, before it is sent. */
async function shrink(file: File): Promise<{ data: string; mediaType: "image/jpeg" }> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const url = canvas.toDataURL("image/jpeg", 0.85);
  return { data: url.slice(url.indexOf(",") + 1), mediaType: "image/jpeg" };
}

export function AssistedPatientForm({ onSaved, onCancel, quick }: { onSaved: (p: Patient) => void; onCancel?: () => void; quick?: boolean }) {
  const [initial, setInitial] = useState<Patient | undefined>(undefined);
  const [formKey, setFormKey] = useState(0);
  return (
    <div className="space-y-4">
      <IdHelper
        onFill={(fields) => {
          setInitial((cur) => ({ ...(cur ?? {}), ...fields }) as Patient);
          setFormKey((k) => k + 1);
        }}
      />
      <PatientForm key={formKey} initial={initial} onSaved={onSaved} onCancel={onCancel} quick={quick} />
    </div>
  );
}

function IdHelper({ onFill }: { onFill: (fields: Partial<Patient>) => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState<{ data: string; mediaType: "image/jpeg"; name: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<RegistrationResult | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function sample(kind: "new" | "returning") {
    setError("");
    try {
      const r = await api<{ text: string }>(`/api/admin/hospital/agents/registration?sample=${kind}`);
      setText(r.text);
      setPhoto(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load the sample.");
    }
  }

  async function read() {
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const r = await api<RegistrationResult>("/api/admin/hospital/agents/registration", { method: "POST", body: { idText: text, image: photo ? { data: photo.data, mediaType: photo.mediaType } : undefined } });
      setResult(r);
      if (Object.keys(r.fields).length) onFill(r.fields);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read the ID.");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="flex w-full items-center gap-3 rounded-2xl border border-dashed border-[#c9b6ef] bg-[#f7f2ff] px-4 py-3 text-left text-sm transition hover:bg-[#efe8fb]">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#5a34a8]"><Icon name="sparkles" size={18} /></span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-ink">Fill from an ID</span>
          <span className="block text-xs text-muted">Registration helper: reads the ID and checks for an existing record.</span>
        </span>
        <Icon name="chevron" size={16} className="text-muted" />
      </button>
    );
  }

  return (
    <section className="rounded-2xl border border-[#c9b6ef] bg-[#f7f2ff] p-4" aria-label="Registration helper">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-bold text-ink"><Icon name="sparkles" size={16} className="text-[#5a34a8]" /> Registration helper</h3>
        <button type="button" className="text-xs font-semibold text-muted hover:text-ink" onClick={() => setOpen(false)}>Close</button>
      </div>
      <div className="grid gap-3 md:grid-cols-[1fr_auto]">
        <div>
          <label className="label" htmlFor="id-text">Details printed on the ID</label>
          <textarea id="id-text" rows={4} className="field font-mono text-xs" value={text} onChange={(e) => setText(e.target.value)} placeholder={"Last Name: DELA CRUZ\nGiven Names: JUAN\nDate of Birth: 01/15/1980"} />
          <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs">
            <span className="text-muted">Demo:</span>
            <button type="button" className="font-semibold text-blue hover:underline" onClick={() => void sample("new")}>Sample ID, new patient</button>
            <button type="button" className="font-semibold text-blue hover:underline" onClick={() => void sample("returning")}>Sample ID, returning patient</button>
          </div>
        </div>
        <div className="flex flex-col gap-2 md:w-48">
          <span className="label">Or a photo</span>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            capture="environment"
            className="sr-only"
            id="id-photo"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                setPhoto({ ...(await shrink(f)), name: f.name });
              } catch {
                setError("Could not open that photo. Try a JPG or PNG.");
              }
            }}
          />
          <label htmlFor="id-photo" className="btn btn-ghost cursor-pointer text-sm"><Icon name="download" size={15} className="rotate-180" /> {photo ? "Change photo" : "Take or choose photo"}</label>
          {photo && <p className="truncate text-xs text-muted" title={photo.name}>{photo.name} <button type="button" className="font-semibold text-er" onClick={() => { setPhoto(null); if (fileRef.current) fileRef.current.value = ""; }}>Remove</button></p>}
          <p className="text-[0.7rem] leading-snug text-muted">Reading photos uses the Claude engine. The photo is not saved.</p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-primary text-sm" disabled={busy || (!text.trim() && !photo)} onClick={() => void read()}>
          {busy ? "Reading…" : "Read ID and check records"}
        </button>
        {result && <EngineTag engine={result.engine} />}
      </div>
      {error && <div className="mt-3"><ErrorNote message={error} /></div>}
      {result && (
        <div className="mt-3 space-y-2" role="status">
          {result.duplicates.length > 0 ? (
            <div className="rounded-xl border border-[#f0de8a] bg-[#fff7d1] p-3 text-sm text-[#5c4500]">
              <p className="flex items-center gap-2 font-bold"><Icon name="alert" size={16} /> This person may already have a record</p>
              <ul className="mt-2 space-y-1.5">
                {result.duplicates.map((d) => (
                  <li key={d.id} className="flex flex-wrap items-center gap-2">
                    <Pill tone={d.level === "likely" ? "red" : "amber"}>{d.level === "likely" ? "Likely same person" : "Possible"}</Pill>
                    <Link href={`/admin/patients/${d.id}`} target="_blank" className="font-semibold underline">{d.name}</Link>
                    <span className="font-mono text-xs">{d.hospitalNo}</span>
                    <span className="text-xs">born {d.birthDate || "—"} · {d.reason}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs">Open the record and use it if it is the same person. Register a new one only if it is not.</p>
            </div>
          ) : (
            <p className="flex items-center gap-2 text-sm text-[#0b6b4e]"><Icon name="check" size={16} /> No existing record matches.</p>
          )}
          <p className="text-sm text-ink">
            {Object.keys(result.fields).length ? `Filled ${Object.keys(result.fields).length} field(s) below${result.idType ? ` from a ${result.idType}` : ""}. Check each one with the patient.` : "Nothing could be read. Type the details in the form."}
          </p>
          {result.missing.length > 0 && <p className="text-sm text-muted">Still needed: {result.missing.join(", ")}.</p>}
          {result.notes.map((n) => <p key={n} className="text-xs text-muted">{n}</p>)}
        </div>
      )}
    </section>
  );
}
