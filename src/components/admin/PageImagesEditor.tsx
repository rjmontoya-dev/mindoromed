"use client";

import Image from "next/image";
import { useState } from "react";
import { api } from "@/lib/admin/client";
import { LIBRARY, PAGE_IMAGES, type ImageSlot, type PageImageOverrides } from "@/lib/pageImages";
import type { MediaItem } from "@/lib/types";
import { useData } from "./hooks";
import { Icon } from "./icons";
import { ImageUpload } from "./ImageUpload";
import { SectionTabs } from "./SectionTabs";
import { EmptyState, ErrorNote, Pill, SkeletonRows } from "./ui";

export type Choice = { src: string; width: number; height: number; alt: string };

/** A thumbnail; uploads are served by a route, so they skip the image optimizer here. */
export function Thumb({ photo, cutout, className = "" }: { photo: Choice; cutout?: boolean; className?: string }) {
  return (
    <span className={`relative block overflow-hidden rounded-xl ring-1 ring-line ${cutout ? "bg-[repeating-conic-gradient(#eef3f7_0_25%,#fff_0_50%)] bg-[length:16px_16px]" : "bg-cloud"} ${className}`}>
      <Image src={photo.src} alt="" fill sizes="20rem" unoptimized={photo.src.startsWith("/media/")} className={cutout ? "object-contain" : "object-cover"} />
    </span>
  );
}

/** Choose a picture: upload, earlier uploads, or the site's own photos. Also used by the list editor. */
export function Chooser({ cutout, uploads, onUploaded, onPick, onCancel }: { cutout?: boolean; uploads: MediaItem[]; onUploaded: (m: MediaItem) => void; onPick: (c: Choice) => void; onCancel: () => void }) {
  const [tab, setTab] = useState<"upload" | "uploads" | "site">("upload");
  const tabs = [
    { key: "upload", label: "Upload new" },
    { key: "uploads", label: `Uploaded (${uploads.length})` },
    { key: "site", label: "Site photos" },
  ] as const;
  const grid = (photos: Choice[]) => (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {photos.map((p) => (
        <li key={p.src}>
          <button type="button" onClick={() => onPick(p)} className="group block w-full rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-2" title={p.alt || "Decorative picture"}>
            <Thumb photo={p} cutout={cutout} className="aspect-[4/3] transition group-hover:ring-2 group-hover:ring-sky" />
            <span className="mt-1 line-clamp-2 block text-xs text-muted">{p.alt || "No description"}</span>
          </button>
        </li>
      ))}
    </ul>
  );
  return (
    <div className="mt-4 rounded-2xl border border-line bg-cloud/60 p-4">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <nav className="flex gap-1 overflow-x-auto rounded-xl border border-line bg-white p-1" role="tablist" aria-label="Where the picture comes from">
          {tabs.map((t) => (
            <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)} className={`shrink-0 rounded-lg px-3 py-1.5 text-sm font-semibold transition ${tab === t.key ? "bg-navy text-white" : "text-muted hover:bg-mist hover:text-navy"}`}>
              {t.label}
            </button>
          ))}
        </nav>
        <button type="button" onClick={onCancel} className="rounded-lg px-2.5 py-1.5 text-sm font-semibold text-muted hover:bg-white">
          Cancel
        </button>
      </div>
      <div role="tabpanel">
        {tab === "upload" && (
          <ImageUpload
            cutout={cutout}
            onUploaded={(m) => {
              onUploaded(m);
              onPick(m);
            }}
          />
        )}
        {tab === "uploads" && (uploads.length ? grid(uploads) : <EmptyState icon="file" title="No uploads yet" text="Upload a picture in the first tab, or in the Media library." />)}
        {tab === "site" &&
          LIBRARY.filter((g) => !cutout || g.photos.some((p) => p.src.includes("/cutout/"))).map((g) => (
            <div key={g.group} className="mb-5 last:mb-0">
              <h5 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">{g.group}</h5>
              {grid(g.photos)}
            </div>
          ))}
      </div>
    </div>
  );
}

