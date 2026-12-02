"use client";

import { useMemo, useState } from "react";
import { api } from "@/lib/admin/client";
import { formatDateTime, timeAgo } from "@/lib/format";
import type { Feedback, FeedbackStatus } from "@/lib/types";
import { useData, useNow } from "./hooks";
import { Icon } from "./icons";
import { TablePager, usePaged } from "./Pagination";
import { EmptyState, ErrorNote, PageHeader, Pill, SampleTag, SkeletonRows, URGENCY_TONE, type Tone } from "./ui";

type Payload = { feedback: Feedback[]; departments: string[] };

const STATUS_LABEL: Record<FeedbackStatus, string> = { new: "New", in_review: "In review", resolved: "Resolved" };
const STATUS_TONE: Record<FeedbackStatus, Tone> = { new: "red", in_review: "amber", resolved: "green" };
const TYPE_TONE: Record<Feedback["type"], Tone> = { Compliment: "green", Concern: "red", Suggestion: "blue", Question: "purple" };
const EXTRA_TEAMS = ["Patient Relations", "Nursing Service", "Billing", "HMO Department", "Engineering", "Housekeeping"];

export function FeedbackInbox({ engineLabel }: { engineLabel: string }) {
  const { data, setData, error, loading, reload } = useData<Payload>("/api/admin/feedback", 15_000);
  const [filter, setFilter] = useState<FeedbackStatus | "all">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const now = useNow();

  const list = useMemo(() => (data?.feedback ?? []).filter((f) => filter === "all" || f.status === filter), [data, filter]);
  const selected = data?.feedback.find((f) => f.id === selectedId) ?? null;
  const paged = usePaged(list, 8, filter);
  const counts = useMemo(() => {
    const c: Record<string, number> = { all: data?.feedback.length ?? 0, new: 0, in_review: 0, resolved: 0 };
    for (const f of data?.feedback ?? []) c[f.status]++;
    return c;
  }, [data]);
  const teams = useMemo(() => [...new Set([...EXTRA_TEAMS, ...(data?.departments ?? [])])], [data]);

  // Load the stored draft into the editor when another item is opened or the agent writes a new one.
  const storedDraft = selected?.draftReply ?? "";
  const draftKey = `${selectedId ?? ""}|${storedDraft}`;
  const [loadedKey, setLoadedKey] = useState(draftKey);
  if (loadedKey !== draftKey) {
    setLoadedKey(draftKey);
    setDraft(storedDraft);
  }

  function replace(fb: Feedback) {
    setData((d) => (d ? { ...d, feedback: d.feedback.map((x) => (x.id === fb.id ? fb : x)) } : d));
  }

  async function act(key: string, run: () => Promise<{ feedback: Feedback }>, done?: string) {
    setBusy(key);
    setActionError("");
    setNotice("");
    try {
      const result = await run();
      replace(result.feedback);
      if (done) setNotice(done);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  const patch = (id: string, body: Record<string, unknown>) => api<{ feedback: Feedback }>(`/api/admin/feedback/${id}`, { method: "PATCH", body });

  async function triageAll() {
    setBusy("all");
    setActionError("");
    setNotice("");
    try {
      const { done } = await api<{ done: number }>("/api/admin/feedback/triage-all", { method: "POST" });
      await reload();
      setNotice(done ? `The Feedback agent sorted ${done} new item${done === 1 ? "" : "s"}. Review each draft before approving.` : "There were no new items to sort.");
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Hospital"
        title="Feedback inbox"
        description="Compliments, concerns, suggestions and questions from the website and the chatbot."
        actions={
          <button type="button" className="btn btn-primary" onClick={() => void triageAll()} disabled={busy !== null || !counts.new}>
            <Icon name="sparkles" size={17} /> {busy === "all" ? "Sorting…" : `Triage all new (${counts.new})`}
          </button>
        }
      />

      {notice && <p className="mb-4 flex items-center gap-2 rounded-xl border border-[#bfe6d6] bg-[#e3f6ef] px-4 py-2.5 text-sm text-[#0b6b4e]"><Icon name="check" size={16} /> {notice}</p>}
      {actionError && <div className="mb-4"><ErrorNote message={actionError} /></div>}

      <div className="mb-4 flex flex-wrap gap-1.5" role="group" aria-label="Filter by status">
        {(["all", "new", "in_review", "resolved"] as const).map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={filter === s}
            onClick={() => setFilter(s)}
            className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${filter === s ? "border-navy bg-navy text-white" : "border-line bg-white text-navy hover:bg-mist"}`}
          >
            {s === "all" ? "All" : STATUS_LABEL[s]}
            <span className={`rounded-full px-1.5 leading-5 ${filter === s ? "bg-white/20" : "bg-mist text-blue"}`}>{counts[s]}</span>
          </button>
        ))}
      </div>

      {loading && <SkeletonRows rows={5} />}
      {!loading && error && !data && <ErrorNote message={error} />}

      {data && (
        <div className="grid gap-4 lg:grid-cols-[23rem_1fr] lg:items-start">
          {/* List */}
          <div className={`${selected ? "hidden lg:block" : ""}`}>
            {list.length === 0 ? (
              <EmptyState icon="message" title="Nothing here" text="No feedback with this status right now." />
            ) : (
              <div className="card overflow-hidden">
              <ul className="divide-y divide-line">
                {paged.items.map((f) => (
                  <li key={f.id}>
                    <button
                      type="button"
                      onClick={() => { setSelectedId(f.id); setNotice(""); setActionError(""); }}
                      aria-current={f.id === selectedId}
                      className={`block w-full px-4 py-3.5 text-left transition ${f.id === selectedId ? "bg-mist" : "hover:bg-cloud"}`}
                    >
                      <span className="flex items-center gap-2">
                        {f.status === "new" && <span className="h-2 w-2 shrink-0 rounded-full bg-er" aria-label="New" />}
                        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">{f.name || "Anonymous"}</span>
                        <span className="shrink-0 text-xs text-muted">{timeAgo(f.createdAt, now)}</span>
                      </span>
                      <span className="mt-1 line-clamp-2 text-sm leading-snug text-muted">{f.message}</span>
                      <span className="mt-2 flex flex-wrap items-center gap-1.5">
                        <Pill tone={TYPE_TONE[f.type]}>{f.type}</Pill>
                        <Pill tone="neutral">{f.department}</Pill>
                        {f.urgency && <Pill tone={URGENCY_TONE[f.urgency]} dot>{f.urgency} urgency</Pill>}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <TablePager paged={paged} label="Inbox pages" noun="messages" />
              </div>
            )}
          </div>

          {/* Detail */}
          <div className={`${selected ? "" : "hidden lg:block"}`}>
            {!selected ? (
              <EmptyState icon="message" title="Pick a message" text="Choose an item on the left to read it, sort it and prepare a reply." />
            ) : (
              <article className="card overflow-hidden">
                <div className="border-b border-line p-5">
                  <button type="button" onClick={() => setSelectedId(null)} className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-blue lg:hidden">
                    <Icon name="chevron" size={14} className="rotate-180" /> Back to inbox
                  </button>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="flex flex-wrap items-center gap-2 text-lg font-bold text-ink">
                        {selected.name || "Anonymous"} {selected.sample && <SampleTag />}
                      </h2>
                      <p className="mt-0.5 text-sm text-muted">
                        {selected.contact || "No contact given"} · {formatDateTime(selected.createdAt)} · via {selected.source === "chat" ? "chatbot" : "website form"}
                      </p>
                    </div>
                    <Pill tone={STATUS_TONE[selected.status]} dot>{STATUS_LABEL[selected.status]}</Pill>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Pill tone={TYPE_TONE[selected.type]}>{selected.type}</Pill>
                    <Pill tone="neutral">{selected.department}</Pill>
                    <span className="inline-flex items-center gap-0.5 text-gold-deep" aria-label={`Rated ${selected.rating} out of 5`}>
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Icon key={i} name="star" size={15} fill={i < selected.rating ? "currentColor" : "none"} className={i < selected.rating ? "" : "text-line"} />
                      ))}
                    </span>
                  </div>
                  <p className="mt-4 whitespace-pre-wrap rounded-2xl bg-cloud p-4 text-[0.95rem] leading-relaxed text-ink">{selected.message}</p>
                </div>

                <div className="grid gap-4 border-b border-line p-5 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="fb-status">Status</label>
                    <select id="fb-status" className="field" value={selected.status} disabled={busy !== null} onChange={(e) => void act("status", () => patch(selected.id, { status: e.target.value }))}>
                      {(Object.keys(STATUS_LABEL) as FeedbackStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label" htmlFor="fb-assign">Assigned to</label>
                    <select id="fb-assign" className="field" value={selected.assignedTo ?? ""} disabled={busy !== null} onChange={(e) => void act("assign", () => patch(selected.id, { assignedTo: e.target.value }))}>
                      <option value="">Nobody yet</option>
                      {selected.assignedTo && !teams.includes(selected.assignedTo) && <option value={selected.assignedTo}>{selected.assignedTo}</option>}
                      {teams.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                </div>

                <div className="p-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                    <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
                      <Icon name="sparkles" size={17} className="text-[#7a4fd0]" /> Feedback agent
                      <span className="font-normal text-muted">· {engineLabel}</span>
                    </h3>
                    <button type="button" className="btn btn-ghost min-h-9! py-1.5! text-sm" disabled={busy !== null} onClick={() => void act("triage", () => api<{ feedback: Feedback }>(`/api/admin/feedback/${selected.id}/triage`, { method: "POST" }), "The agent sorted this item and wrote a draft. Please review it.")}>
                      <Icon name={selected.topic ? "refresh" : "sparkles"} size={15} /> {busy === "triage" ? "Thinking…" : selected.topic ? "Ask again" : "Ask the Feedback agent"}
                    </button>
                  </div>

                  {selected.topic ? (
                    <div className="mb-4 rounded-2xl border border-[#e0d4f7] bg-[#f7f3fd] p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <Pill tone="purple">{selected.topic}</Pill>
                        {selected.urgency && <Pill tone={URGENCY_TONE[selected.urgency]} dot>{selected.urgency} urgency</Pill>}
                      </div>
                      {selected.agentNote && <p className="mt-2 text-sm leading-relaxed text-[#43306e]">{selected.agentNote}</p>}
                    </div>
                  ) : (
                    <p className="mb-4 rounded-2xl bg-cloud p-4 text-sm text-muted">Not sorted yet. The agent can suggest a topic, an urgency level and a first draft of the reply.</p>
                  )}

                  <label className="label" htmlFor="fb-draft">Reply draft <span className="font-normal text-muted">(edit freely before approving)</span></label>
                  <textarea id="fb-draft" className="field min-h-44 leading-relaxed" rows={8} placeholder="Write a reply, or ask the agent for a first draft." value={draft} onChange={(e) => setDraft(e.target.value)} disabled={selected.status === "resolved"} />

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button type="button" className="btn btn-primary" disabled={busy !== null || !draft.trim() || selected.status === "resolved"} onClick={() => void act("approve", () => patch(selected.id, { draftReply: draft, approve: true }), "Reply approved and the item is marked as replied.")}>
                      <Icon name="check" size={17} /> {busy === "approve" ? "Saving…" : "Approve and mark as replied"}
                    </button>
                    <button type="button" className="btn btn-ghost" disabled={busy !== null || draft === (selected.draftReply ?? "") || selected.status === "resolved"} onClick={() => void act("draft", () => patch(selected.id, { draftReply: draft }), "Draft saved.")}>
                      {busy === "draft" ? "Saving…" : "Save draft"}
                    </button>
                    {selected.draftReply && selected.status !== "resolved" && (
                      <button type="button" className="btn btn-ghost" disabled={busy !== null} onClick={() => void act("dismiss", () => patch(selected.id, { dismissDraft: true }), "Draft dismissed.")}>
                        Dismiss draft
                      </button>
                    )}
                  </div>
                  <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-muted">
                    <Icon name="info" size={14} className="mt-0.5 shrink-0" />
                    Nothing is sent automatically. Approving records the reply and closes the item; in this presentation build your staff still contact the patient themselves.
                  </p>
                </div>
              </article>
            )}
          </div>
        </div>
      )}
    </>
  );
}
