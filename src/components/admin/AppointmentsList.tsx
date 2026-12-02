"use client";

import { useMemo, useState } from "react";
import { api } from "@/lib/admin/client";
import { formatDate, timeAgo } from "@/lib/format";
import type { Appointment } from "@/lib/types";
import { useData, useNow } from "./hooks";
import { Icon } from "./icons";
import { TablePager, usePaged } from "./Pagination";
import { EmptyState, ErrorNote, PageHeader, Pill, SampleTag, SkeletonRows, type Tone } from "./ui";

type Row = Appointment & { departmentName: string; doctorName: string };
type Status = Appointment["status"];

const LABEL: Record<Status, string> = { new: "New", confirmed: "Confirmed", done: "Done", cancelled: "Cancelled" };
const TONE: Record<Status, Tone> = { new: "red", confirmed: "blue", done: "green", cancelled: "neutral" };

export function AppointmentsList() {
  const { data, setData, error, loading } = useData<{ appointments: Row[] }>("/api/admin/appointments", 15_000);
  const [filter, setFilter] = useState<Status | "all">("all");
  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const now = useNow();

  const rows = useMemo(() => (data?.appointments ?? []).filter((a) => filter === "all" || a.status === filter), [data, filter]);
  const paged = usePaged(rows, 8, filter);
  const count = (s: Status | "all") => (s === "all" ? (data?.appointments.length ?? 0) : (data?.appointments.filter((a) => a.status === s).length ?? 0));

  async function setStatus(id: string, status: Status) {
    setBusy(id);
    setActionError("");
    try {
      const { appointment } = await api<{ appointment: Appointment }>(`/api/admin/appointments/${id}`, { method: "PATCH", body: { status } });
      setData((d) => (d ? { appointments: d.appointments.map((a) => (a.id === id ? { ...a, ...appointment } : a)) } : d));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not update.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <PageHeader eyebrow="Hospital" title="Appointment requests" description="Requests from the website form and the chatbot. Call the patient to confirm the day and time, then mark it here." />

      <div className="mb-4 flex flex-wrap gap-1.5" role="group" aria-label="Filter by status">
        {(["all", "new", "confirmed", "done", "cancelled"] as const).map((s) => (
          <button key={s} type="button" aria-pressed={filter === s} onClick={() => setFilter(s)} className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${filter === s ? "border-navy bg-navy text-white" : "border-line bg-white text-navy hover:bg-mist"}`}>
            {s === "all" ? "All" : LABEL[s]}
            <span className={`rounded-full px-1.5 leading-5 ${filter === s ? "bg-white/20" : "bg-mist text-blue"}`}>{count(s)}</span>
          </button>
        ))}
      </div>

      {actionError && <div className="mb-4"><ErrorNote message={actionError} /></div>}
      {loading && <SkeletonRows rows={4} />}
      {!loading && error && !data && <ErrorNote message={error} />}
      {data && rows.length === 0 && <EmptyState icon="calendar" title="No requests here" text="New requests from the website and chatbot will appear in this list." />}

      {rows.length > 0 && (
        <ul className="grid gap-3 xl:grid-cols-2">
          {paged.items.map((a) => (
            <li key={a.id} className="card flex flex-col p-4 md:p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 text-base font-bold text-ink">{a.name} {a.sample && <SampleTag />}</p>
                  <a href={`tel:${a.phone.replace(/[^\d+]/g, "")}`} className="mt-0.5 inline-flex items-center gap-1.5 text-sm font-semibold text-blue hover:underline">
                    <Icon name="phone" size={14} /> {a.phone}
                  </a>
                </div>
                <div className="flex items-center gap-1.5">
                  <Pill tone={a.source === "chat" ? "purple" : "neutral"}>{a.source === "chat" ? "Chatbot" : "Website"}</Pill>
                  <Pill tone={TONE[a.status]} dot>{LABEL[a.status]}</Pill>
                </div>
              </div>

              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 rounded-xl bg-cloud p-3 text-sm">
                <div><dt className="text-xs text-muted">Preferred day</dt><dd className="font-semibold text-ink">{formatDate(a.preferredDate, { weekday: "short", month: "short", day: "numeric" })} · {a.preferredTime}</dd></div>
                <div><dt className="text-xs text-muted">Department</dt><dd className="font-semibold text-ink">{a.departmentName}</dd></div>
                <div className="col-span-2"><dt className="text-xs text-muted">Doctor</dt><dd className="font-semibold text-ink">{a.doctorName || "Any available doctor"}</dd></div>
                <div className="col-span-2"><dt className="text-xs text-muted">Reason given</dt><dd className="text-ink">{a.reason || "Not stated"}</dd></div>
              </dl>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-muted">Requested {timeAgo(a.createdAt, now)}</span>
                <div className="flex flex-wrap gap-1.5">
                  {a.status === "new" && <button type="button" className="btn btn-primary min-h-9! py-1.5! text-sm" disabled={busy === a.id} onClick={() => void setStatus(a.id, "confirmed")}><Icon name="check" size={15} /> Confirm</button>}
                  {a.status === "confirmed" && <button type="button" className="btn btn-primary min-h-9! py-1.5! text-sm" disabled={busy === a.id} onClick={() => void setStatus(a.id, "done")}><Icon name="check" size={15} /> Mark done</button>}
                  {(a.status === "new" || a.status === "confirmed") && <button type="button" className="btn btn-ghost min-h-9! py-1.5! text-sm" disabled={busy === a.id} onClick={() => void setStatus(a.id, "cancelled")}>Cancel</button>}
                  {(a.status === "done" || a.status === "cancelled") && <button type="button" className="btn btn-ghost min-h-9! py-1.5! text-sm" disabled={busy === a.id} onClick={() => void setStatus(a.id, "new")}><Icon name="refresh" size={14} /> Reopen</button>}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      {rows.length > 0 && (
        <div className="card mt-3 overflow-hidden [&>div]:border-t-0">
          <TablePager paged={paged} label="Appointment request pages" noun="requests" />
        </div>
      )}
    </>
  );
}
