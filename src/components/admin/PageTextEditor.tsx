"use client";

import { useState, type FormEvent } from "react";
import { api } from "@/lib/admin/client";
import { PAGE_TEXT, parseHeadline, type PageTextField, type PageTextOverrides } from "@/lib/pageText";
import { useData } from "./hooks";
import { SectionTabs } from "./SectionTabs";
import { Icon } from "./icons";
import { ErrorNote, Pill, SkeletonRows } from "./ui";

/** Field key -> English text. Staff edit English only; an edit also shows on the Filipino site. */
type Values = Record<string, string>;

/** The text a field shows now: the saved edit, or the default. */
const current = (edits: PageTextOverrides, page: string, f: PageTextField) => edits[`${page}.${f.key}`]?.en || f.en;

function valuesFor(edits: PageTextOverrides, page: string): Values {
  const def = PAGE_TEXT.find((p) => p.key === page);
  return Object.fromEntries((def?.fields ?? []).map((f) => [f.key, current(edits, page, f)]));
}

/** Headline preview: the starred words in the site's yellow, as on the page. */
function HeadlinePreview({ text }: { text: string }) {
  const { text: plain, accent } = parseHeadline(text);
  const words = plain.split(" ");
  const cut = words.length - accent;
  return (
    <p className="mt-1.5 rounded-lg bg-cloud px-3 py-2 text-[15px] font-extrabold leading-snug tracking-tight text-ink">
      {words.slice(0, cut).join(" ")} {accent > 0 && <span className="text-[#f6ad18]">{words.slice(cut).join(" ")}</span>}
    </p>
  );
}

/**
 * The Text tab of a page in the CMS: the banner and every section heading on one page, one card
 * per part of the page (src/lib/pageText.ts holds the list and the original text), one part at a
 * time in tabs. English only: text staff change shows in English on the Filipino site too, and
 * text left as it is keeps its built-in Filipino. "Use original" puts the default back. All parts
 * stay mounted, so one Save covers every tab. Used by PageEditor.
 */
