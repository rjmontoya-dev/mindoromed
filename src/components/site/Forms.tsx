"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Icon } from "./Icon";
import type { Job } from "@/lib/types";

type Status = { state: "idle" | "sending" | "done" | "error"; message?: string };

function Honeypot() {
  return (
    <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
      <label>
        Website
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
    </div>
  );
}

function Done({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid place-items-center gap-4 rounded-[2rem] border border-ok/25 bg-white p-10 text-center shadow-soft" style={{ animation: "rise 0.5s var(--ease-out-soft) both" }}>
      <span className="grid h-16 w-16 place-items-center rounded-full bg-[#e3f6ef] text-ok"><Icon name="check" size={32} /></span>
      <h2 className="text-2xl font-extrabold">{title}</h2>
      <div className="max-w-md text-muted">{children}</div>
    </div>
  );
}

async function postJson(url: string, data: unknown): Promise<Status> {
  try {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    return res.ok ? { state: "done" } : { state: "error", message: body.error };
  } catch {
    return { state: "error" };
  }
}

/* ---------------- Appointment ---------------- */

export function AppointmentForm({
  departments,
  doctors,
  initialDoctor,
  fil,
}: {
  departments: { id: string; name: string }[];
  doctors: { id: string; name: string; specialty: string; departmentId: string }[];
  initialDoctor?: string;
  fil: boolean;
}) {
  const pre = doctors.find((d) => d.id === initialDoctor);
  const [dep, setDep] = useState(pre?.departmentId ?? "");
  const [status, setStatus] = useState<Status>({ state: "idle" });
  const [minDate] = useState(() => new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Manila" })).toLocaleDateString("en-CA"));

  if (status.state === "done") {
    return (
      <Done title={fil ? "Natanggap ang inyong request" : "Request received"}>
        <p>{fil ? "Tatawagan kayo ng aming staff para kumpirmahin ang araw at oras. Hindi pa ito kumpirmadong appointment." : "Our staff will call you to confirm the day and time. This is not yet a confirmed appointment."}</p>
        <Link href="/" className="btn btn-primary mt-6">{fil ? "Bumalik sa Home" : "Back to home"}</Link>
      </Done>
    );
  }

  return (
    <form
      className="relative grid gap-5 rounded-[2rem] border border-line bg-white p-6 shadow-soft md:p-10"
      onSubmit={async (e) => {
        e.preventDefault();
        setStatus({ state: "sending" });
        setStatus(await postJson("/api/public/appointment", Object.fromEntries(new FormData(e.currentTarget))));
      }}
    >
      <Honeypot />
      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <label className="label" htmlFor="ap-name">{fil ? "Pangalan ng pasyente" : "Patient's name"}</label>
          <input id="ap-name" name="name" required minLength={2} maxLength={80} autoComplete="name" className="field" />
        </div>
        <div>
          <label className="label" htmlFor="ap-phone">{fil ? "Mobile number" : "Mobile number"}</label>
          <input id="ap-phone" name="phone" required inputMode="tel" autoComplete="tel" placeholder="09XX XXX XXXX" className="field" />
        </div>
        <div>
          <label className="label" htmlFor="ap-dep">{fil ? "Departamento" : "Department"}</label>
          <select id="ap-dep" name="departmentId" required className="field" value={dep} onChange={(e) => setDep(e.target.value)}>
            <option value="" disabled>{fil ? "Pumili" : "Choose one"}</option>
            {departments.filter((d) => d.id !== "dep-er").map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="ap-doc">{fil ? "Doktor (opsyonal)" : "Doctor (optional)"}</label>
          <select id="ap-doc" name="doctorId" className="field" defaultValue={pre?.id ?? ""} key={dep}>
            <option value="">{fil ? "Walang partikular" : "No preference"}</option>
            {doctors.filter((d) => !dep || d.departmentId === dep).map((d) => <option key={d.id} value={d.id}>{d.name} · {d.specialty}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="ap-date">{fil ? "Gustong petsa" : "Preferred date"}</label>
          <input id="ap-date" name="preferredDate" type="date" required min={minDate} className="field" />
        </div>
        <fieldset>
          <legend className="label">{fil ? "Gustong oras" : "Preferred time"}</legend>
          <div className="grid grid-cols-2 gap-2">
            {[["Morning", fil ? "Umaga" : "Morning"], ["Afternoon", fil ? "Hapon" : "Afternoon"]].map(([v, l], i) => (
              <label key={v} className="flex min-h-[2.875rem] cursor-pointer items-center justify-center gap-2 rounded-xl border border-line text-sm font-semibold has-[:checked]:border-navy has-[:checked]:bg-navy has-[:checked]:text-white">
                <input type="radio" name="preferredTime" value={v} defaultChecked={i === 0} className="sr-only" /> {l}
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      <div>
        <label className="label" htmlFor="ap-reason">{fil ? "Dahilan ng pagbisita" : "Reason for the visit"}</label>
        <textarea id="ap-reason" name="reason" rows={3} maxLength={400} className="field" placeholder={fil ? "Hal. follow-up check-up, bakuna, unang prenatal" : "e.g. follow-up check-up, vaccination, first prenatal visit"} />
      </div>
      <p className="flex gap-2 rounded-2xl bg-er-soft p-4 text-[14px] text-ink">
        <Icon name="alert" size={18} className="mt-0.5 shrink-0 text-er" />
        {fil ? "Kung emergency ito, huwag gamitin ang form. Tumawag o pumunta agad sa ER." : "If this is an emergency, don't use this form. Call or come straight to the ER."}
      </p>
      {status.state === "error" ? <p className="text-sm font-semibold text-er">{status.message ?? (fil ? "Hindi naipadala. Pakisubukang muli." : "Could not send. Please try again.")}</p> : null}
      <button disabled={status.state === "sending"} className="btn btn-primary justify-self-start !px-8">
        {status.state === "sending" ? (fil ? "Ipinapadala…" : "Sending…") : fil ? "Ipadala ang request" : "Send request"}
      </button>
    </form>
  );
}

/* ---------------- Feedback ---------------- */

export function FeedbackForm({ departments, fil }: { departments: string[]; fil: boolean }) {
  const [status, setStatus] = useState<Status>({ state: "idle" });
  const [rating, setRating] = useState(0);
  const types = [
    ["Compliment", fil ? "Papuri" : "Compliment", "heart"],
    ["Concern", fil ? "Reklamo" : "Concern", "alert"],
    ["Suggestion", fil ? "Mungkahi" : "Suggestion", "sparkle"],
    ["Question", fil ? "Tanong" : "Question", "info"],
  ];

  if (status.state === "done") {
    return (
      <Done title={fil ? "Salamat sa inyong mensahe" : "Thank you for telling us"}>
        <p>{fil ? "Binabasa ng aming Patient Relations ang bawat mensahe. Kung nag-iwan kayo ng contact, babalikan namin kayo." : "Our Patient Relations team reads every message. If you left your contact details, we will get back to you."}</p>
      </Done>
    );
  }

  return (
    <form
      className="relative grid gap-6 rounded-[2rem] border border-line bg-white p-6 shadow-soft md:p-10"
      onSubmit={async (e) => {
        e.preventDefault();
        setStatus({ state: "sending" });
        const data = Object.fromEntries(new FormData(e.currentTarget));
        setStatus(await postJson("/api/public/feedback", { ...data, rating }));
      }}
    >
      <Honeypot />
      <fieldset>
        <legend className="label">{fil ? "Uri ng mensahe" : "What kind of message?"}</legend>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          {types.map(([v, l, icon], i) => (
            <label key={v} className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border border-line p-4 text-sm font-semibold transition has-[:checked]:border-navy has-[:checked]:bg-mist has-[:checked]:text-navy">
              <input type="radio" name="type" value={v} defaultChecked={i === 0} className="sr-only" />
              <Icon name={icon} size={22} /> {l}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <p className="label">{fil ? "Gaano kayo nasiyahan?" : "How was your experience?"}</p>
        <div className="flex gap-1" role="radiogroup" aria-label="Rating">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} of 5`} onClick={() => setRating(n)} className={`grid h-11 w-11 place-items-center rounded-xl transition ${n <= rating ? "text-gold" : "text-line hover:text-gold/60"}`}>
              <Icon name="star" size={28} className="fill-current" />
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-5 md:grid-cols-3">
        <div>
          <label className="label" htmlFor="fb-dep">{fil ? "Departamento" : "Department"}</label>
          <select id="fb-dep" name="department" className="field" defaultValue="General">
            <option value="General">{fil ? "Pangkalahatan" : "General"}</option>
            {departments.map((d) => <option key={d}>{d}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="fb-name">{fil ? "Pangalan (opsyonal)" : "Name (optional)"}</label>
          <input id="fb-name" name="name" maxLength={80} autoComplete="name" className="field" />
        </div>
        <div>
          <label className="label" htmlFor="fb-contact">{fil ? "Mobile o email (opsyonal)" : "Mobile or email (optional)"}</label>
          <input id="fb-contact" name="contact" maxLength={120} className="field" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="fb-msg">{fil ? "Ang inyong mensahe" : "Your message"}</label>
        <textarea id="fb-msg" name="message" required minLength={5} maxLength={2000} rows={5} className="field" />
        <p className="mt-2 text-xs text-muted">{fil ? "Huwag isama ang medical record o diagnosis. Para sa medikal na tanong, kausapin ang inyong doktor." : "Please don't include medical records or diagnoses. For medical questions, speak with your doctor."}</p>
      </div>
      {status.state === "error" ? <p className="text-sm font-semibold text-er">{status.message ?? (fil ? "Hindi naipadala." : "Could not send. Please try again.")}</p> : null}
      <button disabled={status.state === "sending"} className="btn btn-primary justify-self-start !px-8">
        {status.state === "sending" ? (fil ? "Ipinapadala…" : "Sending…") : fil ? "Ipadala" : "Send feedback"}
      </button>
    </form>
  );
}

/* ---------------- Careers ---------------- */

export function JobList({ jobs, fil }: { jobs: Job[]; fil: boolean }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [applyId, setApplyId] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>({ state: "idle" });
  const job = jobs.find((j) => j.id === applyId);

  return (
    <div className="grid gap-4">
      {jobs.map((j) => {
        const open = openId === j.id;
        return (
          <article key={j.id} className={`overflow-hidden rounded-3xl border bg-white transition ${open ? "border-sky shadow-lift" : "border-line shadow-soft"}`}>
            <button type="button" onClick={() => setOpenId(open ? null : j.id)} aria-expanded={open} className="flex w-full flex-wrap items-center gap-4 p-6 text-left">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-mist text-blue"><Icon name="briefcase" size={22} /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-bold">{j.title}</span>
                <span className="text-[13px] text-muted">{j.department} · {j.type}</span>
              </span>
              {j.sample ? <span className="sample-tag">Sample</span> : null}
              <Icon name="down" size={20} className={`text-muted transition-transform ${open ? "rotate-180" : ""}`} />
            </button>
            {open ? (
              <div className="grid gap-5 border-t border-line p-6" style={{ animation: "fade 0.3s both" }}>
                <p className="text-[15px] leading-relaxed text-muted">{j.summary}</p>
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue">{fil ? "Kwalipikasyon" : "Requirements"}</p>
                  <ul className="mt-3 grid gap-2">
                    {j.requirements.map((r) => <li key={r} className="flex gap-2 text-[15px]"><Icon name="check" size={18} className="mt-0.5 shrink-0 text-ok" />{r}</li>)}
                  </ul>
                </div>
                <button type="button" onClick={() => { setApplyId(j.id); setStatus({ state: "idle" }); }} className="btn btn-primary justify-self-start">{fil ? "Mag-apply" : "Apply now"} <Icon name="arrow" size={16} /></button>
              </div>
            ) : null}
          </article>
        );
      })}

      {job ? (
        <div className="fixed inset-0 z-[80] flex items-end justify-center md:items-center" role="dialog" aria-modal="true" aria-label={`Apply for ${job.title}`}>
          <div className="absolute inset-0 bg-ink/50 backdrop-blur-sm" onClick={() => setApplyId(null)} />
          <div className="relative max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-[2rem] bg-white p-7 shadow-lift md:rounded-[2rem]" style={{ animation: "rise 0.4s var(--ease-out-soft) both" }}>
            <button type="button" onClick={() => setApplyId(null)} className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full hover:bg-mist" aria-label="Close"><Icon name="x" size={18} /></button>
            {status.state === "done" ? (
              <div className="grid place-items-center gap-3 py-8 text-center">
                <span className="grid h-16 w-16 place-items-center rounded-full bg-[#e3f6ef] text-ok"><Icon name="check" size={32} /></span>
                <h2 className="text-2xl font-extrabold">{fil ? "Natanggap ang aplikasyon" : "Application received"}</h2>
                <p className="text-muted">{fil ? "Makikipag-ugnayan ang HR kung kayo ay napili para sa interview." : "HR will contact you if you are shortlisted for an interview."}</p>
              </div>
            ) : (
              <form
                className="relative grid gap-4"
                onSubmit={async (e) => {
                  e.preventDefault();
                  setStatus({ state: "sending" });
                  try {
                    const res = await fetch("/api/public/apply", { method: "POST", body: new FormData(e.currentTarget) });
                    const body = (await res.json().catch(() => ({}))) as { error?: string };
                    setStatus(res.ok ? { state: "done" } : { state: "error", message: body.error });
                  } catch {
                    setStatus({ state: "error" });
                  }
                }}
              >
                <Honeypot />
                <input type="hidden" name="jobId" value={job.id} />
                <p className="eyebrow">{fil ? "Mag-apply" : "Apply"}</p>
                <h2 className="-mt-2 text-2xl font-extrabold">{job.title}</h2>
                <div>
                  <label className="label" htmlFor="ja-name">{fil ? "Buong pangalan" : "Full name"}</label>
                  <input id="ja-name" name="name" required autoComplete="name" className="field" />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="ja-email">Email</label>
                    <input id="ja-email" name="email" type="email" required autoComplete="email" className="field" />
                  </div>
                  <div>
                    <label className="label" htmlFor="ja-phone">{fil ? "Mobile" : "Mobile"}</label>
                    <input id="ja-phone" name="phone" inputMode="tel" autoComplete="tel" className="field" />
                  </div>
                </div>
                <div>
                  <label className="label" htmlFor="ja-msg">{fil ? "Maikling pakilala" : "A short note about you"}</label>
                  <textarea id="ja-msg" name="message" rows={3} maxLength={1500} className="field" />
                </div>
                <div>
                  <label className="label" htmlFor="ja-cv">CV (PDF or Word, up to 5 MB)</label>
                  <input id="ja-cv" name="cv" type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" className="field file:mr-3 file:rounded-full file:border-0 file:bg-mist file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-navy" />
                </div>
                {status.state === "error" ? <p className="text-sm font-semibold text-er">{status.message ?? "Could not send. Please try again."}</p> : null}
                <button disabled={status.state === "sending"} className="btn btn-primary">{status.state === "sending" ? (fil ? "Ipinapadala…" : "Sending…") : fil ? "Ipadala ang aplikasyon" : "Send application"}</button>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
