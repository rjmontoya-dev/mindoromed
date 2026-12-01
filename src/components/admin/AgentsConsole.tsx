"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { api } from "@/lib/admin/client";
import type { ArticleDraft, OpsAnswer, OpsSummary } from "@/lib/agents/types";
import { formatDateTime } from "@/lib/format";
import type { AgentName, AgentRun, NewsCategory } from "@/lib/types";
import { useData } from "./hooks";
import { Icon, type IconName } from "./icons";
import { EmptyState, EngineTag, ErrorNote, PageHeader, Pill, type Tone } from "./ui";

const AGENTS: { key: AgentName; name: string; icon: IconName; where: string; does: string; guard: string }[] = [
  { key: "front-desk", name: "Front desk", icon: "bot", where: "Public website chat",
    does: "Answers visitors in English, Filipino or Taglish using only the site's own content: doctor schedules, HMO steps, visiting hours, directions. Files appointment requests and passes messages to the inbox.",
    guard: "Never diagnoses or gives medical advice. Emergency words show the ER call button at once." },
  { key: "feedback", name: "Feedback", icon: "message", where: "Feedback inbox",
    does: "Sorts each new message by topic and urgency and writes a first draft of the reply.",
    guard: "A staff member edits and approves every reply. Nothing is sent by the agent." },
  { key: "content", name: "Content", icon: "pen", where: "This page, then News",
    does: "Turns a pasted Facebook post or rough notes into a news article, with a Filipino version.",
    guard: "Saved as an unpublished draft. An editor publishes it from the CMS." },
  { key: "operations", name: "Operations", icon: "activity", where: "Dashboard and this page",
    does: "Summarises rooms and queues, flags rooms stuck in cleaning, and answers questions like \"how many private rooms are free?\"",
    guard: "Reads room status only. It sees no patient names or records and changes nothing." },
  { key: "registration", name: "Registration helper", icon: "userPlus", where: "Patients › Register (Admitting)",
    does: "Fills the registration form from a photo of the patient's ID, or from typed ID details, and warns when the person may already have a record.",
    guard: "The photo is read and not saved. The clerk checks every field and decides on any possible duplicate." },
  { key: "discharge", name: "Discharge packet", icon: "clipboard", where: "Visit › Discharge (Doctor)",
    does: "Drafts the discharge summary, take-home medicines, warning signs and follow-up date in English or Filipino from the chart.",
    guard: "Stays a draft until the doctor edits and signs it. Never adds a medicine that is not on the chart." },
  { key: "charge-check", name: "Charge checker", icon: "list", where: "Visit › Checks (Billing)",
    does: "Compares doctor orders, lab work, medicines given and room days against the posted charges, and flags missed or doubled items.",
    guard: "The comparison is done in code. Billing posts or removes each item after checking the chart." },
  { key: "claims", name: "Claims prep", icon: "shield", where: "Visit › Checks (Billing)",
    does: "Fills the PhilHealth claim fields, suggests the ICD-10 code, lists missing documents and drafts the HMO letter of authorization request.",
    guard: "Case-rate amounts in this demo are samples. Billing confirms the amount before the deduction is applied." },
  { key: "close-out", name: "Close-out reconciler", icon: "wallet", where: "Cashier › Close my shift",
    does: "Matches the shift's receipts with the counted cash, card, e-wallet and checks, finds skipped receipt numbers and explains any difference.",
    guard: "Amounts come from the receipts, never from the model. It does not accuse anyone; the supervisor reviews the close." },
];

const RUN_TONE: Record<AgentRun["status"], Tone> = { pending: "amber", approved: "green", dismissed: "neutral", info: "blue" };
const RUN_LABEL: Record<AgentRun["status"], string> = { pending: "Waiting for staff", approved: "Approved by staff", dismissed: "Dismissed", info: "Information only" };
const AGENT_LABEL: Record<AgentName, string> = {
  "front-desk": "Front desk", feedback: "Feedback", content: "Content", operations: "Operations", registration: "Registration helper",
  discharge: "Discharge packet", "charge-check": "Charge checker", claims: "Claims prep", "close-out": "Close-out reconciler",
};
const CATEGORIES: NewsCategory[] = ["Announcement", "Health tip", "Training", "Community"];
const ASK_IDEAS = ["How many private rooms are free?", "Which rooms are in cleaning?", "What is the occupancy rate?", "How many ICU beds are available?", "Which doctors have clinic today?"];