export function PageTextForm({ page, onDirtyChange }: { page: string; onDirtyChange?: (dirty: boolean) => void }) {
  const { data, error, loading } = useData<{ edits: PageTextOverrides }>("/api/admin/page-text");
  const [form, setForm] = useState<Values | null>(null);
  // The saved text, to mark tabs with unsaved changes.
  const [base, setBase] = useState<Values | null>(null);
  const [active, setActive] = useState("");
  const [dirty, setDirtyState] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saved, setSaved] = useState(false);

  // Fill once, when the saved edits first arrive.
  if (data && !form) {
    const v = valuesFor(data.edits, page);
    setForm(v);
    setBase(v);
  }

  const setDirty = (v: boolean) => {
    setDirtyState(v);
    onDirtyChange?.(v);
  };

  const def = PAGE_TEXT.find((p) => p.key === page);
  if (!def) return <ErrorNote message="This page has no editable text." />;
  // One card per part of the page, in page order (banner first, then each section).
  const groups = [...new Set(def.fields.map((f) => f.group ?? ""))];

  const set = (field: string, value: string) => {
    setSaved(false);
    setDirty(true);
    setForm((f) => (f ? { ...f, [field]: value } : f));
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    setBusy(true);
    setSaveError("");
    try {
      const result = await api<{ edits: PageTextOverrides }>("/api/admin/page-text", { method: "PUT", body: { page, values: Object.fromEntries(Object.entries(form).map(([k, en]) => [k, { en }])) } });
      const v = valuesFor(result.edits, page);
      setForm(v);
      setBase(v);
      setDirty(false);
      setSaved(true);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <SkeletonRows rows={4} />;
  if (error) return <ErrorNote message={error} />;
  if (!form) return null;

  const fieldsIn = (group: string) => def.fields.filter((f) => (f.group ?? "") === group);
  const isEdited = (f: PageTextField) => form[f.key] !== f.en;
  const isUnsaved = (f: PageTextField) => !!base && form[f.key] !== base[f.key];
  const current = groups.includes(active) ? active : groups[0];
  const tabbed = groups.length > 1;

  return (
    <form onSubmit={submit} className={`min-w-0 ${tabbed ? "grid items-start gap-4 lg:grid-cols-[15rem_minmax(0,1fr)]" : ""}`}>
      {tabbed && (
        <SectionTabs
          id={`pt-${page}`}
          label="Parts of the page"
          vertical
          active={current}
          onChange={setActive}
          tabs={groups.map((g, gi) => {
            const edited = fieldsIn(g).filter(isEdited).length;
            return {
              key: g,
              label: gi === 0 && g === "Banner (top of the page)" ? "Banner" : g,
              lead: gi === 0 ? "Top" : gi,
              dirty: fieldsIn(g).some(isUnsaved),
              badge: edited ? <span className="shrink-0 rounded-full bg-[#fff5d6] px-1.5 py-0.5 text-[10px] font-bold text-[#7a5600]" title={`${edited} edited`}>{edited}<span className="sr-only"> edited</span></span> : undefined,
            };
          })}
        />
      )}
      <div className="min-w-0 space-y-4">
      {groups.map((group, gi) => (
        <section
          key={group}
          id={`pt-${page}-panel-${group}`}
          role={tabbed ? "tabpanel" : undefined}
          aria-labelledby={`pt-group-${gi}`}
          hidden={tabbed && group !== current}
          className="card p-5 md:p-6"
        >
          <h3 id={`pt-group-${gi}`} className="mb-4 flex items-center gap-2.5 text-base font-bold text-ink">
            <span aria-hidden="true" className="grid h-7 min-w-7 place-items-center rounded-lg bg-mist px-1.5 text-xs font-bold text-blue">
              {gi === 0 ? "Top" : gi}
            </span>
            {group}
          </h3>
          <div className="divide-y divide-line">
            {fieldsIn(group)
              .map((f) => {
                const changed = isEdited(f);
                const id = `pt-${page}-${f.key}`;
                const value = form[f.key];
                return (
                  <div key={f.key} className="py-4 first:pt-0 last:pb-0">
                    <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <label htmlFor={id} className="block text-sm font-bold text-ink">
                          {f.label}
                        </label>
                        {f.help && <p className="mt-0.5 text-sm text-muted">{f.help}</p>}
                      </div>
                      <div className="flex items-center gap-2">
                        {changed && <Pill tone="amber">Edited</Pill>}
                        {changed && (
                          <button
                            type="button"
                            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-blue hover:bg-mist"
                            onClick={() => set(f.key, f.en)}
                          >
                            <Icon name="refresh" size={14} /> Use original
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="min-w-0 max-w-3xl">
                      {f.long ? (
                        <textarea id={id} className="field" rows={4} maxLength={600} value={value} placeholder={f.en || "Empty"} onChange={(e) => set(f.key, e.target.value)} />
                      ) : (
                        <input id={id} className="field" maxLength={160} value={value} placeholder={f.en || "Empty"} onChange={(e) => set(f.key, e.target.value)} />
                      )}
                      {f.headline && value.trim() && <HeadlinePreview text={value} />}
                    </div>
                  </div>
                );
              })}
          </div>
        </section>
      ))}

      {/* Sticky save bar so Save is always in reach on long pages. */}
      <div className="sticky bottom-3 z-10 flex flex-wrap items-center justify-end gap-3 rounded-2xl border border-line bg-white/95 p-3 shadow-lift backdrop-blur">
        {saveError && (
          <div className="flex-1">
            <ErrorNote message={saveError} />
          </div>
        )}
        {saved && (
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ok">
            <Icon name="check" size={16} /> Saved. The website is updated.
          </span>
        )}
        {dirty && !saved && <span className="text-sm font-semibold text-muted">Unsaved changes</span>}
        <button type="submit" className="btn btn-primary" disabled={busy || !dirty}>
          {busy ? "Saving…" : tabbed ? "Save all text" : "Save text"}
        </button>
      </div>
      </div>
    </form>
  );
}

