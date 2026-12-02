"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon, type IconName } from "./icons";
import { PageImagesEditor } from "./PageImagesEditor";
import { PageTextForm } from "./PageTextEditor";
import { PageHeader } from "./ui";

export type PageListLink = { href: string; label: string; note: string; icon: IconName; count?: number };

type Tab = "text" | "images" | "lists";

/**
 * One public page in the CMS, with everything on it in three tabs: Text (banner and section
 * headings), Images (every photo spot) and Lists (the shared content shown on the page, such as
 * doctors or services, edited in their own screens). Tabs stay mounted, so switching never loses
 * unsaved text.
 */
export function PageEditor({ page, label, path, shared, imageCount, lists }: { page: string; label: string; path: string; shared?: boolean; imageCount: number; lists: PageListLink[] }) {
  const [tab, setTab] = useState<Tab>("text");
  const [textDirty, setTextDirty] = useState(false);
  const tabs: { key: Tab; label: string; icon: IconName; count?: number }[] = [
    { key: "text", label: "Text", icon: "pen" },
    { key: "images", label: "Images", icon: "file", count: imageCount },
    { key: "lists", label: "Lists on this page", icon: "list", count: lists.length },
  ];

  return (
    <>
      <PageHeader
        eyebrow={shared ? "Website content · Shared content" : "Website content · Pages"}
        title={shared ? label : `${label} page`}
        description={`${shared ? `The ${label.toLowerCase()}, shown on every page.` : `Everything on ${path === "/" ? "the home page" : path}.`} Changes show on the website as soon as you save.`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin/content"
              className="btn btn-ghost"
              onClick={(e) => {
                if (textDirty && !window.confirm("You have unsaved text changes. Leave without saving?")) e.preventDefault();
              }}
            >
              <Icon name="chevron" size={15} className="rotate-180" /> {shared ? "All content" : "All pages"}
            </Link>
            <a href={path} target="_blank" rel="noreferrer" className="btn btn-ghost">
              <Icon name="external" size={15} /> View page
            </a>
          </div>
        }
      />

      <nav className="mb-5 flex gap-1 overflow-x-auto rounded-2xl border border-line bg-white p-1" role="tablist" aria-label={`${label} page sections`}>
        {tabs.map((t) => (
          <button
            key={t.key}
            id={`tab-${t.key}`}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            aria-controls={`panel-${t.key}`}
            onClick={() => setTab(t.key)}
            className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${tab === t.key ? "bg-navy text-white" : "text-muted hover:bg-mist hover:text-navy"}`}
          >
            <Icon name={t.icon} size={16} />
            {t.label}
            {t.key === "text" && textDirty && <span className="h-2 w-2 rounded-full bg-amber" aria-label="unsaved changes" />}
            {t.count !== undefined && <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${tab === t.key ? "bg-white/15" : "bg-mist text-blue"}`}>{t.count}</span>}
          </button>
        ))}
      </nav>

      <div id="panel-text" role="tabpanel" aria-labelledby="tab-text" hidden={tab !== "text"}>
        <PageTextForm page={page} onDirtyChange={setTextDirty} />
      </div>
      <div id="panel-images" role="tabpanel" aria-labelledby="tab-images" hidden={tab !== "images"}>
        {tab === "images" && <PageImagesEditor page={page} />}
      </div>
      <div id="panel-lists" role="tabpanel" aria-labelledby="tab-lists" hidden={tab !== "lists"}>
        {lists.length ? (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {lists.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="card group flex h-full flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-lift">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-mist text-blue transition group-hover:bg-navy group-hover:text-white">
                      <Icon name={l.icon} size={20} />
                    </span>
                    {l.count !== undefined && <span className="text-2xl font-bold text-ink">{l.count}</span>}
                  </div>
                  <h3 className="text-base font-bold text-ink">{l.label}</h3>
                  <p className="mt-1 flex-1 text-sm leading-relaxed text-muted">{l.note}</p>
                  <span className="mt-3 inline-flex items-center gap-1 self-end text-sm font-semibold text-blue">
                    Manage <Icon name="chevron" size={14} className="transition group-hover:translate-x-0.5" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="card p-5 text-sm text-muted">This page shows no shared lists. Everything on it is in the Text and Images tabs.</p>
        )}
      </div>
    </>
  );
}

