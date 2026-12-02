"use client";

import Link from "next/link";
import { useCallback, useMemo, useState, type FormEvent } from "react";
import { api } from "@/lib/admin/client";
import { getSchema, slugify, type CollectionSchema, type Field } from "@/lib/admin/schemas";
import { photoFor, type Photo } from "@/lib/media";
import { DAYS, type Day } from "@/lib/types";
import { useData, useEscape } from "./hooks";
import { ImageField } from "./ImageField";
import { SectionTabs } from "./SectionTabs";
import { Icon } from "./icons";
import { TablePager, usePaged } from "./Pagination";
import { EmptyState, ErrorNote, PageHeader, Pill, SampleTag, SkeletonRows } from "./ui";

type Item = { id: string; sample?: boolean } & Record<string, unknown>;
type Option = { value: string; label: string };
type Payload = { items: Item[]; departments: Option[] };
type ScheduleRow = { day: Day; start: string; end: string };
type StepRow = { title: string; text: string };

const text = (v: unknown) => (typeof v === "string" ? v : v == null ? "" : String(v));
const tabOf = (f: Field) => f.tab ?? "Basics";

export function CollectionEditor({ collection }: { collection: string }) {
  const schema = getSchema(collection) as CollectionSchema;
  const url = `/api/admin/content/${schema.key}`;
  const { data, error, loading, reload } = useData<Payload>(url);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Item | "new" | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = data?.items ?? [];
    return q ? list.filter((i) => `${text(i[schema.titleKey])} ${schema.subtitleKey ? text(i[schema.subtitleKey]) : ""}`.toLowerCase().includes(q)) : list;
  }, [data, query, schema]);
  const paged = usePaged(items, 10, `${schema.key}|${query}`);

  async function remove(id: string) {
    setActionError("");
    try {
      await api(`${url}/${id}`, { method: "DELETE" });
      setConfirmDelete(null);
      await reload();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not delete.");
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Website content"
        title={schema.label}
        description={schema.description}
        actions={
          <>
            <Link href="/admin/content" className="btn btn-ghost"><Icon name="chevron" size={15} className="rotate-180" /> All content</Link>
            <button type="button" className="btn btn-primary" onClick={() => setEditing("new")}><Icon name="plus" size={17} /> Add {schema.singular}</button>
          </>
        }
      />

      <div className="relative mb-4 max-w-md">
        <Icon name="search" size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
        <input type="search" className="field pl-10!" placeholder={`Search ${schema.label.toLowerCase()}`} aria-label={`Search ${schema.label}`} value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>

      {actionError && <div className="mb-4"><ErrorNote message={actionError} /></div>}
      {loading && <SkeletonRows rows={5} />}
      {!loading && error && <ErrorNote message={error} />}
      {!loading && !error && items.length === 0 && (
        <EmptyState
          icon="file"
          title={query ? "Nothing matches your search" : `No ${schema.label.toLowerCase()} yet`}
          text={query ? "Try a different word." : `Add the first ${schema.singular} to show it on the website.`}
          action={!query ? <button type="button" className="btn btn-primary" onClick={() => setEditing("new")}><Icon name="plus" size={17} /> Add {schema.singular}</button> : undefined}
        />
      )}

      {!loading && items.length > 0 && (
        <div className="card overflow-hidden">
        <ul className="divide-y divide-line">
          {paged.items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center gap-3 px-4 py-3 transition hover:bg-cloud md:px-5">
              <button type="button" onClick={() => setEditing(item)} className="min-w-0 flex-1 text-left">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="truncate text-sm font-semibold text-ink">{text(item[schema.titleKey]) || "Untitled"}</span>
                  {item.sample && <SampleTag />}
                  {schema.key === "news" && <Pill tone={item.status === "published" ? "green" : "amber"}>{item.status === "published" ? "Published" : "Draft"}</Pill>}
                  {schema.key === "news" && item.source === "agent" && <Pill tone="purple">Agent draft</Pill>}
                  {schema.key === "jobs" && <Pill tone={item.open ? "green" : "neutral"}>{item.open ? "Open" : "Closed"}</Pill>}
                  {schema.key === "hmo" && <Pill tone={item.verified ? "green" : "neutral"}>{item.verified ? "Confirmed" : "Placeholder"}</Pill>}
                </span>
                {schema.subtitleKey && <span className="mt-0.5 block truncate text-xs text-muted">{text(item[schema.subtitleKey])}</span>}
              </button>
              {confirmDelete === item.id ? (
                <span className="flex items-center gap-2 text-xs">
                  <span className="font-semibold text-er">Delete this?</span>
                  <button type="button" className="btn btn-er min-h-8! px-3! py-1.5! text-xs" onClick={() => void remove(item.id)}>Yes, delete</button>
                  <button type="button" className="btn btn-ghost min-h-8! px-3! py-1.5! text-xs" onClick={() => setConfirmDelete(null)}>Cancel</button>
                </span>
              ) : (
                <span className="flex items-center gap-1">
                  <button type="button" onClick={() => setEditing(item)} aria-label={`Edit ${text(item[schema.titleKey])}`} className="rounded-lg p-2 text-muted hover:bg-mist hover:text-blue"><Icon name="edit" size={17} /></button>
                  <button type="button" onClick={() => setConfirmDelete(item.id)} aria-label={`Delete ${text(item[schema.titleKey])}`} className="rounded-lg p-2 text-muted hover:bg-er-soft hover:text-er"><Icon name="trash" size={17} /></button>
                </span>
              )}
            </li>
          ))}
        </ul>
        <TablePager paged={paged} label={`${schema.label} pages`} noun={schema.label.toLowerCase()} one={schema.singular} />
        </div>
      )}

      {editing && (
        <EditorPanel
          key={editing === "new" ? "new" : editing.id}
          schema={schema}
          item={editing === "new" ? null : editing}
          departments={data?.departments ?? []}
          onClose={() => setEditing(null)}
          onSaved={async () => { setEditing(null); await reload(); }}
        />
      )}
    </>
  );
}

