"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FocusEvent, type ReactNode, type Ref } from "react";
import { Icon } from "./Icon";
import type { Job } from "@/lib/types";

type Status = { state: "idle" | "sending" | "done" | "error"; message?: string };
type Errors = Partial<Record<string, string>>;

/* ---------------- Shared form pieces ---------------- */

/** Spam trap: off-screen, out of the tab order and hidden from assistive tech. */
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

type A11yProps = { id: string; "aria-invalid"?: true; "aria-describedby"?: string };

/**
 * A labelled form field: visible label with "required" or "optional" in words,
 * an optional hint, and a specific inline error linked with aria-describedby.
 */
function Field({
  id,
  label,
  need,
  hint,
  error,
  fil,
  children,
}: {
  id: string;
  label: ReactNode;
  need: "required" | "optional";
  hint?: ReactNode;
  error?: string;
  fil: boolean;
  children: (a11y: A11yProps) => ReactNode;
}) {
  const describedBy = [hint ? `${id}-hint` : "", error ? `${id}-error` : ""].filter(Boolean).join(" ");
  return (
    <div>
      <label className="label" htmlFor={id}>
        {label} <NeedTag need={need} fil={fil} />
      </label>
      {hint ? <p id={`${id}-hint`} className="-mt-0.5 mb-2 text-base leading-relaxed text-subtle">{hint}</p> : null}
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy || undefined })}
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}

function NeedTag({ need, fil }: { need: "required" | "optional"; fil: boolean }) {
  const text = need === "required" ? (fil ? "kailangan" : "required") : fil ? "opsyonal" : "optional";
  return <span className="text-sm font-medium text-subtle">({text})</span>;
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="field-error">
      <Icon name="alert" size={18} className="mt-0.5 shrink-0" />
      <span>{message}</span>
    </p>
  );
}

