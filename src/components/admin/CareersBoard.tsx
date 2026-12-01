"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { api } from "@/lib/admin/client";
import { formatDateTime } from "@/lib/format";
import type { Application } from "@/lib/types";
import { useData } from "./hooks";
import { Icon } from "./icons";
import { EmptyState, ErrorNote, PageHeader, Pill, SampleTag, SkeletonRows, type Tone } from "./ui";

type Row = Application & { jobTitle: string };
type JobInfo = { id: string; title: string; open: boolean; count: number };
type Status = Application["status"];

const LABEL: Record<Status, string> = { new: "New", shortlisted: "Shortlisted", interview: "Interview", closed: "Closed" };
const TONE: Record<Status, Tone> = { new: "red", shortlisted: "blue", interview: "purple", closed: "neutral" };

export function CareersBoard({ canEditJobs }: { canEditJobs: boolean }) {
  const { data, setData, error, loading } = useData<{ applications: Row[]; jobs: JobInfo[] }>("/api/admin/applications", 20_000);
  const [jobFilter, setJobFilter] = useState("all");
  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");

  const rows = useMemo(() => (data?.applications ?? []).filter((a) => jobFilter === "all" || a.jobId === jobFilter), [data, jobFilter]);

  async function setStatus(id: string, status: Status) {
    setBusy(id);
    setActionError("");
    try {
      const { application } = await api<{ application: Application }>(`/api/admin/applications/${id}`, { method: "PATCH", body: { status } });
      setData((d) => (d ? { ...d, applications: d.applications.map((a) => (a.id === id ? { ...a, ...application } : a)) } : d));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not update.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Website"
        title="Careers"
        description="Applications sent through the careers page, with the CV each applicant attached."
        actions={canEditJobs ? <Link href="/admin/content/jobs" className="btn btn-ghost"><Icon name="edit" size={16} /> Edit job openings</Link> : undefined}
      />

      {loading && <SkeletonRows rows={4} />}
      {!loading && error && !data && <ErrorNote message={error} />}

      {data && (
        <>
          <div className="mb-5 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter by position">
            <button type="button" aria-pressed={jobFilter === "all"} onClick={() => setJobFilter("all")} className={`shrink-0 rounded-2xl border px-4 py-2.5 text-left transition ${jobFilter === "all" ? "border-navy bg-navy text-white" : "border-line bg-white text-navy hover:bg-mist"}`}>
              <span className="block text-lg font-bold leading-none">{data.applications.length}</span>
              <span className="mt-1 block text-xs font-semibold">All applications</span>
            </button>
            {data.jobs.map((j) => (
              <button key={j.id} type="button" aria-pressed={jobFilter === j.id} onClick={() => setJobFilter(j.id)} className={`shrink-0 rounded-2xl border px-4 py-2.5 text-left transition ${jobFilter === j.id ? "border-navy bg-navy text-white" : "border-line bg-white text-navy hover:bg-mist"}`}>
                <span className="flex items-center gap-2">
                  <span className="text-lg font-bold leading-none">{j.count}</span>
                  {!j.open && <span className="rounded-full bg-[#eceff4] px-1.5 text-[0.65rem] font-bold uppercase leading-4 text-[#4d5567]">Closed</span>}
                </span>
                <span className="mt-1 block max-w-44 truncate text-xs font-semibold">{j.title}</span>
              </button>
            ))}
          </div>

          {actionError && <div className="mb-4"><ErrorNote message={actionError} /></div>}

          {rows.length === 0 ? (
            <EmptyState icon="briefcase" title="No applications yet" text="Applications sent from the careers page will be listed here." />
          ) : (
            <ul className="space-y-3">
              {rows.map((a) => (
                <li key={a.id} className="card p-4 md:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 text-base font-bold text-ink">{a.name} {a.sample && <SampleTag />}</p>
                      <p className="text-sm font-semibold text-blue">{a.jobTitle}</p>
                      <p className="mt-1 text-xs text-muted">{a.email} · {a.phone} · {formatDateTime(a.createdAt)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Pill tone={TONE[a.status]} dot>{LABEL[a.status]}</Pill>
                      <label className="sr-only" htmlFor={`st-${a.id}`}>Change status</label>
                      <select id={`st-${a.id}`} className="field min-h-9! w-auto! py-1.5! text-sm" value={a.status} disabled={busy === a.id} onChange={(e) => void setStatus(a.id, e.target.value as Status)}>
                        {(Object.keys(LABEL) as Status[]).map((s) => <option key={s} value={s}>{LABEL[s]}</option>)}
                      </select>
                    </div>
                  </div>
                  {a.message && <p className="mt-3 rounded-xl bg-cloud p-3 text-sm leading-relaxed text-ink">{a.message}</p>}
                  <div className="mt-3">
                    {a.cvFile ? (
                      <a href={`/api/admin/applications/${a.id}/cv`} className="inline-flex items-center gap-2 rounded-full border border-line px-3.5 py-1.5 text-sm font-semibold text-navy transition hover:border-sky hover:bg-mist">
                        <Icon name="download" size={15} /> {a.cvName || "Download CV"}
                      </a>
                    ) : (
                      <span className="inline-flex items-center gap-2 text-xs text-muted"><Icon name="file" size={14} /> No CV attached</span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}
