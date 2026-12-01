"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/admin/client";
import { occupancy, STATUS_META, timeAgo } from "@/lib/format";
import { ROOM_STATUSES, type Room, type RoomStatus, type RoomType } from "@/lib/types";
import type { BedView } from "@/lib/hospital/types";
import { since } from "./hospital/shared";
import { useEscape, useNow } from "./hooks";
import { Icon } from "./icons";
import { EmptyState, ErrorNote, PageHeader, SampleTag } from "./ui";

const POLL_MS = 2000;
const STALE_HOURS = 3;
const ORDINAL: Record<number, string> = { 1: "1st", 2: "2nd", 3: "3rd" };
const floorName = (n: number) => `${ORDINAL[n] ?? `${n}th`} floor`;

type Filter<T> = T | "all";

/** One tile per bed. The admitted patient is included for signed-in staff. */
type BoardRoom = Room & { patient?: BedView["patient"] };

// "Occupied" is never set by hand: it follows admission, transfer and discharge.
const MANUAL_STATUSES = ROOM_STATUSES.filter((s) => s !== "occupied");

function shortName(name: string) {
  const [last, rest = ""] = name.split(", ");
  return `${rest.split(" ")[0]} ${last}`.trim();
}

export function RoomBoard({ userName }: { userName: string }) {
  const [rooms, setRooms] = useState<BoardRoom[] | null>(null);
  const [error, setError] = useState("");
  const [syncedAt, setSyncedAt] = useState(0);
  const [statusFilter, setStatusFilter] = useState<Filter<RoomStatus>>("all");
  const [typeFilter, setTypeFilter] = useState<Filter<RoomType>>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [flash, setFlash] = useState<Record<string, true>>({});
  const [saveError, setSaveError] = useState("");
  const [noteDraft, setNoteDraft] = useState("");
  const [savingNote, setSavingNote] = useState(false);

  const seen = useRef(new Map<string, string>()); // room id -> last updatedAt we know about
  const pending = useRef(new Set<string>()); // rooms with a save in flight
  const now = useNow(15_000);

  const lastSaveAt = useRef(0); // when our most recent save finished

  const load = useCallback(async () => {
    const startedAt = Date.now();
    try {
      const { rooms: fresh } = await api<{ rooms: BoardRoom[] }>("/api/admin/rooms");
      // A reply that was requested before our own save finished may be out of date: skip it.
      if (startedAt < lastSaveAt.current) return;
      const changed: string[] = [];
      for (const r of fresh) {
        const before = seen.current.get(r.id);
        if (before && before !== r.updatedAt && !pending.current.has(r.id)) changed.push(r.id);
        if (!pending.current.has(r.id)) seen.current.set(r.id, r.updatedAt);
      }
      // Keep our optimistic version of any room that is still saving.
      setRooms((current) => fresh.map((r) => (pending.current.has(r.id) ? (current?.find((c) => c.id === r.id) ?? r) : r)));
      setSyncedAt(Date.now());
      setError("");
      if (changed.length) {
        setFlash((f) => ({ ...f, ...Object.fromEntries(changed.map((id) => [id, true as const])) }));
        window.setTimeout(() => {
          setFlash((f) => {
            const next = { ...f };
            for (const id of changed) delete next[id];
            return next;
          });
        }, 2600);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reach the server.");
    }
  }, []);

  useEffect(() => {
    const first = window.setTimeout(() => void load(), 0);
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, POLL_MS);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [load]);

  const selected = rooms?.find((r) => r.id === selectedId) ?? null;
  const close = useCallback(() => setSelectedId(null), []);
  useEscape(close, !!selected);

  function openRoom(room: BoardRoom) {
    setSelectedId(room.id);
    setNoteDraft(room.note);
    setSaveError("");
  }

  async function save(room: BoardRoom, patch: { status?: RoomStatus; note?: string }) {
    setSaveError("");
    const previous = room;
    const optimistic: BoardRoom = { ...room, ...patch, updatedAt: new Date().toISOString(), updatedBy: userName };
    pending.current.add(room.id);
    setRooms((list) => list?.map((r) => (r.id === room.id ? optimistic : r)) ?? list);
    try {
      const { room: saved } = await api<{ room: Room }>(`/api/admin/rooms/${room.id}`, { method: "PATCH", body: patch });
      seen.current.set(saved.id, saved.updatedAt); // our own change: do not flash it
      setRooms((list) => list?.map((r) => (r.id === saved.id ? { ...saved, patient: r.patient } : r)) ?? list);
    } catch (err) {
      setRooms((list) => list?.map((r) => (r.id === previous.id ? previous : r)) ?? list);
      setSaveError(err instanceof Error ? err.message : "Could not save. Please try again.");
    } finally {
      pending.current.delete(room.id);
      lastSaveAt.current = Date.now();
    }
  }

  const stats = useMemo(() => (rooms ? occupancy(rooms, STALE_HOURS, now) : null), [rooms, now]);
  const types = useMemo(() => stats?.byType.map((t) => t.type) ?? [], [stats]);

  const floors = useMemo(() => {
    if (!rooms) return [];
    const visible = rooms.filter((r) => (statusFilter === "all" || r.status === statusFilter) && (typeFilter === "all" || r.type === typeFilter));
    const byFloor = new Map<number, Map<string, BoardRoom[]>>();
    for (const r of visible) {
      if (!byFloor.has(r.floor)) byFloor.set(r.floor, new Map());
      const wards = byFloor.get(r.floor)!;
      wards.set(r.ward, [...(wards.get(r.ward) ?? []), r]);
    }
    return [...byFloor.entries()]
      .sort((a, b) => b[0] - a[0])
      .map(([floor, wards]) => ({ floor, wards: [...wards.entries()].map(([ward, list]) => ({ ward, rooms: list })), count: [...wards.values()].reduce((n, l) => n + l.length, 0) }));
  }, [rooms, statusFilter, typeFilter]);

  const syncedLabel = !syncedAt ? "Connecting…" : now - syncedAt > 10_000 ? `Last synced ${timeAgo(new Date(syncedAt).toISOString(), now)}` : "Synced every 2 seconds";

  return (
    <>
      <PageHeader
        eyebrow="Hospital"
        title="Bed board"
        description="Every bed, floor by floor, with the patient in it. Tap an empty bed to change its status. Changes show on every open screen within two seconds."
        actions={
          <span className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold ${error ? "border-[#f4c7cb] bg-er-soft text-er" : "border-line bg-white text-navy"}`}>
            <span className="relative flex h-2.5 w-2.5">
              {!error && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ok opacity-60" />}
              <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${error ? "bg-er" : "bg-ok"}`} />
            </span>
            {error ? "Connection lost. Retrying…" : `Live · ${syncedLabel}`}
          </span>
        }
      />

      {!rooms && !error && (
        <div className="space-y-4" aria-busy="true" aria-label="Loading beds">
          <div className="skeleton h-28 rounded-[1.25rem]" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {Array.from({ length: 12 }).map((_, i) => <div key={i} className="skeleton h-24 rounded-2xl" />)}
          </div>
        </div>
      )}
      {!rooms && error && <ErrorNote message={error} />}

      {rooms && stats && (
        <>
          {/* Summary strip */}
          <section className="relative mb-4 overflow-hidden rounded-[1.25rem] bg-ink p-5 text-white shadow-lift md:p-6" aria-label="Occupancy summary">
            <div className="petal-pattern absolute inset-0 opacity-40" aria-hidden="true" />
            <div className="relative grid gap-6 lg:grid-cols-[auto_1fr] lg:items-center">
              <div className="min-w-56">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-white/60">Occupancy</p>
                <p className="mt-1 flex items-baseline gap-2">
                  <span className="text-5xl font-bold tracking-tight">{stats.rate}%</span>
                  <span className="text-sm text-white/70">{stats.byStatus.occupied} of {stats.total - stats.byStatus.maintenance} in service</span>
                </p>
                <div className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-white/10" role="img" aria-label="Beds by status">
                  {ROOM_STATUSES.map((s) => (
                    <div key={s} className="h-full transition-all duration-700" style={{ width: `${(stats.byStatus[s] / Math.max(1, stats.total)) * 100}%`, background: s === "occupied" ? "#4ba3d9" : STATUS_META[s].color }} />
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-white/60">Free beds now, by type</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
                  {stats.byType.map((t) => (
                    <button
                      key={t.type}
                      type="button"
                      onClick={() => { setTypeFilter(typeFilter === t.type ? "all" : t.type); setStatusFilter("all"); }}
                      aria-pressed={typeFilter === t.type}
                      className={`rounded-xl border px-3 py-2.5 text-left transition ${typeFilter === t.type ? "border-gold bg-white/15" : "border-white/10 bg-white/5 hover:bg-white/10"}`}
                    >
                      <span className="flex items-baseline gap-1">
                        <span className={`text-2xl font-bold leading-none ${t.available === 0 ? "text-[#ff9aa3]" : "text-white"}`}>{t.available}</span>
                        <span className="text-xs text-white/60">/ {t.total}</span>
                      </span>
                      <span className="mt-1 block text-xs font-semibold text-white/80">{t.type}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {stats.staleCleaning.length > 0 && (
            <p className="mb-4 flex items-start gap-2 rounded-xl border border-[#f0de8a] bg-[#fff7d1] px-4 py-2.5 text-sm text-[#7a5b00]">
              <Icon name="clock" size={16} className="mt-0.5 shrink-0" />
              <span>
                {stats.staleCleaning.length === 1 ? "Bed" : "Beds"} <b>{stats.staleCleaning.map((r) => r.number).join(", ")}</b> {stats.staleCleaning.length === 1 ? "has" : "have"} been in cleaning for over {STALE_HOURS} hours.
              </span>
            </p>
          )}

          {/* Legend + filters */}
          <div className="card mb-5 flex flex-col gap-3 p-3 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by status">
              <FilterChip active={statusFilter === "all"} onClick={() => setStatusFilter("all")} label="All beds" count={stats.total} />
              {ROOM_STATUSES.map((s) => (
                <FilterChip key={s} active={statusFilter === s} onClick={() => setStatusFilter(statusFilter === s ? "all" : s)} label={STATUS_META[s].label} count={stats.byStatus[s]} color={STATUS_META[s].color} />
              ))}
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="room-type" className="text-xs font-semibold text-muted">Bed type</label>
              <select id="room-type" className="field min-h-9! w-auto! py-1.5! text-sm" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as Filter<RoomType>)}>
                <option value="all">All types</option>
                {types.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>

          {floors.length === 0 ? (
            <EmptyState
              icon="bed"
              title={rooms.length ? "No beds match these filters" : "No beds yet"}
              text={rooms.length ? "Clear the filters to see the whole board." : "Beds will appear here once they are added."}
              action={rooms.length ? <button type="button" className="btn btn-ghost" onClick={() => { setStatusFilter("all"); setTypeFilter("all"); }}>Clear filters</button> : undefined}
            />
          ) : (
            <div className="space-y-6">
              {floors.map((f) => (
                <section key={f.floor} aria-label={floorName(f.floor)}>
                  <div className="mb-3 flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy text-sm font-bold text-white">{f.floor}F</span>
                    <h2 className="text-lg font-bold text-ink">{floorName(f.floor)}</h2>
                    <span className="text-xs font-medium text-muted">{f.count} bed{f.count === 1 ? "" : "s"}</span>
                    <span className="h-px flex-1 bg-line" />
                  </div>
                  <div className="grid gap-4 xl:grid-cols-2">
                    {f.wards.map((w) => (
                      <div key={w.ward} className="card p-4">
                        <div className="mb-3 flex items-center justify-between gap-2">
                          <h3 className="text-sm font-bold text-navy">{w.ward}</h3>
                          <span className="text-xs text-muted">
                            <b className="text-ok">{w.rooms.filter((r) => r.status === "available").length}</b> free of {w.rooms.length}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-3 2xl:grid-cols-4">
                          {w.rooms.map((r) => (
                            <RoomTile key={r.id} room={r} now={now} flashing={!!flash[r.id]} selected={r.id === selectedId} onOpen={() => openRoom(r)} />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}

          <p className="mt-6 flex items-center gap-2 text-xs text-muted">
            <Icon name="shield" size={14} /> Patient names show to signed-in staff only. Occupancy changes through admission, transfer and discharge; empty beds can be marked for cleaning, reservation or maintenance.
          </p>
        </>
      )}

      {/* Edit panel */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-end justify-end sm:items-stretch" role="dialog" aria-modal="true" aria-label={`Bed ${selected.number}`}>
          <button type="button" aria-label="Close" className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]" onClick={close} />
          <div className="animate-rise relative flex max-h-[90vh] w-full flex-col overflow-y-auto rounded-t-3xl bg-white shadow-lift sm:max-h-none sm:w-[26rem] sm:rounded-none sm:rounded-l-3xl">
            <div className="flex items-start justify-between gap-3 border-b border-line p-5" style={{ background: STATUS_META[selected.status].soft }}>
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em]" style={{ color: STATUS_META[selected.status].text }}>{selected.ward}</p>
                <p className="mt-1 flex items-center gap-2 text-3xl font-bold tracking-tight text-ink">
                  Bed {selected.number} {selected.sample && <SampleTag />}
                </p>
                <p className="mt-1 text-sm text-muted">{floorName(selected.floor)} · {selected.type}</p>
              </div>
              <button type="button" onClick={close} aria-label="Close panel" className="rounded-lg p-2 text-muted hover:bg-white/70 hover:text-ink">
                <Icon name="close" size={20} />
              </button>
            </div>

            <div className="flex-1 space-y-5 p-5">
              {selected.patient ? (
                <div className="space-y-3">
                  <div className="rounded-2xl border border-line p-4">
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">Patient</p>
                    <p className="mt-1 text-lg font-bold text-ink">{selected.patient.name}</p>
                    <p className="font-mono text-xs text-muted">{selected.patient.hospitalNo} · {selected.patient.encNo}</p>
                    <dl className="mt-3 space-y-1.5 text-sm">
                      <div className="flex gap-2"><dt className="w-24 shrink-0 text-muted">Doctor</dt><dd className="text-ink">{selected.patient.doctorName || "Not set"}</dd></div>
                      <div className="flex gap-2"><dt className="w-24 shrink-0 text-muted">Diagnosis</dt><dd className="text-ink">{selected.patient.diagnosis || "Not set"}</dd></div>
                      <div className="flex gap-2"><dt className="w-24 shrink-0 text-muted">In this bed</dt><dd className="text-ink">{since(selected.patient.since, now)}</dd></div>
                    </dl>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Link href={`/admin/encounters/${selected.patient.encounterId}`} className="btn btn-primary"><Icon name="receipt" size={16} /> Account</Link>
                    <Link href="/admin/admissions" className="btn btn-ghost">Admissions</Link>
                  </div>
                  <p className="flex items-start gap-2 rounded-xl bg-cloud px-3 py-2.5 text-xs text-muted">
                    <Icon name="info" size={14} className="mt-0.5 shrink-0" /> Occupancy changes through admission, transfer or discharge, so this bed has no manual status buttons.
                  </p>
                </div>
              ) : (
              <div>
                <p className="label">Status</p>
                <div className="grid grid-cols-1 gap-2" role="radiogroup" aria-label="Bed status">
                  {MANUAL_STATUSES.map((s) => {
                    const active = selected.status === s;
                    return (
                      <button
                        key={s}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => !active && void save(selected, { status: s })}
                        className="flex items-center gap-3 rounded-xl border-2 px-3.5 py-3 text-left text-sm font-semibold transition"
                        style={active ? { borderColor: STATUS_META[s].color, background: STATUS_META[s].soft, color: STATUS_META[s].text } : { borderColor: "var(--color-line)", color: "var(--color-ink)" }}
                      >
                        <span className="h-3 w-3 rounded-full" style={{ background: STATUS_META[s].color }} />
                        <span className="flex-1">{STATUS_META[s].label}</span>
                        {active && <Icon name="check" size={18} />}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-xs text-muted">To put a patient in this bed, admit them from Admissions or the ER.</p>
              </div>
              )}

              <div>
                <label className="label" htmlFor="room-note">Note for staff <span className="font-normal text-muted">(no patient details)</span></label>
                <div className="flex gap-2">
                  <input id="room-note" className="field" maxLength={140} placeholder="e.g. Aircon servicing until 3 PM" value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} />
                  <button
                    type="button"
                    className="btn btn-ghost shrink-0"
                    disabled={savingNote || noteDraft.trim() === selected.note}
                    onClick={async () => { setSavingNote(true); await save(selected, { note: noteDraft.trim() }); setSavingNote(false); }}
                  >
                    {savingNote ? "Saving…" : "Save"}
                  </button>
                </div>
              </div>

              {saveError && <ErrorNote message={saveError} />}

              <p className="flex items-center gap-2 rounded-xl bg-cloud px-3 py-2.5 text-xs text-muted">
                <Icon name="clock" size={14} /> Updated {timeAgo(selected.updatedAt, now)} by <b className="font-semibold text-navy">{selected.updatedBy}</b>
              </p>
            </div>

            <div className="border-t border-line p-4">
              <button type="button" className="btn btn-primary w-full" onClick={close}>Done</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function FilterChip({ active, onClick, label, count, color }: { active: boolean; onClick: () => void; label: string; count: number; color?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${active ? "border-navy bg-navy text-white" : "border-line bg-white text-navy hover:border-sky hover:bg-mist"}`}
    >
      {color && <span className="h-2.5 w-2.5 rounded-full" style={{ background: color, boxShadow: active ? "0 0 0 2px rgb(255 255 255 / 0.5)" : undefined }} />}
      {label}
      <span className={`rounded-full px-1.5 text-[0.7rem] leading-5 ${active ? "bg-white/20" : "bg-mist text-blue"}`}>{count}</span>
    </button>
  );
}

function RoomTile({ room, now, flashing, selected, onOpen }: { room: BoardRoom; now: number; flashing: boolean; selected: boolean; onOpen: () => void }) {
  const meta = STATUS_META[room.status];
  const stale = room.status === "cleaning" && now - new Date(room.updatedAt).getTime() > STALE_HOURS * 3600_000;
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Bed ${room.number}, ${room.type}, ${meta.label}${room.patient ? `, ${room.patient.name}` : ""}. Updated ${timeAgo(room.updatedAt, now)} by ${room.updatedBy}`}
      className={`group relative overflow-hidden rounded-2xl border p-3 text-left transition duration-300 hover:-translate-y-0.5 hover:shadow-soft ${selected ? "ring-2 ring-navy ring-offset-2" : ""} ${flashing ? "scale-[1.04] shadow-lift ring-4 ring-gold" : ""}`}
      style={{ background: meta.soft, borderColor: `${meta.color}33` }}
    >
      <span className="absolute inset-y-0 left-0 w-1.5 transition-colors duration-500" style={{ background: meta.color }} />
      <span className="flex items-start justify-between gap-1 pl-1.5">
        <span className="text-lg font-bold leading-none tracking-tight text-ink">{room.number}</span>
        {stale ? (
          <span title="In cleaning for over 3 hours" className="text-[#b07a00]"><Icon name="clock" size={15} /></span>
        ) : flashing ? (
          <span className="rounded-full bg-gold px-1.5 text-[0.6rem] font-bold uppercase leading-4 text-ink">Updated</span>
        ) : null}
      </span>
      <span className="mt-2 flex items-center gap-1.5 pl-1.5 text-xs font-bold" style={{ color: meta.text }}>
        <span className="h-2 w-2 rounded-full" style={{ background: meta.color }} />
        {meta.label}
      </span>
      {room.patient ? (
        <>
          <span className="mt-1 block truncate pl-1.5 text-[0.75rem] font-semibold text-ink">{shortName(room.patient.name)}</span>
          <span className="mt-0.5 block truncate pl-1.5 text-[0.68rem] text-muted">{room.type} · {since(room.patient.since, now)}</span>
        </>
      ) : (
        <>
          <span className="mt-1 block truncate pl-1.5 text-[0.7rem] text-muted">{room.type}</span>
          <span className="mt-0.5 block truncate pl-1.5 text-[0.68rem] text-muted/80">
            {room.note ? room.note : `${timeAgo(room.updatedAt, now)} · ${room.updatedBy}`}
          </span>
        </>
      )}
    </button>
  );
}
