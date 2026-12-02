"use client";

import { useMemo, useState } from "react";
import { formatDateTime } from "@/lib/format";
import type { LogEntry } from "@/lib/types";
import { Icon, type IconName } from "./icons";
import { TablePager, usePaged } from "./Pagination";
import { EmptyState, Pill, type Tone } from "./ui";

type ActorType = LogEntry["actorType"];
const TYPE_LABEL: Record<ActorType, string> = { staff: "Staff", agent: "Agent", system: "System", public: "Public" };
const TYPE_TONE: Record<ActorType, Tone> = { staff: "blue", agent: "purple", system: "neutral", public: "green" };
const TYPE_ICON: Record<ActorType, IconName> = { staff: "users", agent: "sparkles", system: "settings", public: "message" };

export function LogTable({ entries }: { entries: LogEntry[] }) {
  const [type, setType] = useState<ActorType | "all">("all");
  const [query, setQuery] = useState("");

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((l) => (type === "all" || l.actorType === type) && (!q || `${l.actor} ${l.action} ${l.target}`.toLowerCase().includes(q)));
  }, [entries, type, query]);
  const paged = usePaged(rows, 15, `${type}|${query}`);

  return (
    <>
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by who did it">
          {(["all", "staff", "agent", "public", "system"] as const).map((t) => (
            <button key={t} type="button" aria-pressed={type === t} onClick={() => setType(t)} className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${type === t ? "border-navy bg-navy text-white" : "border-line bg-white text-navy hover:bg-mist"}`}>
              {t === "all" ? "Everyone" : TYPE_LABEL[t]}
              <span className={`rounded-full px-1.5 leading-5 ${type === t ? "bg-white/20" : "bg-mist text-blue"}`}>{t === "all" ? entries.length : entries.filter((l) => l.actorType === t).length}</span>
            </button>
          ))}
        </div>
        <div className="relative w-full md:w-72">
          <Icon name="search" size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input type="search" className="field pl-10!" placeholder="Search the log" aria-label="Search the log" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState icon="list" title="No matching entries" text="Try another filter or search word." />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
          <table className="w-full min-w-[42rem] text-left text-sm">
            <thead className="border-b border-line bg-cloud text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="px-5 py-3 font-semibold">Time</th>
                <th className="px-5 py-3 font-semibold">Who</th>
                <th className="px-5 py-3 font-semibold">Type</th>
                <th className="px-5 py-3 font-semibold">Action</th>
                <th className="px-5 py-3 font-semibold">On</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {paged.items.map((l) => (
                <tr key={l.id} className="align-top">
                  <td className="whitespace-nowrap px-5 py-3 text-xs text-muted">{formatDateTime(l.at)}</td>
                  <td className="whitespace-nowrap px-5 py-3">
                    <span className="inline-flex items-center gap-2 font-semibold text-ink">
                      <Icon name={TYPE_ICON[l.actorType]} size={14} className="text-muted" /> {l.actor}
                    </span>
                  </td>
                  <td className="px-5 py-3"><Pill tone={TYPE_TONE[l.actorType]}>{TYPE_LABEL[l.actorType]}</Pill></td>
                  <td className="px-5 py-3 text-ink">{l.action}</td>
                  <td className="px-5 py-3 text-muted">{l.target}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
          <TablePager paged={paged} label="Activity log pages" noun="entries" />
        </div>
      )}
    </>
  );
}
