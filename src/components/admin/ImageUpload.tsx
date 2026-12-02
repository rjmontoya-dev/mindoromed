"use client";

import { useId, useRef, useState } from "react";
import type { MediaItem } from "@/lib/types";
import { Icon } from "./icons";
import { ErrorNote } from "./ui";

/**
 * Upload one picture to the media library (POST /api/admin/media). The server re-encodes it as
 * WebP, at most 2400px, and removes camera data such as location. Not a <form>, so it can sit
 * inside another form (the list editor's photo field).
 */
export function ImageUpload({ onUploaded, cutout = false, compact = false }: { onUploaded: (item: MediaItem) => void; cutout?: boolean; compact?: boolean }) {
  const uid = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [alt, setAlt] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function pick(f: File | null) {
    setError("");
    setFile(f);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(f ? URL.createObjectURL(f) : "");
  }

  async function submit() {
    if (!file) return setError("Choose an image first.");
    setBusy(true);
    setError("");
    try {
      const body = new FormData();
      body.set("file", file);
      body.set("alt", alt);
      const res = await fetch("/api/admin/media", { method: "POST", body });
      const data = (await res.json().catch(() => ({}))) as { item?: MediaItem; error?: string };
      if (!res.ok || !data.item) throw new Error(data.error || "Upload failed. Please try again.");
      onUploaded(data.item);
      pick(null);
      setAlt("");
      if (fileRef.current) fileRef.current.value = "";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`grid gap-4 ${compact ? "" : "md:grid-cols-[12rem_1fr]"}`}>
      <label
        htmlFor={`${uid}-file`}
        className={`group relative grid min-h-36 cursor-pointer place-items-center overflow-hidden rounded-2xl border-2 border-dashed border-line text-center transition hover:border-sky hover:bg-mist ${cutout ? "bg-[repeating-conic-gradient(#eef3f7_0_25%,#fff_0_50%)] bg-[length:16px_16px]" : "bg-cloud"}`}
      >
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element -- local preview of a file not uploaded yet
          <img src={preview} alt="" className="absolute inset-0 h-full w-full object-contain p-2" />
        ) : (
          <span className="px-3 text-sm font-semibold text-blue">
            <Icon name="plus" size={20} className="mx-auto mb-1" />
            Choose a picture
            <span className="mt-0.5 block text-xs font-normal text-muted">JPG, PNG, WebP or AVIF, up to 10 MB</span>
          </span>
        )}
        <input ref={fileRef} id={`${uid}-file`} type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" onChange={(e) => pick(e.target.files?.[0] ?? null)} />
      </label>
      <div className="min-w-0 space-y-3">
        {file && <p className="truncate text-sm font-semibold text-ink">{file.name}</p>}
        <div>
          <label className="label" htmlFor={`${uid}-alt`}>
            Describe the picture (alt text)
          </label>
          <input id={`${uid}-alt`} className="field" maxLength={300} value={alt} onChange={(e) => setAlt(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void submit(); } }} placeholder="e.g. Nurse checking a patient's blood pressure in a ward" />
          <p className="mt-1 text-xs text-muted">Read out to people who cannot see images. Say what is in the picture.</p>
        </div>
        {cutout && <p className="text-xs font-semibold text-gold-deep">This spot needs a picture with a transparent background (PNG or WebP), like the current one.</p>}
        {error && <ErrorNote message={error} />}
        <button type="button" className="btn btn-primary" disabled={busy || !file} onClick={() => void submit()}>
          <Icon name="download" size={16} className="rotate-180" /> {busy ? "Uploading…" : "Upload"}
        </button>
      </div>
    </div>
  );
}