export function AgentsConsole({ live, canContent, canRooms }: { live: boolean; canContent: boolean; canRooms: boolean }) {
  const runs = useData<{ runs: AgentRun[] }>("/api/admin/agents/runs", 20_000);

  return (
    <>
      <PageHeader
        eyebrow="System"
        title="Agents"
        description="Nine helpers that take routine work off your staff. Each one drafts or checks; a person decides."
        actions={
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-2 text-xs font-semibold text-navy">
            <span className={`h-2.5 w-2.5 rounded-full ${live ? "bg-[#7a4fd0]" : "bg-[#7c8598]"}`} />
            Engine: {live ? "Claude" : "Built-in rules (no API key)"}
          </span>
        }
      />

      <div className="mb-5 flex items-start gap-3 rounded-2xl border border-[#f0de8a] bg-[#fff7d1] px-4 py-3.5 text-sm text-[#5c4500]">
        <Icon name="shield" size={18} className="mt-0.5 shrink-0" />
        <p>
          <b>Agents draft, staff approve.</b> No agent publishes a post, replies to a patient or changes a room by itself. Every agent action is recorded in the run history below and in the activity log.
          {!live && " This build is running on the built-in rules, so answers are simpler. Add an ANTHROPIC_API_KEY to the project settings file to switch the agents to Claude."}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {AGENTS.map((a) => (
          <article key={a.key} className="card flex flex-col p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#efe8fb] text-[#5a34a8]"><Icon name={a.icon} size={20} /></span>
              <Pill tone="green" dot>Active</Pill>
            </div>
            <h2 className="text-base font-bold text-ink">{a.name} agent</h2>
            <p className="text-xs font-semibold text-blue">{a.where}</p>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{a.does}</p>
            <p className="mt-3 flex items-start gap-2 rounded-xl bg-cloud p-2.5 text-xs leading-relaxed text-navy">
              <Icon name="shield" size={13} className="mt-0.5 shrink-0" /> {a.guard}
            </p>
          </article>
        ))}
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-2">
        {canContent ? <ContentAgent onChange={runs.reload} /> : (
          <section className="card p-5 md:p-6">
            <h2 className="mb-2 flex items-center gap-2 text-base font-bold text-ink"><Icon name="pen" size={18} className="text-[#7a4fd0]" /> Content agent</h2>
            <p className="text-sm text-muted">Your role does not edit website content, so this tool is available to editors.</p>
          </section>
        )}
        {canRooms ? <OperationsAgent onChange={runs.reload} /> : (
          <section className="card p-5 md:p-6">
            <h2 className="mb-2 flex items-center gap-2 text-base font-bold text-ink"><Icon name="activity" size={18} className="text-[#7a4fd0]" /> Operations agent</h2>
            <p className="text-sm text-muted">Your role does not open the room board, so this tool is available to nurse stations and administrators.</p>
          </section>
        )}
      </div>

      <section className="mt-6" aria-labelledby="runs-title">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="runs-title" className="text-lg font-bold text-ink">Run history</h2>
          <button type="button" className="btn btn-ghost min-h-9! py-1.5! text-sm" onClick={() => void runs.reload()}><Icon name="refresh" size={14} /> Refresh</button>
        </div>
        {runs.error && !runs.data && <ErrorNote message={runs.error} />}
        {runs.loading && <div className="skeleton h-32 rounded-2xl" />}
        {runs.data && runs.data.runs.length === 0 && <EmptyState icon="sparkles" title="No runs yet" text="Try the Content or Operations agent above, or sort a message in the feedback inbox." />}
        {runs.data && runs.data.runs.length > 0 && (
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[44rem] text-left text-sm">
              <thead className="border-b border-line bg-cloud text-xs uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">When</th>
                  <th className="px-4 py-3 font-semibold">Agent</th>
                  <th className="px-4 py-3 font-semibold">What it did</th>
                  <th className="px-4 py-3 font-semibold">Engine</th>
                  <th className="px-4 py-3 font-semibold">Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {runs.data.runs.map((r) => (
                  <tr key={r.id} className="align-top">
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-muted">{formatDateTime(r.at)}</td>
                    <td className="whitespace-nowrap px-4 py-3 font-semibold text-navy">{AGENT_LABEL[r.agent]}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-ink">{r.title}</p>
                      <p className="mt-0.5 line-clamp-2 text-xs text-muted">{r.output}</p>
                    </td>
                    <td className="px-4 py-3"><EngineTag engine={r.engine} /></td>
                    <td className="px-4 py-3"><Pill tone={RUN_TONE[r.status]}>{RUN_LABEL[r.status]}</Pill></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

function ContentAgent({ onChange }: { onChange: () => Promise<void> }) {
  const [notes, setNotes] = useState("");
  const [category, setCategory] = useState("auto");
  const [draft, setDraft] = useState<ArticleDraft | null>(null);
  const [runId, setRunId] = useState("");
  const [lang, setLang] = useState<"en" | "fil">("en");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [savedTitle, setSavedTitle] = useState("");

  async function generate(e: FormEvent) {
    e.preventDefault();
    setBusy("draft");
    setError("");
    setSavedTitle("");
    try {
      const result = await api<{ draft: ArticleDraft; runId: string }>("/api/admin/agents/content", { method: "POST", body: { notes, category: category === "auto" ? undefined : category } });
      setDraft(result.draft);
      setRunId(result.runId);
      setLang("en");
      await onChange();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not draft the article.");
    } finally {
      setBusy(null);
    }
  }

  async function decide(dismiss: boolean) {
    if (!draft) return;
    setBusy(dismiss ? "dismiss" : "save");
    setError("");
    try {
      await api("/api/admin/agents/content/save", { method: "POST", body: dismiss ? { runId, dismiss: true } : { runId, ...draft } });
      if (!dismiss) {
        setSavedTitle(draft.title);
        setNotes("");
      }
      setDraft(null);
      await onChange();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setBusy(null);
    }
  }

  const edit = (patch: Partial<ArticleDraft>) => setDraft((d) => (d ? { ...d, ...patch } : d));

  return (
    <section className="card p-5 md:p-6" aria-labelledby="content-agent">
      <h2 id="content-agent" className="mb-1 flex items-center gap-2 text-base font-bold text-ink"><Icon name="pen" size={18} className="text-[#7a4fd0]" /> Content agent</h2>
      <p className="mb-4 text-sm text-muted">Paste a Facebook post or rough notes. You get an article draft in English and Filipino to review.</p>

      {savedTitle && (
        <p className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-[#bfe6d6] bg-[#e3f6ef] px-4 py-2.5 text-sm text-[#0b6b4e]">
          <Icon name="check" size={16} /> Saved &ldquo;{savedTitle}&rdquo; as an unpublished draft.
          <Link href="/admin/content/news" className="font-semibold underline">Open in News</Link>
        </p>
      )}

      {!draft && (
        <form onSubmit={generate} className="space-y-3">
          <div>
            <label className="label" htmlFor="ca-notes">Notes or pasted post</label>
            <textarea id="ca-notes" className="field min-h-40" rows={7} placeholder="e.g. Free flu vaccines for senior citizens this Saturday, 8 AM to 12 noon at the main lobby. Bring your senior citizen ID. First 100 only." value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="label" htmlFor="ca-cat">Category</label>
              <select id="ca-cat" className="field w-auto!" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="auto">Let the agent choose</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <button type="submit" className="btn btn-primary" disabled={busy !== null || notes.trim().length < 15}>
              <Icon name="sparkles" size={17} /> {busy === "draft" ? "Drafting…" : "Draft article"}
            </button>
          </div>
        </form>
      )}

      {draft && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Pill tone="amber" dot>Draft for review</Pill>
              <EngineTag engine={draft.engine} />
            </div>
            <div className="inline-flex rounded-full border border-line bg-cloud p-0.5 text-xs font-semibold" role="group" aria-label="Language">
              {(["en", "fil"] as const).map((l) => (
                <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)} className={`rounded-full px-3 py-1.5 transition ${lang === l ? "bg-navy text-white" : "text-navy"}`}>
                  {l === "en" ? "English" : "Filipino"}
                </button>
              ))}
            </div>
          </div>

          {lang === "en" ? (
            <>
              <div>
                <label className="label" htmlFor="cd-title">Title</label>
                <input id="cd-title" className="field font-semibold" value={draft.title} onChange={(e) => edit({ title: e.target.value })} />
              </div>
              <div className="grid gap-3 sm:grid-cols-[12rem_1fr]">
                <div>
                  <label className="label" htmlFor="cd-cat">Category</label>
                  <select id="cd-cat" className="field" value={draft.category} onChange={(e) => edit({ category: e.target.value as NewsCategory })}>
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="cd-excerpt">Short summary</label>
                  <input id="cd-excerpt" className="field" value={draft.excerpt} onChange={(e) => edit({ excerpt: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="cd-body">Article (one paragraph per line)</label>
                <textarea id="cd-body" className="field min-h-44 leading-relaxed" rows={8} value={draft.body.join("\n")} onChange={(e) => edit({ body: e.target.value.split("\n") })} />
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="label" htmlFor="cd-title-fil">Pamagat (Filipino)</label>
                <input id="cd-title-fil" className="field font-semibold" value={draft.titleFil} onChange={(e) => edit({ titleFil: e.target.value })} />
              </div>
              <div>
                <label className="label" htmlFor="cd-body-fil">Artikulo (isang talata bawat linya)</label>
                <textarea id="cd-body-fil" className="field min-h-44 leading-relaxed" rows={8} value={draft.bodyFil.join("\n")} onChange={(e) => edit({ bodyFil: e.target.value.split("\n") })} />
              </div>
            </>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            <button type="button" className="btn btn-primary" disabled={busy !== null} onClick={() => void decide(false)}>
              <Icon name="check" size={17} /> {busy === "save" ? "Saving…" : "Save as draft post"}
            </button>
            <button type="button" className="btn btn-ghost" disabled={busy !== null} onClick={() => void decide(true)}>Dismiss</button>
          </div>
          <p className="text-xs text-muted">Saving does not publish. The post stays a draft until an editor publishes it from News.</p>
        </div>
      )}

      {error && <div className="mt-3"><ErrorNote message={error} /></div>}
    </section>
  );
}

function OperationsAgent({ onChange }: { onChange: () => Promise<void> }) {
  const [summary, setSummary] = useState<OpsSummary | null>(null);
  const [question, setQuestion] = useState("");
  const [answers, setAnswers] = useState<{ q: string; a: OpsAnswer }[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function loadSummary() {
    setBusy("summary");
    setError("");
    try {
      const result = await api<{ summary: OpsSummary }>("/api/admin/agents/ops");
      setSummary(result.summary);
      await onChange();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not get the summary.");
    } finally {
      setBusy(null);
    }
  }

  async function ask(q: string) {
    const text = q.trim();
    if (text.length < 3) return;
    setBusy("ask");
    setError("");
    try {
      const a = await api<OpsAnswer>("/api/admin/agents/ops", { method: "POST", body: { question: text } });
      setAnswers((list) => [{ q: text, a }, ...list].slice(0, 6));
      setQuestion("");
      await onChange();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not answer that.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="card p-5 md:p-6" aria-labelledby="ops-agent">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <h2 id="ops-agent" className="flex items-center gap-2 text-base font-bold text-ink"><Icon name="activity" size={18} className="text-[#7a4fd0]" /> Operations agent</h2>
        <button type="button" className="btn btn-ghost min-h-9! py-1.5! text-sm" disabled={busy !== null} onClick={() => void loadSummary()}>
          <Icon name="refresh" size={14} /> {busy === "summary" ? "Working…" : summary ? "Refresh summary" : "Get today's summary"}
        </button>
      </div>
      <p className="mb-4 text-sm text-muted">A plain-language read of the room board and the queues, plus quick answers.</p>

      {summary && (
        <div className="mb-4 rounded-2xl bg-ink p-4 text-white">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-white/60">Summary</p>
            <EngineTag engine={summary.engine} />
          </div>
          <p className="text-[0.95rem] font-semibold leading-snug">{summary.headline}</p>
          <ul className="mt-2 space-y-1 text-sm text-white/80">
            {summary.bullets.map((b) => <li key={b} className="flex gap-2"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-sky" />{b}</li>)}
          </ul>
          <div className="mt-3 space-y-1.5">
            {summary.flags.map((f) => (
              <p key={f.text} className={`flex items-start gap-2 rounded-xl px-3 py-2 text-sm ${f.level === "warn" ? "bg-gold/15 text-[#ffe98a]" : "bg-white/10 text-white/85"}`}>
                <Icon name={f.level === "warn" ? "alert" : "check"} size={15} className="mt-0.5 shrink-0" /> {f.text}
              </p>
            ))}
          </div>
        </div>
      )}

      <form onSubmit={(e) => { e.preventDefault(); void ask(question); }} className="flex gap-2">
        <label className="sr-only" htmlFor="ops-q">Ask the Operations agent</label>
        <input id="ops-q" className="field" placeholder="Ask about rooms, queues or today's clinics" value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={300} />
        <button type="submit" className="btn btn-primary shrink-0" disabled={busy !== null || question.trim().length < 3}>{busy === "ask" ? "…" : "Ask"}</button>
      </form>
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {ASK_IDEAS.map((q) => (
          <button key={q} type="button" disabled={busy !== null} onClick={() => void ask(q)} className="rounded-full border border-line bg-white px-3 py-1.5 text-xs font-medium text-navy transition hover:border-sky hover:bg-mist disabled:opacity-60">
            {q}
          </button>
        ))}
      </div>

      {error && <div className="mt-3"><ErrorNote message={error} /></div>}

      {answers.length > 0 && (
        <ul className="mt-4 space-y-2.5" aria-live="polite">
          {answers.map((x, i) => (
            <li key={`${x.q}-${i}`} className="rounded-2xl border border-line p-3.5">
              <p className="text-xs font-semibold text-muted">{x.q}</p>
              <p className="mt-1 text-sm leading-relaxed text-ink">{x.a.answer}</p>
              <div className="mt-2"><EngineTag engine={x.a.engine} /></div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
