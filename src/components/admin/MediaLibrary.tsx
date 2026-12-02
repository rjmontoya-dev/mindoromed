"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/admin/client";
import type { MediaItem } from "@/lib/types";
import { useData } from "./hooks";
import { Icon } from "./icons";
import { ImageUpload } from "./ImageUpload";
import { EmptyState, ErrorNote, PageHeader, SkeletonRows } from "./ui";

const kb = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`);

function MediaCard({ item, onChange, onDelete }: { item: MediaItem; onChange: (m: MediaItem) => void; onDelete: (id: string) => void }) {
  const [alt, setAlt] = useState(item.alt);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  async function saveAlt() {
    setBusy(true);
    setError("");
    try {
      const res = await api<{ item: MediaItem }>(`/api/admin/media/${item.id}`, { method: "PATCH", body: { alt } });
      onChange(res.item);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm(`Delete "${item.name}"? This cannot be undone.`)) return;
    setBusy(true);
    setError("");
    try {
      await api(`/api/admin/media/${item.id}`, { method: "DELETE" });
      onDelete(item.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete.");
      setBusy(false);
    }
  }

  return (
    <li className="card flex flex-col overflow-hidden">
      <span className="relative block aspect-[4/3] bg-[repeating-conic-gradient(#eef3f7_0_25%,#fff_0_50%)] bg-[length:16px_16px]">
        <Image src={item.src} alt="" fill sizes="20rem" unoptimized className="object-contain" />
      </span>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="truncate text-sm font-bold text-ink" title={item.name}>
          {item.name}
        </p>
        <p className="text-xs text-muted">
          {item.width} × {item.height} · {kb(item.bytes)} · {item.uploadedBy}
        </p>
        <label className="label mt-1" htmlFor={`m-${item.id}`}>
          Description (alt text)
        </label>
        <textarea id={`m-${item.id}`} className="field" rows={2} maxLength={300} value={alt} onChange={(e) => setAlt(e.target.value)} />
        {error && <ErrorNote message={error} />}
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
          {alt !== item.alt && (
            <button type="button" className="btn btn-primary min-h-9! py-1.5! text-sm" disabled={busy} onClick={saveAlt}>
              Save
            </button>
          )}
          <button
            type="button"
            className="btn btn-ghost min-h-9! py-1.5! text-sm"
            onClick={() => {
              navigator.clipboard?.writeText(item.src).then(() => setCopied(true), () => undefined);
            }}
            title="Copy the address, e.g. to paste into a doctor's Photo path"
          >
            {copied ? <Icon name="check" size={14} /> : null} {copied ? "Copied" : "Copy address"}
          </button>
          <button type="button" aria-label={`Delete ${item.name}`} className="ml-auto rounded-lg p-2 text-muted hover:bg-er-soft hover:text-er" disabled={busy} onClick={remove}>
            <Icon name="trash" size={16} />
          </button>
        </div>
      </div>
    </li>
  );
}

/** Every picture uploaded in the CMS: upload, describe, copy the address, delete when unused. */
export function MediaLibrary() {
  const { data, error, loading } = useData<{ media: MediaItem[] }>("/api/admin/media");
  const [items, setItems] = useState<MediaItem[] | null>(null);
  if (data && !items) setItems(data.media);

  return (
    <>
      <PageHeader
        eyebrow="Website content"
        title="Media library"
        description="Pictures uploaded for the website. Use them on any page from its Images tab. A picture still in use cannot be deleted."
        actions={
          <Link href="/admin/content" className="btn btn-ghost">
            <Icon name="chevron" size={15} className="rotate-180" /> All pages
          </Link>
        }
      />
      <section className="card mb-6 p-5 md:p-6" aria-labelledby="upload-title">
        <h2 id="upload-title" className="mb-4 text-base font-bold text-ink">
          Upload a picture
        </h2>
        <ImageUpload onUploaded={(m) => setItems((list) => [m, ...(list ?? [])])} />
      </section>
      {loading && <SkeletonRows rows={3} />}
      {error && <ErrorNote message={error} />}
      {items &&
        (items.length ? (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((m) => (
              <MediaCard key={m.id} item={m} onChange={(n) => setItems((list) => (list ?? []).map((x) => (x.id === n.id ? n : x)))} onDelete={(id) => setItems((list) => (list ?? []).filter((x) => x.id !== id))} />
            ))}
          </ul>
        ) : (
          <EmptyState icon="file" title="No pictures uploaded yet" text="Pictures you upload here or on a page's Images tab appear in this library." />
        ))}
    </>
  );
}