function EditorPanel({ schema, item, departments, onClose, onSaved }: { schema: CollectionSchema; item: Item | null; departments: Option[]; onClose: () => void; onSaved: () => Promise<void> }) {
  const [values, setValues] = useState<Record<string, unknown>>(() => ({ ...schema.defaults, ...(item ?? {}) }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const tabs = [...new Set(schema.fields.map(tabOf))];
  const [tab, setTab] = useState(tabs[0]);
  const close = useCallback(() => onClose(), [onClose]);
  useEscape(close);

  const set = (key: string, value: unknown) => setValues((v) => ({ ...v, [key]: value }));
  // The stock photo a department or service shows when no photo is chosen.
  const fallback = photoFor(text(values.slug) || slugify(text(values[schema.titleKey])));

  async function submit(e: FormEvent) {
    e.preventDefault();
    // Fields on other tabs are not on screen, so check required ones here and open their tab.
    const missing = schema.fields.find((f) => f.required && !text(values[f.key]).trim());
    if (missing) {
      setTab(tabOf(missing));
      setError(`${missing.label} is required.`);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const base = `/api/admin/content/${schema.key}`;
      if (item) await api(`${base}/${item.id}`, { method: "PUT", body: values });
      else await api(base, { method: "POST", body: values });
      await onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={item ? `Edit ${schema.singular}` : `Add ${schema.singular}`}>
      <button type="button" aria-label="Close" className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]" onClick={close} />
      <form onSubmit={submit} className="animate-rise relative flex h-full w-full max-w-2xl flex-col bg-white shadow-lift sm:rounded-l-3xl">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            <p className="eyebrow">{schema.label}</p>
            <h2 className="text-lg font-bold text-ink">{item ? `Edit ${schema.singular}` : `Add ${schema.singular}`}</h2>
          </div>
          <button type="button" onClick={close} aria-label="Close" className="rounded-lg p-2 text-muted hover:bg-mist hover:text-ink"><Icon name="close" size={20} /></button>
        </div>
        {tabs.length > 1 && (
          <div className="border-b border-line px-5 py-3">
            <SectionTabs id={`ed-${schema.key}`} label={`Parts of this ${schema.singular}`} tabs={tabs.map((t) => ({ key: t, label: t }))} active={tab} onChange={setTab} />
          </div>
        )}
        <div
          id={`ed-${schema.key}-panel-${tab}`}
          role={tabs.length > 1 ? "tabpanel" : undefined}
          aria-labelledby={tabs.length > 1 ? `ed-${schema.key}-tab-${tab}` : undefined}
          className="grid flex-1 content-start gap-4 overflow-y-auto p-5 sm:grid-cols-2"
        >
          {schema.fields.filter((f) => tabOf(f) === tab).map((f) => (
            <div key={f.key} className={f.wide ? "sm:col-span-2" : ""}>
              <FieldInput field={f} value={values[f.key]} onChange={(v) => set(f.key, v)} departments={departments} fallback={fallback} />
              {f.help && <p className="mt-1 text-xs text-muted">{f.help}</p>}
            </div>
          ))}
        </div>
        <div className="space-y-3 border-t border-line p-4">
          {error && <ErrorNote message={error} />}
          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-ghost" onClick={close}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? "Saving…" : item ? "Save changes" : `Add ${schema.singular}`}</button>
          </div>
        </div>
      </form>
    </div>
  );
}

function FieldInput({ field, value, onChange, departments, fallback }: { field: Field; value: unknown; onChange: (v: unknown) => void; departments: Option[]; fallback: Photo }) {
  const id = `f-${field.key}`;
  const label = (
    <label className="label" htmlFor={id}>
      {field.label} {field.required && <span className="text-er">*</span>}
    </label>
  );

  switch (field.type) {
    case "image":
      return <ImageField id={id} label={field.label} value={value} fallback={fallback} onChange={onChange} />;
    case "text":
      return <>{label}<input id={id} className="field" value={text(value)} required={field.required} onChange={(e) => onChange(e.target.value)} /></>;
    case "textarea":
      return <>{label}<textarea id={id} className="field min-h-24" rows={3} value={text(value)} onChange={(e) => onChange(e.target.value)} /></>;
    case "number":
      return <>{label}<input id={id} type="number" min={1} max={5} className="field" value={text(value)} onChange={(e) => onChange(Number(e.target.value))} /></>;
    case "date":
      return (
        <>
          {label}
          <input id={id} type="date" className="field" value={text(value).slice(0, 10)} onChange={(e) => e.target.value && onChange(`${e.target.value}T01:00:00.000Z`)} />
        </>
      );
    case "boolean":
      return (
        <label className="flex min-h-[2.875rem] cursor-pointer items-center gap-3 rounded-xl border border-line px-3.5 py-2.5 sm:mt-[1.6rem]">
          <input id={id} type="checkbox" className="h-4.5 w-4.5 accent-[#1b2a6b]" checked={value === true} onChange={(e) => onChange(e.target.checked)} />
          <span className="text-sm font-semibold text-navy">{field.label}</span>
        </label>
      );
    case "select": {
      const options: Option[] = field.optionsFrom === "departments" ? departments : (field.options ?? []).map((o) => ({ value: o, label: o.charAt(0).toUpperCase() + o.slice(1) }));
      return (
        <>
          {label}
          <select id={id} className="field" value={text(value)} onChange={(e) => onChange(e.target.value)}>
            {field.optionsFrom && <option value="">Not set</option>}
            {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </>
      );
    }
    case "list":
      return (
        <>
          {label}
          <textarea
            id={id}
            className="field min-h-32"
            rows={5}
            value={Array.isArray(value) ? (value as string[]).join("\n") : ""}
            onChange={(e) => onChange(e.target.value.split("\n"))}
          />
        </>
      );
    case "schedule": {
      const rows = (Array.isArray(value) ? value : []) as ScheduleRow[];
      const update = (i: number, patch: Partial<ScheduleRow>) => onChange(rows.map((r, n) => (n === i ? { ...r, ...patch } : r)));
      return (
        <fieldset>
          <legend className="label">{field.label}</legend>
          <div className="space-y-2">
            {rows.length === 0 && <p className="rounded-xl bg-cloud px-3 py-2.5 text-sm text-muted">No clinic days yet.</p>}
            {rows.map((r, i) => (
              <div key={i} className="flex flex-wrap items-center gap-2">
                <select aria-label="Day" className="field w-28!" value={r.day} onChange={(e) => update(i, { day: e.target.value as Day })}>
                  {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
                <input aria-label="Start time" type="time" className="field w-auto! flex-1" value={r.start} onChange={(e) => update(i, { start: e.target.value })} />
                <span className="text-sm text-muted">to</span>
                <input aria-label="End time" type="time" className="field w-auto! flex-1" value={r.end} onChange={(e) => update(i, { end: e.target.value })} />
                <button type="button" aria-label="Remove day" className="rounded-lg p-2 text-muted hover:bg-er-soft hover:text-er" onClick={() => onChange(rows.filter((_, n) => n !== i))}><Icon name="trash" size={16} /></button>
              </div>
            ))}
          </div>
          <button type="button" className="btn btn-ghost mt-2 min-h-9! py-1.5! text-sm" onClick={() => onChange([...rows, { day: DAYS[rows.length % 7], start: "09:00", end: "12:00" }])}>
            <Icon name="plus" size={15} /> Add clinic day
          </button>
        </fieldset>
      );
    }
    case "steps": {
      const rows = (Array.isArray(value) ? value : []) as StepRow[];
      const update = (i: number, patch: Partial<StepRow>) => onChange(rows.map((r, n) => (n === i ? { ...r, ...patch } : r)));
      return (
        <fieldset>
          <legend className="label">{field.label}</legend>
          <div className="space-y-3">
            {rows.length === 0 && <p className="rounded-xl bg-cloud px-3 py-2.5 text-sm text-muted">No steps yet.</p>}
            {rows.map((r, i) => (
              <div key={i} className="rounded-xl border border-line p-3">
                <div className="mb-2 flex items-center gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy text-xs font-bold text-white">{i + 1}</span>
                  <input aria-label={`Step ${i + 1} title`} className="field min-h-9! py-1.5!" placeholder="Step title" value={r.title} onChange={(e) => update(i, { title: e.target.value })} />
                  <button type="button" aria-label="Remove step" className="rounded-lg p-2 text-muted hover:bg-er-soft hover:text-er" onClick={() => onChange(rows.filter((_, n) => n !== i))}><Icon name="trash" size={16} /></button>
                </div>
                <textarea aria-label={`Step ${i + 1} text`} className="field" rows={2} placeholder="What happens in this step" value={r.text} onChange={(e) => update(i, { text: e.target.value })} />
              </div>
            ))}
          </div>
          <button type="button" className="btn btn-ghost mt-2 min-h-9! py-1.5! text-sm" onClick={() => onChange([...rows, { title: "", text: "" }])}>
            <Icon name="plus" size={15} /> Add step
          </button>
        </fieldset>
      );
    }
  }
}