/** Shown at the top of a form when sending fails (role=alert so screen readers hear it). */
function ErrorSummary({
  items,
  server,
  fil,
  innerRef,
}: {
  items: { id: string; message: string }[];
  server?: string;
  fil: boolean;
  innerRef?: Ref<HTMLDivElement>;
}) {
  const n = items.length;
  const title = n
    ? fil
      ? `May ${n} na kailangang ayusin bago ipadala`
      : `Please fix ${n === 1 ? "1 thing" : `${n} things`} before sending`
    : fil
      ? "Hindi naipadala"
      : "Not sent yet";
  return (
    <div ref={innerRef} tabIndex={-1} role="alert" className="rounded-2xl border-2 border-er-text bg-er-soft p-4 text-ink md:p-5">
      <p className="flex items-center gap-2 font-bold text-er-text">
        <Icon name="alert" size={20} className="shrink-0" /> {title}
      </p>
      {n ? (
        <ul className="mt-1 grid pl-7">
          {items.map((it) => (
            <li key={it.id}>
              <a
                href={`#${it.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  const el = document.getElementById(it.id);
                  el?.scrollIntoView({ block: "center", behavior: "smooth" });
                  el?.focus({ preventScroll: true });
                }}
                className="inline-flex min-h-11 items-center font-semibold text-ink underline underline-offset-4"
              >
                {it.message}
              </a>
            </li>
          ))}
        </ul>
      ) : null}
      {server ? <p className="mt-2 pl-7">{server}</p> : null}
    </div>
  );
}

/**
 * Client-side checks that mirror the API rules. Validates on submit, then on
 * every blur once the visitor has tried to send, and moves focus to the first
 * invalid field.
 */
function useFormCheck(fields: [name: string, id: string][], validate: (fd: FormData) => Errors) {
  const [errors, setErrors] = useState<Errors>({});
  const [tried, setTried] = useState(false);

  const run = (form: HTMLFormElement) => {
    const next = validate(new FormData(form));
    setErrors(next);
    return next;
  };

  return {
    errors,
    tried,
    /** Returns true when the form is valid. */
    submitCheck(form: HTMLFormElement) {
      setTried(true);
      const next = run(form);
      const first = fields.find(([name]) => next[name]);
      if (first) {
        // Centre the field so the sticky header, phone bar and floating buttons never cover it.
        const el = document.getElementById(first[1]);
        el?.scrollIntoView({ block: "center", behavior: "smooth" });
        el?.focus({ preventScroll: true });
      }
      return !first;
    },
    onBlur(e: FocusEvent<HTMLFormElement>) {
      if (tried) run(e.currentTarget);
    },
    summary: fields.filter(([name]) => errors[name]).map(([name, id]) => ({ id, message: errors[name] as string })),
  };
}

/** Focuses the given element whenever `when` becomes true. */
function useFocusWhen<T extends HTMLElement>(when: boolean) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (when) ref.current?.focus();
  }, [when]);
  return ref;
}

/** Success panel: announced politely, with focus moved to its heading. */
function Done({ title, next, children, fil }: { title: string; next: ReactNode; children?: ReactNode; fil: boolean }) {
  const heading = useFocusWhen<HTMLHeadingElement>(true);
  return (
    <div role="status" className="card grid justify-items-center gap-4 border-ok/40 p-8 text-center md:p-12" style={{ animation: "rise 0.5s var(--ease-out-soft) both" }}>
      <span className="grid h-16 w-16 place-items-center rounded-full bg-mint-soft text-ok"><Icon name="check" size={32} /></span>
      <h2 ref={heading} tabIndex={-1} className="text-2xl font-extrabold md:text-3xl">{title}</h2>
      <div className="grid max-w-[52ch] gap-2 text-left">
        <h3 className="text-center text-sm font-bold uppercase tracking-[0.12em] text-blue">{fil ? "Ano ang susunod" : "What happens next"}</h3>
        <div className="text-[17px] text-muted">{next}</div>
      </div>
      {children}
    </div>
  );
}

function errorText(status: Status, fil: boolean) {
  if (status.state !== "error") return undefined;
  return status.message ?? (fil ? "Hindi naipadala. Suriin ang internet at subukang muli, o tawagan kami." : "We could not send this. Check your connection and try again, or call us.");
}

/** Form title row: a tinted icon tile beside the heading and its instruction line. */
function FormHeader({ icon, children }: { icon: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-4 border-b border-line pb-6">
      <span aria-hidden="true" className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-mist text-blue ring-1 ring-line">
        <Icon name={icon} size={24} />
      </span>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/** One option in a radio group, styled as a tappable tile. State shows as fill and a check icon. */
const optionTile =
  "group flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border-[1.5px] border-field bg-surface px-3 font-semibold text-ink transition hover:border-blue has-[:checked]:border-action has-[:checked]:bg-action has-[:checked]:text-white has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring has-[:focus-visible]:outline-solid";

async function postJson(url: string, data: unknown): Promise<Status> {
  try {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    return res.ok ? { state: "done" } : { state: "error", message: body.error };
  } catch {
    return { state: "error" };
  }
}

const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();
const PHONE = /^[+\d][\d\s()-]{6,}$/;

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
  const summaryRef = useFocusWhen<HTMLDivElement>(status.state === "error");

  const form = useFormCheck(
    [["name", "ap-name"], ["phone", "ap-phone"], ["departmentId", "ap-dep"], ["preferredDate", "ap-date"]],
    (fd) => {
      const e: Errors = {};
      const name = str(fd, "name");
      const phone = str(fd, "phone");
      const date = str(fd, "preferredDate");
      if (name.length < 2) e.name = name ? (fil ? "Ilagay ang buong pangalan ng pasyente (2 letra o higit pa)." : "Enter the patient's full name (2 letters or more).") : fil ? "Ilagay ang pangalan ng pasyente." : "Enter the patient's name.";
      if (!phone) e.phone = fil ? "Ilagay ang mobile number na matatawagan namin." : "Enter a mobile number we can call.";
      else if (!PHONE.test(phone)) e.phone = fil ? "Numero lang ang gamitin, hindi bababa sa 7 digit, gaya ng 09XX XXX XXXX." : "Use numbers only, at least 7 digits, like 09XX XXX XXXX.";
      if (!str(fd, "departmentId")) e.departmentId = fil ? "Pumili ng departamento." : "Choose a department.";
      if (!date) e.preferredDate = fil ? "Pumili ng gustong petsa." : "Choose a preferred date.";
      else if (date < minDate) e.preferredDate = fil ? "Pumili ng petsa ngayong araw o sa susunod." : "Choose today or a later date.";
      return e;
    },
  );

  if (status.state === "done") {
    return (
      <Done
        fil={fil}
        title={fil ? "Natanggap ang inyong request" : "Request received"}
        next={
          <ol className="grid list-decimal gap-1 pl-6">
            <li>{fil ? "Tatawagan kayo ng aming staff para kumpirmahin ang araw at oras." : "Our staff will call you to confirm the day and time."}</li>
            <li>{fil ? "Dumating 15 minuto bago ang oras, dala ang ID at HMO card." : "Arrive 15 minutes early with your ID and HMO card."}</li>
            <li className="font-semibold text-ink">{fil ? "Hindi pa ito kumpirmadong appointment hangga't hindi kayo natatawagan." : "This is not yet a confirmed appointment until we call you."}</li>
          </ol>
        }
      >
        <Link href="/" className="btn btn-primary mt-2">{fil ? "Bumalik sa Home" : "Back to home"}</Link>
      </Done>
    );
  }

  const sending = status.state === "sending";
  const serverError = errorText(status, fil);

  return (
    <form
      noValidate
      aria-labelledby="ap-title"
      className="card relative grid gap-6 p-6 md:p-10"
      onBlur={form.onBlur}
      onSubmit={async (e) => {
        e.preventDefault();
        if (sending) return;
        const el = e.currentTarget;
        if (!form.submitCheck(el)) {
          setStatus({ state: "idle" });
          return;
        }
        setStatus({ state: "sending" });
        setStatus(await postJson("/api/public/appointment", Object.fromEntries(new FormData(el))));
      }}
    >
      <Honeypot />
      <FormHeader icon="calendar">
        <h2 id="ap-title" className="text-2xl font-extrabold">{fil ? "Ang inyong request" : "Your request"}</h2>
        <p className="mt-1 text-[17px] text-muted">{fil ? "Lahat ng field ay kailangan maliban kung may nakasulat na opsyonal." : "All fields are required unless marked optional."}</p>
      </FormHeader>

      {(form.tried && form.summary.length) || serverError ? (
        <ErrorSummary items={form.summary} server={form.summary.length ? undefined : serverError} fil={fil} innerRef={summaryRef} />
      ) : null}

      <div className="grid gap-5 md:grid-cols-2">
        <Field id="ap-name" need="required" fil={fil} label={fil ? "Pangalan ng pasyente" : "Patient's name"} error={form.errors.name}>
          {(a) => <input {...a} name="name" required minLength={2} maxLength={80} autoComplete="name" className="field" />}
        </Field>
        <Field id="ap-phone" need="required" fil={fil} label="Mobile number" hint={fil ? "Halimbawa: 09XX XXX XXXX" : "For example 09XX XXX XXXX"} error={form.errors.phone}>
          {(a) => <input {...a} name="phone" type="tel" required maxLength={30} inputMode="tel" autoComplete="tel" className="field" />}
        </Field>
        <Field id="ap-dep" need="required" fil={fil} label={fil ? "Departamento" : "Department"} error={form.errors.departmentId}>
          {(a) => (
            <select {...a} name="departmentId" required className="field" value={dep} onChange={(e) => setDep(e.target.value)}>
              <option value="" disabled>{fil ? "Pumili ng isa" : "Choose one"}</option>
              {departments.filter((d) => d.id !== "dep-er").map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          )}
        </Field>
        <Field id="ap-doc" need="optional" fil={fil} label={fil ? "Doktor" : "Doctor"}>
          {(a) => (
            <select key={dep} {...a} name="doctorId" className="field" defaultValue={pre?.id ?? ""}>
              <option value="">{fil ? "Walang partikular" : "No preference"}</option>
              {doctors.filter((d) => !dep || d.departmentId === dep).map((d) => <option key={d.id} value={d.id}>{d.name} · {d.specialty}</option>)}
            </select>
          )}
        </Field>
        <Field id="ap-date" need="required" fil={fil} label={fil ? "Gustong petsa" : "Preferred date"} error={form.errors.preferredDate}>
          {(a) => <input {...a} name="preferredDate" type="date" required min={minDate} className="field" />}
        </Field>
        <fieldset>
          <legend className="label">
            {fil ? "Gustong oras" : "Preferred time"} <NeedTag need="required" fil={fil} />
          </legend>
          <div className="grid grid-cols-2 gap-3">
            {[["Morning", fil ? "Umaga" : "Morning"], ["Afternoon", fil ? "Hapon" : "Afternoon"]].map(([v, l], i) => (
              <label key={v} className={optionTile}>
                <input type="radio" name="preferredTime" value={v} defaultChecked={i === 0} className="sr-only" />
                <Icon name="check" size={18} className="hidden shrink-0 group-has-[:checked]:block" />
                {l}
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      <Field
        id="ap-reason"
        need="optional"
        fil={fil}
        label={fil ? "Dahilan ng pagbisita" : "Reason for the visit"}
        hint={fil ? "Hal. follow-up check-up, bakuna, unang prenatal" : "For example a follow-up check-up, vaccination or first prenatal visit"}
      >
        {(a) => <textarea {...a} name="reason" rows={3} maxLength={400} className="field" />}
      </Field>
      <p className="flex gap-3 rounded-2xl border border-er-text/40 bg-er-soft p-4 text-[16px] text-ink">
        <Icon name="alert" size={20} className="mt-0.5 shrink-0 text-er-text" />
        <span>
          <strong className="font-bold text-er-text">Emergency? </strong>
          {fil ? "Huwag gamitin ang form. Tumawag o pumunta agad sa ER." : "Don't use this form. Call or come straight to the ER."}
        </span>
      </p>
      <button type="submit" aria-disabled={sending || undefined} className="btn btn-primary w-full !px-8 sm:w-auto sm:justify-self-start">
        {sending ? (fil ? "Ipinapadala…" : "Sending…") : fil ? "Ipadala ang request" : "Send request"}
      </button>
    </form>
  );
}

/* ---------------- Feedback ---------------- */

export function FeedbackForm({ departments, fil }: { departments: string[]; fil: boolean }) {
  const [status, setStatus] = useState<Status>({ state: "idle" });
  const [rating, setRating] = useState(0);
  const summaryRef = useFocusWhen<HTMLDivElement>(status.state === "error");
  const types = [
    ["Compliment", fil ? "Papuri" : "Compliment", "heart"],
    ["Concern", fil ? "Reklamo" : "Concern", "alert"],
    ["Suggestion", fil ? "Mungkahi" : "Suggestion", "sparkle"],
    ["Question", fil ? "Tanong" : "Question", "info"],
  ];

  const form = useFormCheck([["message", "fb-msg"]], (fd) => {
    const msg = str(fd, "message");
    if (!msg) return { message: fil ? "Isulat ang inyong mensahe." : "Write your message." };
    if (msg.length < 5) return { message: fil ? "Medyo maikli. Sumulat ng hindi bababa sa 5 letra." : "That is a little short. Write at least 5 characters." };
    return {};
  });

  if (status.state === "done") {
    return (
      <Done
        fil={fil}
        title={fil ? "Salamat sa inyong mensahe" : "Thank you for telling us"}
        next={<p>{fil ? "Binabasa ng aming Patient Relations ang bawat mensahe. Kung nag-iwan kayo ng contact, babalikan namin kayo." : "Our Patient Relations team reads every message. If you left your contact details, we will get back to you."}</p>}
      >
        <Link href="/" className="btn btn-primary mt-2">{fil ? "Bumalik sa Home" : "Back to home"}</Link>
      </Done>
    );
  }

  const sending = status.state === "sending";
  const serverError = errorText(status, fil);

  return (
    <form
      noValidate
      aria-labelledby="fb-title"
      className="card relative grid gap-7 p-6 md:p-10"
      onBlur={form.onBlur}
      onSubmit={async (e) => {
        e.preventDefault();
        if (sending) return;
        const el = e.currentTarget;
        if (!form.submitCheck(el)) {
          setStatus({ state: "idle" });
          return;
        }
        setStatus({ state: "sending" });
        const data = Object.fromEntries(new FormData(el));
        setStatus(await postJson("/api/public/feedback", { ...data, rating }));
      }}
    >
      <Honeypot />
      <FormHeader icon="chat">
        <h2 id="fb-title" className="text-2xl font-extrabold">{fil ? "Ang inyong mensahe" : "Your message"}</h2>
        <p className="mt-1 text-[17px] text-muted">{fil ? "Ang mensahe lang ang kailangan. Opsyonal ang iba." : "Only the message is required. Everything else is optional."}</p>
      </FormHeader>

      {(form.tried && form.summary.length) || serverError ? (
        <ErrorSummary items={form.summary} server={form.summary.length ? undefined : serverError} fil={fil} innerRef={summaryRef} />
      ) : null}

      <fieldset>
        <legend className="label">{fil ? "Uri ng mensahe" : "What kind of message?"}</legend>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
          {types.map(([v, l, icon], i) => (
            <label key={v} className={`${optionTile} flex-col !gap-1.5 rounded-2xl p-4`}>
              <input type="radio" name="type" value={v} defaultChecked={i === 0} className="sr-only" />
              <Icon name={icon} size={22} className="group-has-[:checked]:hidden" />
              <Icon name="check" size={22} className="hidden group-has-[:checked]:block" />
              {l}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="label">
          {fil ? "Gaano kayo nasiyahan?" : "How was your experience?"} <NeedTag need="optional" fil={fil} />
        </legend>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <label
                key={n}
                className="grid h-12 w-12 cursor-pointer place-items-center rounded-xl transition hover:bg-mist has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring has-[:focus-visible]:outline-solid"
              >
                <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} className="sr-only" />
                <span className="sr-only">{fil ? `${n} sa 5` : `${n} of 5`}</span>
                <Icon name="star" size={30} strokeWidth={1.6} className={n <= rating ? "fill-gold text-gold-deep" : "text-field"} />
              </label>
            ))}
          </div>
          <p className="text-[16px] font-semibold text-ink">
            {rating ? (fil ? `Napili: ${rating} sa 5` : `Selected: ${rating} of 5`) : fil ? "Wala pang napili" : "No rating chosen"}
          </p>
          {rating ? (
            <button type="button" onClick={() => setRating(0)} className="inline-flex min-h-11 items-center rounded-lg px-2 text-[16px] font-semibold text-blue underline underline-offset-4">
              {fil ? "Alisin ang rating" : "Clear rating"}
            </button>
          ) : null}
        </div>
      </fieldset>

      <div className="grid gap-5 md:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
        <Field id="fb-dep" need="optional" fil={fil} label={fil ? "Departamento" : "Department"}>
          {(a) => (
            <select {...a} name="department" className="field" defaultValue="General">
              <option value="General">{fil ? "Pangkalahatan" : "General"}</option>
              {departments.map((d) => <option key={d}>{d}</option>)}
            </select>
          )}
        </Field>
        <Field id="fb-name" need="optional" fil={fil} label={fil ? "Pangalan" : "Name"}>
          {(a) => <input {...a} name="name" maxLength={80} autoComplete="name" className="field" />}
        </Field>
        <Field id="fb-contact" need="optional" fil={fil} label={fil ? "Mobile o email" : "Mobile or email"}>
          {(a) => <input {...a} name="contact" maxLength={120} className="field" />}
        </Field>
      </div>
      <Field
        id="fb-msg"
        need="required"
        fil={fil}
        label={fil ? "Ang inyong mensahe" : "Your message"}
        hint={fil ? "Huwag isama ang medical record o diagnosis. Para sa medikal na tanong, kausapin ang inyong doktor." : "Please don't include medical records or diagnoses. For medical questions, speak with your doctor."}
        error={form.errors.message}
      >
        {(a) => <textarea {...a} name="message" required minLength={5} maxLength={2000} rows={5} className="field" />}
      </Field>
      <button type="submit" aria-disabled={sending || undefined} className="btn btn-primary w-full !px-8 sm:w-auto sm:justify-self-start">
        {sending ? (fil ? "Ipinapadala…" : "Sending…") : fil ? "Ipadala" : "Send feedback"}
      </button>
    </form>
  );
}

/* ---------------- Careers ---------------- */

const CV_TYPES = ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
const CV_MAX = 5 * 1024 * 1024;

export function JobList({ jobs, fil }: { jobs: Job[]; fil: boolean }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [applyId, setApplyId] = useState<string | null>(null);
  const job = jobs.find((j) => j.id === applyId);

  return (
    <div className="grid gap-4">
      {jobs.map((j) => {
        const open = openId === j.id;
        return (
          <article key={j.id} className={`card overflow-hidden transition ${open ? "!border-field shadow-lift" : ""}`}>
            <h3>
              <button
                type="button"
                onClick={() => setOpenId(open ? null : j.id)}
                aria-expanded={open}
                aria-controls={`job-${j.id}`}
                className="flex w-full flex-wrap items-center gap-4 p-5 text-left md:p-6"
              >
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-mist text-blue"><Icon name="briefcase" size={22} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-bold leading-snug text-ink">{j.title}</span>
                  <span className="mt-0.5 block text-sm font-normal text-subtle">{j.department} · {j.type}</span>
                </span>
                {j.sample ? <span className="sample-tag">Sample</span> : null}
                <span className="inline-flex items-center gap-1 text-sm font-semibold text-blue">
                  {open ? (fil ? "Isara" : "Hide details") : fil ? "Tingnan" : "View details"}
                  <Icon name="down" size={20} className={`transition-transform ${open ? "rotate-180" : ""}`} />
                </span>
              </button>
            </h3>
            {open ? (
              <div id={`job-${j.id}`} className="grid gap-6 border-t border-line p-5 md:p-6" style={{ animation: "fade 0.3s both" }}>
                <p className="prose-width text-[17px] text-muted">{j.summary}</p>
                <div>
                  <h4 className="eyebrow">{fil ? "Kwalipikasyon" : "Requirements"}</h4>
                  <ul className="mt-3 grid gap-2">
                    {j.requirements.map((r) => (
                      <li key={r} className="flex gap-2 text-[17px] text-ink">
                        <Icon name="check" size={20} className="mt-1 shrink-0 text-ok" />
                        {r}
                      </li>
                    ))}
                  </ul>
                </div>
                <button type="button" onClick={() => setApplyId(j.id)} className="btn btn-primary w-full sm:w-auto sm:justify-self-start">
                  {fil ? "Mag-apply" : "Apply now"} <Icon name="arrow" size={18} />
                </button>
              </div>
            ) : null}
          </article>
        );
      })}

      {job ? <ApplyDialog key={job.id} job={job} fil={fil} onClose={() => setApplyId(null)} /> : null}
    </div>
  );
}

function ApplyDialog({ job, fil, onClose }: { job: Job; fil: boolean; onClose: () => void }) {
  const [status, setStatus] = useState<Status>({ state: "idle" });
  const panelRef = useRef<HTMLDivElement>(null);
  const summaryRef = useFocusWhen<HTMLDivElement>(status.state === "error");
  const doneRef = useFocusWhen<HTMLHeadingElement>(status.state === "done");
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  // Modal behaviour: focus the first field, keep Tab inside, Escape closes,
  // lock page scroll, and return focus to the button that opened it.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    panel?.querySelector<HTMLElement>("#ja-name")?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeRef.current();
        return;
      }
      if (e.key !== "Tab" || !panel) return;
      const items = [...panel.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input:not([type=hidden]):not([tabindex='-1']), select, textarea, [tabindex='0']")];
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || !panel.contains(document.activeElement))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      opener?.focus();
    };
  }, []);

  const form = useFormCheck(
    [["name", "ja-name"], ["email", "ja-email"], ["cv", "ja-cv"]],
    (fd) => {
      const e: Errors = {};
      const name = str(fd, "name");
      const email = str(fd, "email");
      if (name.length < 2) e.name = name ? (fil ? "Ilagay ang buong pangalan (2 letra o higit pa)." : "Enter your full name (2 letters or more).") : fil ? "Ilagay ang inyong buong pangalan." : "Enter your full name.";
      if (!email) e.email = fil ? "Ilagay ang inyong email address." : "Enter your email address.";
      else if (!/^\S+@\S+\.\S+$/.test(email)) e.email = fil ? "Ilagay ang email na gaya ng pangalan@example.com." : "Enter an email address like name@example.com.";
      const cv = fd.get("cv");
      if (cv instanceof File && cv.size > 0) {
        const okType = CV_TYPES.includes(cv.type) || /\.(pdf|docx?)$/i.test(cv.name);
        if (!okType) e.cv = fil ? "PDF o Word file lang (.pdf, .doc o .docx)." : "Attach your CV as a PDF or Word file (.pdf, .doc or .docx).";
        else if (cv.size > CV_MAX) e.cv = fil ? `${(cv.size / 1048576).toFixed(1)} MB ang file. Hanggang 5 MB lang.` : `This file is ${(cv.size / 1048576).toFixed(1)} MB. Please attach one of 5 MB or smaller.`;
      }
      return e;
    },
  );

  const sending = status.state === "sending";
  const serverError = errorText(status, fil);

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center md:items-center md:p-6" role="dialog" aria-modal="true" aria-labelledby="ja-title">
      <div className="absolute inset-0 bg-navy/70 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <div ref={panelRef} className="relative max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-line bg-surface p-6 shadow-lift md:rounded-3xl md:p-8" style={{ animation: "rise 0.4s var(--ease-out-soft) both" }}>
        <button type="button" onClick={onClose} className="absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-full text-ink hover:bg-mist" aria-label={fil ? "Isara" : "Close"}>
          <Icon name="x" size={20} />
        </button>
        {status.state === "done" ? (
          <div role="status" className="grid justify-items-center gap-3 py-8 text-center">
            <span className="grid h-16 w-16 place-items-center rounded-full bg-mint-soft text-ok"><Icon name="check" size={32} /></span>
            <h2 id="ja-title" ref={doneRef} tabIndex={-1} className="text-2xl font-extrabold">{fil ? "Natanggap ang aplikasyon" : "Application received"}</h2>
            <p className="text-sm font-bold uppercase tracking-[0.12em] text-blue">{fil ? "Ano ang susunod" : "What happens next"}</p>
            <p className="max-w-[40ch] text-[17px] text-muted">{fil ? "Makikipag-ugnayan ang HR kung kayo ay napili para sa interview." : "HR will contact you if you are shortlisted for an interview."}</p>
            <button type="button" onClick={onClose} className="btn btn-primary mt-3">{fil ? "Isara" : "Close"}</button>
          </div>
        ) : (
          <form
            noValidate
            className="relative grid gap-5"
            onBlur={form.onBlur}
            onSubmit={async (e) => {
              e.preventDefault();
              if (sending) return;
              const el = e.currentTarget;
              if (!form.submitCheck(el)) {
                setStatus({ state: "idle" });
                return;
              }
              setStatus({ state: "sending" });
              try {
                const res = await fetch("/api/public/apply", { method: "POST", body: new FormData(el) });
                const body = (await res.json().catch(() => ({}))) as { error?: string };
                setStatus(res.ok ? { state: "done" } : { state: "error", message: body.error });
              } catch {
                setStatus({ state: "error" });
              }
            }}
          >
            <Honeypot />
            <input type="hidden" name="jobId" value={job.id} />
            <div className="pr-12">
              <p className="eyebrow">{fil ? "Mag-apply" : "Apply"}</p>
              <h2 id="ja-title" className="mt-1 text-2xl font-extrabold">{job.title}</h2>
              <p className="mt-1 text-[16px] text-muted">{fil ? "Pangalan at email lang ang kailangan." : "Only your name and email are required."}</p>
            </div>

            {(form.tried && form.summary.length) || serverError ? (
              <ErrorSummary items={form.summary} server={form.summary.length ? undefined : serverError} fil={fil} innerRef={summaryRef} />
            ) : null}

            <Field id="ja-name" need="required" fil={fil} label={fil ? "Buong pangalan" : "Full name"} error={form.errors.name}>
              {(a) => <input {...a} name="name" required maxLength={80} autoComplete="name" className="field" />}
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="ja-email" need="required" fil={fil} label="Email" error={form.errors.email}>
                {(a) => <input {...a} name="email" type="email" required maxLength={120} autoComplete="email" className="field" />}
              </Field>
              <Field id="ja-phone" need="optional" fil={fil} label="Mobile">
                {(a) => <input {...a} name="phone" type="tel" maxLength={30} inputMode="tel" autoComplete="tel" className="field" />}
              </Field>
            </div>
            <Field id="ja-msg" need="optional" fil={fil} label={fil ? "Maikling pakilala" : "A short note about you"}>
              {(a) => <textarea {...a} name="message" rows={3} maxLength={1500} className="field" />}
            </Field>
            <Field id="ja-cv" need="optional" fil={fil} label="CV" hint={fil ? "PDF o Word (.pdf, .doc, .docx), hanggang 5 MB." : "PDF or Word (.pdf, .doc, .docx), up to 5 MB."} error={form.errors.cv}>
              {(a) => (
                <input
                  {...a}
                  name="cv"
                  type="file"
                  accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  className="field cursor-pointer file:mr-3 file:min-h-9 file:cursor-pointer file:rounded-full file:border-0 file:bg-mist file:px-4 file:py-1.5 file:text-sm file:font-semibold file:text-ink"
                />
              )}
            </Field>
            <button type="submit" aria-disabled={sending || undefined} className="btn btn-primary w-full">
              {sending ? (fil ? "Ipinapadala…" : "Sending…") : fil ? "Ipadala ang aplikasyon" : "Send application"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