/** One image spot on the page: what shows now, and how to change it. */
function SlotCard({ page, slot, chosen, uploads, onSaved, onUploaded }: { page: string; slot: ImageSlot; chosen?: PageImageOverrides[string]; uploads: MediaItem[]; onSaved: (images: PageImageOverrides) => void; onUploaded: (m: MediaItem) => void }) {
  const now: Choice = chosen ?? slot.default;
  const [choosing, setChoosing] = useState(false);
  const [pending, setPending] = useState<Choice | null>(null);
  const [alt, setAlt] = useState(chosen?.alt ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const altDirty = !!chosen && alt !== chosen.alt;

  // English only: the description is read out on both language versions of the site.
  async function save(image: { src: string; alt: string } | null) {
    setBusy(true);
    setError("");
    try {
      const res = await api<{ images: PageImageOverrides }>("/api/admin/page-images", { method: "PUT", body: { page, slot: slot.key, image } });
      onSaved(res.images);
      const c = res.images[`${page}.${slot.key}`];
      setAlt(c?.alt ?? "");
      setPending(null);
      setChoosing(false);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  }

  const shown = pending ?? now;
  return (
    <section className="card p-5 md:p-6" aria-labelledby={`img-${slot.key}`}>
      <div className="grid gap-5 md:grid-cols-[minmax(0,18rem)_1fr]">
        <Thumb photo={shown} cutout={slot.cutout} className={slot.cutout ? "aspect-[4/5] max-h-72" : "aspect-[4/3]"} />
        <div className="min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 id={`img-${slot.key}`} className="text-base font-bold text-ink">
                {slot.label}
              </h3>
              <p className="mt-0.5 text-sm text-muted">{slot.where}</p>
            </div>
            {pending ? <Pill tone="blue">Not saved yet</Pill> : chosen ? <Pill tone="amber">Changed</Pill> : <Pill>Original</Pill>}
          </div>

          {pending ? (
            <div className="mt-4 space-y-3">
              <div>
                <label className="label" htmlFor={`alt-${slot.key}`}>
                  Description (alt text){slot.decorative ? " (optional here)" : ""}
                </label>
                <input id={`alt-${slot.key}`} className="field" maxLength={300} value={alt} onChange={(e) => setAlt(e.target.value)} placeholder={pending.alt || "Say what is in the picture"} />
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="btn btn-primary" disabled={busy} onClick={() => save({ src: pending.src, alt: alt || pending.alt })}>
                  {busy ? "Saving…" : "Use this picture"}
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => { setPending(null); setAlt(chosen?.alt ?? ""); }}>
                  Back
                </button>
              </div>
            </div>
          ) : (
            <>
              {chosen && !slot.decorative && (
                <div className="mt-4">
                  <label className="label" htmlFor={`alt-${slot.key}`}>
                    Description (alt text)
                  </label>
                  <input id={`alt-${slot.key}`} className="field" maxLength={300} value={alt} onChange={(e) => { setSaved(false); setAlt(e.target.value); }} />
                </div>
              )}
              {!chosen && !slot.decorative && <p className="mt-3 line-clamp-3 text-sm text-muted">{slot.default.alt}</p>}
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" className="btn btn-primary" onClick={() => { setChoosing((v) => !v); setSaved(false); }} aria-expanded={choosing}>
                  <Icon name="edit" size={15} /> Change picture
                </button>
                {altDirty && (
                  <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => save({ src: now.src, alt })}>
                    Save description
                  </button>
                )}
                {chosen && (
                  <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => save(null)}>
                    <Icon name="refresh" size={15} /> Use original
                  </button>
                )}
              </div>
            </>
          )}
          {error && (
            <div className="mt-3">
              <ErrorNote message={error} />
            </div>
          )}
          {saved && !error && (
            <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-ok" role="status">
              <Icon name="check" size={16} /> Saved. The website is updated.
            </p>
          )}
        </div>
      </div>
      {choosing && !pending && (
        <Chooser
          cutout={slot.cutout}
          uploads={uploads}
          onUploaded={onUploaded}
          onPick={(c) => {
            setPending(c);
            setAlt(c.alt);
          }}
          onCancel={() => setChoosing(false)}
        />
      )}
    </section>
  );
}

/** The Images tab of a page in the CMS: every photo spot on the page (src/lib/pageImages.ts), one per tab. */
export function PageImagesEditor({ page }: { page: string }) {
  const images = useData<{ images: PageImageOverrides }>("/api/admin/page-images");
  const media = useData<{ media: MediaItem[] }>("/api/admin/media");
  const [chosen, setChosen] = useState<PageImageOverrides | null>(null);
  const [uploads, setUploads] = useState<MediaItem[] | null>(null);
  const [active, setActive] = useState("");
  if (images.data && !chosen) setChosen(images.data.images);
  if (media.data && !uploads) setUploads(media.data.media);

  const slots = PAGE_IMAGES[page] ?? [];
  if (!slots.length) return <EmptyState icon="file" title="No photos on this page" text="This page is built from text, icons and lists only." />;
  if (images.loading || media.loading) return <SkeletonRows rows={3} />;
  if (images.error || media.error) return <ErrorNote message={images.error || media.error} />;
  if (!chosen || !uploads) return null;

  const current = slots.some((s) => s.key === active) ? active : slots[0].key;
  const tabbed = slots.length > 1;
  return (
    <div className="space-y-4">
      {tabbed && (
        <SectionTabs
          id={`img-${page}`}
          label="Photos on this page"
          active={current}
          onChange={setActive}
          tabs={slots.map((s, i) => ({
            key: s.key,
            label: s.label,
            lead: i + 1,
            badge: chosen[`${page}.${s.key}`] ? <span className="shrink-0 rounded-full bg-[#fff5d6] px-1.5 py-0.5 text-[10px] font-bold text-[#7a5600]">Changed</span> : undefined,
          }))}
        />
      )}
      {slots.map((slot) => (
        <div key={slot.key} id={`img-${page}-panel-${slot.key}`} role={tabbed ? "tabpanel" : undefined} aria-labelledby={tabbed ? `img-${page}-tab-${slot.key}` : undefined} hidden={tabbed && slot.key !== current}>
          <SlotCard page={page} slot={slot} chosen={chosen[`${page}.${slot.key}`]} uploads={uploads} onSaved={setChosen} onUploaded={(m) => setUploads((u) => [m, ...(u ?? [])])} />
        </div>
      ))}
    </div>
  );
}

