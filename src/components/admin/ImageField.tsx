"use client";

import { useState } from "react";
import type { ImageValue } from "@/lib/admin/schemas";
import type { Photo } from "@/lib/media";
import type { MediaItem } from "@/lib/types";
import { useData } from "./hooks";
import { Icon } from "./icons";
import { Chooser, Thumb, type Choice } from "./PageImagesEditor";
import { ErrorNote, Pill, SkeletonRows } from "./ui";

/** The picture chooser, loading the uploads only once it opens. */
function ChooserWithUploads({ onPick, onCancel }: { onPick: (c: Choice) => void; onCancel: () => void }) {
  const { data, error, loading } = useData<{ media: MediaItem[] }>("/api/admin/media");
  const [added, setAdded] = useState<MediaItem[]>([]);
  if (loading) return <div className="mt-4"><SkeletonRows rows={2} /></div>;
  if (error) return <div className="mt-4"><ErrorNote message={error} /></div>;
  return <Chooser uploads={[...added, ...(data?.media ?? [])]} onUploaded={(m) => setAdded((a) => [m, ...a])} onPick={onPick} onCancel={onCancel} />;
}

/**
 * A photo field in the list editor (departments, services): shows the photo the page uses now,
 * lets staff pick another (upload, earlier uploads, site photos) with its description, or go back
 * to the default stock photo. Saved with the rest of the form.
 */
export function ImageField({ id, label, value, fallback, onChange }: { id: string; label: string; value: unknown; fallback: Photo; onChange: (v: ImageValue | null) => void }) {
  const chosen = value && typeof value === "object" && (value as ImageValue).src ? (value as ImageValue) : null;
  const [choosing, setChoosing] = useState(false);
  const shown: Choice = chosen ? { src: chosen.src, alt: chosen.alt, width: 0, height: 0 } : fallback;

  return (
    <fieldset className="min-w-0">
      <legend className="label">{label}</legend>
      <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
        <Thumb photo={shown} className="aspect-[4/3]" />
        <div className="min-w-0 space-y-3">
          <div>{chosen ? <Pill tone="amber">Chosen photo</Pill> : <Pill>Default stock photo</Pill>}</div>
          {chosen ? (
            <div>
              <label className="label" htmlFor={`${id}-alt`}>
                Description (alt text)
              </label>
              <input id={`${id}-alt`} className="field" maxLength={300} value={chosen.alt} onChange={(e) => onChange({ src: chosen.src, alt: e.target.value })} placeholder="Say what is in the picture" />
            </div>
          ) : (
            <p className="text-sm text-muted">The page shows this stock photo until you choose one.</p>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-ghost min-h-9! py-1.5! text-sm" aria-expanded={choosing} onClick={() => setChoosing((v) => !v)}>
              <Icon name="edit" size={15} /> Change picture
            </button>
            {chosen && (
              <button type="button" className="btn btn-ghost min-h-9! py-1.5! text-sm" onClick={() => onChange(null)}>
                <Icon name="refresh" size={15} /> Use default photo
              </button>
            )}
          </div>
        </div>
      </div>
      {choosing && (
        <ChooserWithUploads
          onPick={(c) => {
            onChange({ src: c.src, alt: c.alt });
            setChoosing(false);
          }}
          onCancel={() => setChoosing(false)}
        />
      )}
    </fieldset>
  );
}
