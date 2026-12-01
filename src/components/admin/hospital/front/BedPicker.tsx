"use client";

import { useMemo, useState } from "react";
import { peso } from "@/lib/hospital/billing";
import type { BedView } from "@/lib/hospital/types";
import { STATUS_META } from "@/lib/format";
import { useData } from "../../hooks";
import { ErrorNote, SkeletonRows } from "../../ui";

/** Free and reserved beds, grouped by floor and ward, with the daily rate. */
export function BedPicker({ value, onChange, excludeId }: { value: string; onChange: (bedId: string) => void; excludeId?: string | null }) {
  const { data, error, loading } = useData<{ beds: BedView[] }>("/api/admin/hospital/beds");
  const [type, setType] = useState("all");

  const free = useMemo(() => (data?.beds ?? []).filter((b) => (b.status === "available" || b.status === "reserved") && !b.patient && b.id !== excludeId), [data, excludeId]);
  const types = useMemo(() => [...new Set(free.map((b) => b.type))], [free]);
  const groups = useMemo(() => {
    const map = new Map<string, BedView[]>();
    for (const b of free.filter((x) => type === "all" || x.type === type)) {
      const key = `${b.floor}F · ${b.ward}`;
      map.set(key, [...(map.get(key) ?? []), b]);
    }
    return [...map.entries()];
  }, [free, type]);

  if (loading) return <SkeletonRows rows={2} />;
  if (error) return <ErrorNote message={error} />;

  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-1.5" role="group" aria-label="Bed type">
        {["all", ...types].map((t) => (
          <button key={t} type="button" onClick={() => setType(t)} aria-pressed={type === t} className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${type === t ? "border-navy bg-navy text-white" : "border-line bg-white text-navy hover:bg-mist"}`}>
            {t === "all" ? `All (${free.length})` : `${t} (${free.filter((b) => b.type === t).length})`}
          </button>
        ))}
      </div>
      {groups.length === 0 ? (
        <p className="rounded-xl bg-er-soft px-3 py-2.5 text-sm text-er">No free bed of this type. Check the bed board for beds being cleaned.</p>
      ) : (
        <div className="max-h-72 space-y-3 overflow-y-auto pr-1" role="radiogroup" aria-label="Free beds">
          {groups.map(([label, beds]) => (
            <div key={label}>
              <p className="mb-1.5 text-xs font-bold uppercase tracking-[0.12em] text-muted">{label}</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {beds.map((b) => {
                  const active = value === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => onChange(b.id)}
                      className={`rounded-xl border-2 px-3 py-2 text-left transition ${active ? "border-navy bg-mist" : "border-line bg-white hover:border-sky"}`}
                    >
                      <span className="flex items-center justify-between gap-1">
                        <span className="font-bold text-ink">{b.code}</span>
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: STATUS_META[b.status].color }} title={STATUS_META[b.status].label} />
                      </span>
                      <span className="block text-xs text-muted">{b.type} · {peso(b.dailyRate)}/day</span>
                      {b.status === "reserved" ? <span className="block truncate text-[0.68rem] font-semibold text-[#5a34a8]">Reserved{b.note ? `: ${b.note}` : ""}</span> : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
