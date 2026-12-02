"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FocusEvent, type ReactNode, type Ref } from "react";
import { Icon, IconTile } from "./Icon";
import { FEEDBACK_TOPICS, deptName, specialtyName } from "@/lib/deptNames";
import { NEW_TAB, LINK_HOVER } from "./Links";

type Status = { state: "idle" | "sending" | "done" | "error"; message?: string };
type Errors = Partial<Record<string, string>>;

/* ==========================================================================
   Public forms (site-spec 3.12): form-card, numbered fieldset groups, floating
   labels that never disappear, segmented radios, rating tiles. Validation runs on
   submit, then on every blur once the visitor has tried to send. Invalid = red
   border + icon + text; valid (after a try) = green border + check icon.
   ========================================================================== */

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

function describedBy(id: string, hint?: ReactNode, error?: string) {
  return [hint ? `${id}-hint` : "", error ? `${id}-error` : ""].filter(Boolean).join(" ") || undefined;
}

function NeedTag({ need, fil }: { need: "required" | "optional"; fil: boolean }) {
  const text = need === "required" ? (fil ? "kailangan" : "required") : fil ? "opsyonal" : "optional";
  return <span className="font-medium text-subtle">({text})</span>;
}

function Hint({ id, children }: { id: string; children?: ReactNode }) {
  if (!children) return null;
  return (
    <p id={id} className="mt-1.5 text-[0.9375rem] leading-snug text-muted">
      {children}
    </p>
  );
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

/**
 * Floating-label text field (input or textarea). The label sits inside the field and moves up
 * when the field is focused or filled; it never disappears and keeps "(required)/(optional)".
 * Hints and errors sit below, linked with aria-describedby. Children get the a11y props and must
 * render the control with placeholder=" " (the CSS uses :placeholder-shown).
 */
function FloatField({
  id,
  label,
  need,
  hint,
  error,
  valid = false,
  icon,
  textarea = false,
  fil,
  className = "",
  children,
}: {
  id: string;
  label: ReactNode;
  need: "required" | "optional";
  hint?: ReactNode;
  error?: string;
  valid?: boolean;
  icon?: string;
  textarea?: boolean;
  fil: boolean;
  className?: string;
  children: (a11y: A11yProps & { placeholder: string; className: string }) => ReactNode;
}) {
  return (
    <div className={`min-w-0 ${className}`}>
      <div className="float-field" data-icon={icon ? "" : undefined} data-valid={valid && !error ? "" : undefined}>
        {children({
          id,
          placeholder: " ",
          // `.float-field` (globals.css) sizes the control: 56px, label room, icon and check room.
          className: "field",
          "aria-invalid": error ? true : undefined,
          "aria-describedby": describedBy(id, hint, error),
        })}
        {/* Textareas scroll under the label, so it gets the field's own background there. */}
        <label htmlFor={id} className={textarea ? "rounded-sm bg-surface pr-1" : undefined}>
          {label} <NeedTag need={need} fil={fil} />
        </label>
        {icon ? <Icon name={icon} size={20} className="float-icon" /> : null}
        <Icon name="check" size={20} className="float-valid" />
      </div>
      <Hint id={`${id}-hint`}>{hint}</Hint>
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}

/** Static-label field for selects, dates and files (they always show a value, so no floating). */
function Field({
  id,
  label,
  need,
  hint,
  error,
  fil,
  className = "",
  children,
}: {
  id: string;
  label: ReactNode;
  need: "required" | "optional";
  hint?: ReactNode;
  error?: string;
  fil: boolean;
  className?: string;
  children: (a11y: A11yProps) => ReactNode;
}) {
  return (
    <div className={`min-w-0 ${className}`}>
      <label className="label" htmlFor={id}>
        {label} <NeedTag need={need} fil={fil} />
      </label>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy(id, hint, error) })}
      <Hint id={`${id}-hint`}>{hint}</Hint>
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}

/** Numbered fieldset group: `01 · Patient` legend (eyebrow), hairline between groups. */
function Group({ index, title, aside, children }: { index: string; title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <fieldset className="form-group">
      <legend className="eyebrow-num mb-5 float-left w-full">
        <b>{index}</b>
        <span aria-hidden="true"> · </span>
        <span>{title}</span>
        {aside ? <span className="ml-auto normal-case tracking-normal">{aside}</span> : null}
      </legend>
      <div className="clear-left grid gap-5">{children}</div>
    </fieldset>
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
    <div ref={innerRef} tabIndex={-1} role="alert" className="flex items-start gap-4 rounded-2xl border-[1.5px] border-er-text bg-er-soft p-4 text-ink md:p-5">
      <IconTile name="alert" size="sm" tone="er" />
      <div className="min-w-0 pt-1.5">
        <p className="font-extrabold leading-snug text-er-text">{title}</p>
        {n ? (
          <ul className="mt-1 grid">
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
                  className={`inline-flex min-h-11 items-center font-semibold text-ink ${LINK_HOVER}`}
                >
                  {it.message}
                </a>
              </li>
            ))}
          </ul>
        ) : null}
        {server ? <p className="mt-1">{server}</p> : null}
      </div>
    </div>
  );
}

const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

/**
 * Client-side checks that mirror the API rules. Validates on submit, then on
 * every blur once the visitor has tried to send, and moves focus to the first
 * invalid field. `valid(name)` is true for a filled, valid field after a try.
 */
function useFormCheck(fields: [name: string, id: string][], validate: (fd: FormData) => Errors) {
  const [check, setCheck] = useState<{ errors: Errors; filled: Record<string, boolean> }>({ errors: {}, filled: {} });
  const [tried, setTried] = useState(false);

  const run = (form: HTMLFormElement) => {
    const fd = new FormData(form);
    const next = validate(fd);
    setCheck({ errors: next, filled: Object.fromEntries(fields.map(([name]) => [name, Boolean(str(fd, name))])) });
    return next;
  };

  return {
    errors: check.errors,
    tried,
    valid: (name: string) => tried && Boolean(check.filled[name]) && !check.errors[name],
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
    summary: fields.filter(([name]) => check.errors[name]).map(([name, id]) => ({ id, message: check.errors[name] as string })),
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

/** Success panel: announced politely, with focus moved to its heading. One-shot entrance (guarded). */
function Done({ title, steps, children, fil }: { title: string; steps: ReactNode[]; children?: ReactNode; fil: boolean }) {
  const heading = useFocusWhen<HTMLHeadingElement>(true);
  return (
    <div role="status" className="form-card intro-fade relative isolate overflow-hidden text-center">
      <span aria-hidden="true" className="dot-grid absolute -top-10 left-1/2 -z-[1] h-48 w-48 -translate-x-1/2" />
      <IconTile name="check" size="xl" tone="ok" className="intro-card mx-auto" />
      <h2 ref={heading} tabIndex={-1} className="title-card mt-5 text-ink">
        {title}
      </h2>
      <div className="mx-auto mt-6 max-w-[34rem] text-left">
        <h3 className="text-center text-[0.8125rem] font-bold uppercase tracking-[0.1em] text-muted">{fil ? "Ano ang susunod" : "What happens next"}</h3>
        <ol className="mt-4 grid gap-2.5">
          {steps.map((s, i) => (
            <li key={i} className="flex items-start gap-3 rounded-2xl border border-line bg-cloud p-3.5">
              <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-surface text-sm font-extrabold tabular-nums text-blue ring-2 ring-sky/40">
                {i + 1}
              </span>
              <span className="min-w-0 pt-0.5 text-base leading-snug text-ink">{s}</span>
            </li>
          ))}
        </ol>
      </div>
      {children ? <div className="mt-7 flex flex-wrap justify-center gap-3">{children}</div> : null}
    </div>
  );
}

function errorText(status: Status, fil: boolean) {
  if (status.state !== "error") return undefined;
  return status.message ?? (fil ? "Hindi naipadala. Suriin ang internet at subukang muli, o tawagan kami." : "We could not send this. Check your connection and try again, or call us.");
}

/** Form title row: icon tile beside the heading and its instruction line. */
function FormHeader({ icon, children }: { icon: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-4">
      <IconTile name={icon} size="lg" tone="solid" />
      <div className="min-w-0 pt-0.5">{children}</div>
    </div>
  );
}

/** Submit row: full-width button on phones, a reassurance line beside it. No spinner: "Sending…" text. */
function SubmitRow({ sending, label, sendingLabel, note }: { sending: boolean; label: string; sendingLabel: string; note?: ReactNode }) {
  return (
    <div className="mt-8 flex flex-col gap-4 border-t border-line pt-7 sm:flex-row sm:items-center">
      <button type="submit" aria-disabled={sending || undefined} aria-busy={sending || undefined} className="btn btn-primary group w-full !px-8 sm:w-auto">
        <Icon name="send" size={18} className="arrow-nudge" />
        {sending ? sendingLabel : label}
      </button>
      {note ? <p className="flex min-w-0 items-start gap-2 text-[0.9375rem] leading-snug text-muted"><Icon name="info" size={18} className="mt-0.5 shrink-0 text-blue" /><span>{note}</span></p> : null}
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
        steps={[
          fil ? "Tatawagan kayo ng aming staff para kumpirmahin ang araw at oras." : "Our staff will call you to confirm the day and time.",
          fil ? "Dumating 15 minuto bago ang oras, dala ang ID at HMO card." : "Arrive 15 minutes early with your ID and HMO card.",
          <strong key="note" className="font-bold">{fil ? "Hindi pa ito kumpirmadong appointment hangga't hindi kayo natatawagan." : "This is not yet a confirmed appointment until we call you."}</strong>,
        ]}
      >
        <Link href="/" className="btn btn-primary">{fil ? "Bumalik sa Home" : "Back to home"}</Link>
        <Link href="/patient-guide" className="btn btn-ghost">{fil ? "Gabay ng pasyente" : "Patient guide"}</Link>
      </Done>
    );
  }

  const sending = status.state === "sending";
  const serverError = errorText(status, fil);
  const time: [value: string, label: string][] = [["Morning", fil ? "Umaga" : "Morning"], ["Afternoon", fil ? "Hapon" : "Afternoon"]];

  return (
    <form
      // POST, never the default GET: a submit before hydration must not put names and numbers in the URL.
      method="post"
      noValidate
      aria-labelledby="ap-title"
      className="form-card relative"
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
        <h2 id="ap-title" className="title-card text-ink">{fil ? "Ang inyong request" : "Your request"}</h2>
        <p className="mt-1 text-base text-muted">{fil ? "Lahat ng field ay kailangan maliban kung may nakasulat na opsyonal." : "All fields are required unless marked optional."}</p>
      </FormHeader>

      {(form.tried && form.summary.length) || serverError ? (
        <div className="mt-6">
          <ErrorSummary items={form.summary} server={form.summary.length ? undefined : serverError} fil={fil} innerRef={summaryRef} />
        </div>
      ) : null}

      <div className="mt-8">
        <Group index="01" title={fil ? "Pasyente" : "Patient"}>
          <div className="grid gap-5 md:grid-cols-2">
            <FloatField id="ap-name" need="required" fil={fil} label={fil ? "Pangalan ng pasyente" : "Patient's name"} error={form.errors.name} valid={form.valid("name")}>
              {(a) => <input {...a} name="name" required minLength={2} maxLength={80} autoComplete="name" />}
            </FloatField>
            <FloatField
              id="ap-phone"
              need="required"
              fil={fil}
              label={fil ? "Numero ng mobile" : "Mobile number"}
              hint={fil ? "Halimbawa: 09XX XXX XXXX" : "Example: 09XX XXX XXXX"}
              error={form.errors.phone}
              valid={form.valid("phone")}
              icon="phone"
            >
              {(a) => <input {...a} name="phone" type="tel" required maxLength={30} inputMode="tel" autoComplete="tel" />}
            </FloatField>
          </div>
        </Group>

        <Group index="02" title={fil ? "Pagbisita" : "Visit"}>
          <div className="grid gap-5 md:grid-cols-2">
            <Field id="ap-dep" need="required" fil={fil} label={fil ? "Departamento" : "Department"} error={form.errors.departmentId}>
              {(a) => (
                <select {...a} name="departmentId" required className="field" value={dep} onChange={(e) => setDep(e.target.value)}>
                  <option value="" disabled>{fil ? "Pumili ng isa" : "Choose one"}</option>
                  {departments.filter((d) => d.id !== "dep-er").map((d) => <option key={d.id} value={d.id}>{deptName(d.name, fil)}</option>)}
                </select>
              )}
            </Field>
            <Field id="ap-doc" need="optional" fil={fil} label={fil ? "Doktor" : "Doctor"}>
              {(a) => (
                <select key={dep} {...a} name="doctorId" className="field" defaultValue={pre?.id ?? ""}>
                  <option value="">{fil ? "Walang partikular" : "No preference"}</option>
                  {doctors.filter((d) => !dep || d.departmentId === dep).map((d) => <option key={d.id} value={d.id}>{d.name} · {specialtyName(d, fil)}</option>)}
                </select>
              )}
            </Field>
            <Field id="ap-date" need="required" fil={fil} label={fil ? "Gustong petsa" : "Preferred date"} error={form.errors.preferredDate}>
              {(a) => <input {...a} name="preferredDate" type="date" required min={minDate} className="field" />}
            </Field>
            <fieldset className="min-w-0">
              <legend className="label">
                {fil ? "Gustong oras" : "Preferred time"} <NeedTag need="required" fil={fil} />
              </legend>
              <div className="segmented segmented--row w-full [grid-auto-columns:minmax(0,1fr)]">
                {time.map(([v, l], i) => (
                  <label key={v}>
                    <input type="radio" name="preferredTime" value={v} defaultChecked={i === 0} />
                    <Icon name="check" size={16} className="seg-check shrink-0" />
                    {l}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
        </Group>

        <Group index="03" title={fil ? "Tala (opsyonal)" : "Notes (optional)"}>
          <FloatField
            id="ap-reason"
            need="optional"
            fil={fil}
            textarea
            label={fil ? "Dahilan ng pagbisita" : "Reason for the visit"}
            hint={fil ? "Hal. follow-up check-up, bakuna, unang prenatal" : "For example a follow-up check-up, vaccination or first prenatal visit"}
          >
            {(a) => <textarea {...a} name="reason" rows={3} maxLength={400} />}
          </FloatField>
        </Group>
      </div>

      <SubmitRow
        sending={sending}
        label={fil ? "Ipadala ang request" : "Send request"}
        sendingLabel={fil ? "Ipinapadala…" : "Sending…"}
        note={fil ? "Tatawagan namin kayo para kumpirmahin. Hindi pa ito kumpirmadong appointment." : "We call you to confirm. This is a request, not yet a confirmed appointment."}
      />
    </form>
  );
}

/* ---------------- Feedback ---------------- */

export function FeedbackForm({ departments, fil }: { departments: string[]; fil: boolean }) {
  const [status, setStatus] = useState<Status>({ state: "idle" });
  const [rating, setRating] = useState(0);
  const summaryRef = useFocusWhen<HTMLDivElement>(status.state === "error");
  const types: [value: string, label: string, icon: string][] = [
    ["Compliment", fil ? "Papuri" : "Compliment", "heart"],
    ["Concern", fil ? "Reklamo" : "Concern", "alert"],
    ["Suggestion", fil ? "Mungkahi" : "Suggestion", "sparkle"],
    ["Question", fil ? "Tanong" : "Question", "info"],
  ];
  const words = fil
    ? ["Hindi maganda", "Katamtaman", "Maganda", "Napakaganda", "Napakahusay"]
    : ["Poor", "Fair", "Good", "Very good", "Excellent"];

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
        steps={[
          fil ? "Binabasa ng aming Patient Relations ang bawat mensahe." : "Our Patient Relations team reads every message.",
          fil ? "Kung nag-iwan kayo ng contact, babalikan namin kayo." : "If you left your contact details, we will get back to you.",
        ]}
      >
        <Link href="/" className="btn btn-primary">{fil ? "Bumalik sa Home" : "Back to home"}</Link>
      </Done>
    );
  }

  const sending = status.state === "sending";
  const serverError = errorText(status, fil);

  return (
    <form
      // POST, never the default GET: a submit before hydration must not put names and numbers in the URL.
      method="post"
      noValidate
      aria-labelledby="fb-title"
      className="form-card relative"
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
        <h2 id="fb-title" className="title-card text-ink">{fil ? "Magpadala ng mensahe" : "Send us a message"}</h2>
        <p className="mt-1 text-base text-muted">{fil ? "Ang mensahe lang ang kailangan. Opsyonal ang iba." : "Only the message is required. Everything else is optional."}</p>
      </FormHeader>

      {(form.tried && form.summary.length) || serverError ? (
        <div className="mt-6">
          <ErrorSummary items={form.summary} server={form.summary.length ? undefined : serverError} fil={fil} innerRef={summaryRef} />
        </div>
      ) : null}

      <div className="mt-8">
        <Group index="01" title={fil ? "Tungkol saan" : "What it's about"}>
          <fieldset className="min-w-0">
            <legend className="label">{fil ? "Uri ng mensahe" : "What kind of message?"}</legend>
            <div className="segmented w-full sm:[grid-auto-columns:minmax(0,1fr)]">
              {types.map(([v, l, icon], i) => (
                <label key={v} className="group">
                  <input type="radio" name="type" value={v} defaultChecked={i === 0} />
                  {/* Topic icon, swapped for a check when chosen (shape, not colour alone). */}
                  <Icon name={icon} size={18} className="shrink-0 group-has-checked:hidden" />
                  <Icon name="check" size={18} className="seg-check shrink-0" />
                  {l}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="min-w-0">
            <legend className="label">
              {fil ? "Gaano kayo nasiyahan?" : "How was your experience?"} <NeedTag need="optional" fil={fil} />
            </legend>
            <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <label key={n} className="choice-tile !min-w-0 !px-1 sm:!px-2">
                  <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} />
                  <Icon name="star" size={24} strokeWidth={1.6} className={n <= rating ? "fill-gold text-gold-deep" : "text-subtle"} />
                  <span className="tabular-nums leading-none">{n}</span>
                  <span className="sr-only text-[0.8125rem] font-semibold leading-tight text-muted sm:not-sr-only">
                    <span className="sr-only">{fil ? " sa 5, " : " of 5, "}</span>
                    {words[n - 1]}
                  </span>
                </label>
              ))}
            </div>
            <div className="mt-2 flex min-h-11 flex-wrap items-center gap-x-3">
              <p className="text-[0.9375rem] font-semibold text-ink" aria-live="polite">
                {rating ? (fil ? `Napili: ${rating} sa 5 · ${words[rating - 1]}` : `Selected: ${rating} of 5 · ${words[rating - 1]}`) : fil ? "Wala pang napili" : "No rating chosen"}
              </p>
              {rating ? (
                <button type="button" onClick={() => setRating(0)} className={`inline-flex min-h-11 items-center rounded-lg px-2 text-[0.9375rem] font-semibold text-blue ${LINK_HOVER}`}>
                  {fil ? "Alisin ang rating" : "Clear rating"}
                </button>
              ) : null}
            </div>
          </fieldset>

          <Field id="fb-dep" need="optional" fil={fil} label={fil ? "Departamento" : "Department"} className="md:max-w-sm">
            {(a) => (
              <select {...a} name="department" className="field" defaultValue="General">
                <option value="General">{fil ? "Pangkalahatan" : "General"}</option>
                {/* The stored value stays English (staff read it in the admin); the label follows the page language. */}
                {departments.map((d) => (
                  <option key={d} value={d}>
                    {fil ? (FEEDBACK_TOPICS.find((x) => x.value === d)?.fil ?? deptName(d, true)) : d}
                  </option>
                ))}
              </select>
            )}
          </Field>
        </Group>

        <Group index="02" title={fil ? "Ang inyong mensahe" : "Your message"}>
          <FloatField
            id="fb-msg"
            need="required"
            fil={fil}
            textarea
            label={fil ? "Ang inyong mensahe" : "Your message"}
            hint={fil ? "Huwag isama ang medical record o diagnosis. Para sa medikal na tanong, kausapin ang inyong doktor." : "Please don't include medical records or diagnoses. For medical questions, speak with your doctor."}
            error={form.errors.message}
            valid={form.valid("message")}
          >
            {(a) => <textarea {...a} name="message" required minLength={5} maxLength={2000} rows={5} />}
          </FloatField>
        </Group>

        <Group index="03" title={fil ? "Kontak (opsyonal)" : "Contact (optional)"}>
          <p className="-mt-1 text-[0.9375rem] leading-snug text-muted">
            {fil ? "Mag-iwan ng contact kung gusto ninyong sagutin namin kayo." : "Leave your details if you would like a reply."}
          </p>
          <div className="grid gap-5 md:grid-cols-2">
            <FloatField id="fb-name" need="optional" fil={fil} label={fil ? "Pangalan" : "Name"}>
              {(a) => <input {...a} name="name" maxLength={80} autoComplete="name" />}
            </FloatField>
            <FloatField id="fb-contact" need="optional" fil={fil} label={fil ? "Mobile o email" : "Mobile or email"}>
              {(a) => <input {...a} name="contact" maxLength={120} />}
            </FloatField>
          </div>
        </Group>
      </div>

      <SubmitRow
        sending={sending}
        label={fil ? "Ipadala" : "Send feedback"}
        sendingLabel={fil ? "Ipinapadala…" : "Sending…"}
        note={fil ? "Pribado ito at hindi ipo-post sa publiko." : "Private. Your message is never posted publicly."}
      />
    </form>
  );
}

/* ---------------- Careers ---------------- */

const CV_TYPES = ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
const CV_MAX = 5 * 1024 * 1024;

/** One opening as the careers list shows it. Built on the server, already in the visitor's language. */
export type JobCardData = {
  id: string;
  slug: string;
  title: string;
  /** English title too, so search works in either language. */
  titleAlt?: string;
  department: string;
  type: string;
  typeLabel: string;
  postedAt: string;
  postedLabel: string;
  summary: string;
  sample: boolean;
  sourceUrl?: string;
  sourceName?: string;
};

/** Filter chip (button): pressed = filled action pill + check icon, so the state is never colour alone. */
const filterChip =
  "chip shadow-soft hover:border-blue hover:text-blue aria-pressed:!border-action aria-pressed:!bg-action aria-pressed:!text-white aria-pressed:hover:!text-white";

/** Openings shown per page: two rows of three cards on wide screens. */
const JOBS_PER_PAGE = 6;

/**
 * Page numbers to show: all of them when there are few, otherwise the first, the last and the
 * ones around the current page, with "gap" where pages are skipped.
 */
function pageList(current: number, total: number): (number | "gap")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const keep = new Set([1, total, current - 1, current, current + 1].filter((n) => n >= 1 && n <= total));
  const sorted = [...keep].sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  sorted.forEach((n, i) => {
    if (i && n - sorted[i - 1] > 1) out.push("gap");
    out.push(n);
  });
  return out;
}

/**
 * Openings with search and department/type filters, as a grid of cards, six to a page. Each card
 * links to /careers/<slug>. Real postings (sample: false) come first with a link to their public
 * source; sample postings follow, under one note.
 */
export function JobList({ jobs, fil }: { jobs: JobCardData[]; fil: boolean }) {
  const [query, setQuery] = useState("");
  const [dep, setDep] = useState("");
  const [type, setType] = useState("");
  const [page, setPage] = useState(1);
  const statusRef = useRef<HTMLParagraphElement>(null);

  const departments = [...new Set(jobs.map((j) => j.department))].sort((a, b) => a.localeCompare(b));
  const types = [...new Map(jobs.map((j) => [j.type, j.typeLabel])).entries()];
  const q = query.trim().toLowerCase();
  const matches = jobs.filter(
    (j) =>
      (!dep || j.department === dep) &&
      (!type || j.type === type) &&
      (!q || [j.title, j.titleAlt ?? "", j.department, j.typeLabel, j.summary].join(" ").toLowerCase().includes(q)),
  );
  // Real postings first, then the samples.
  const shown = [...matches.filter((j) => !j.sample), ...matches.filter((j) => j.sample)];
  const pages = Math.max(1, Math.ceil(shown.length / JOBS_PER_PAGE));
  const current = Math.min(page, pages);
  const first = (current - 1) * JOBS_PER_PAGE;
  const onPage = shown.slice(first, first + JOBS_PER_PAGE);
  const pageHasSamples = onPage.some((j) => j.sample);
  // Tag sample cards one by one only when a page mixes them with real postings.
  const mixed = pageHasSamples && onPage.some((j) => !j.sample);
  const filtered = Boolean(q || dep || type);

  // Any change to the search or filters starts again from page 1.
  const withReset =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setPage(1);
    };
  const reset = () => {
    setQuery("");
    setDep("");
    setType("");
    setPage(1);
  };
  /** Go to a page and bring the top of the list (the count line) into view, with focus on it. */
  const goTo = (n: number) => {
    setPage(n);
    const el = statusRef.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
    el.focus({ preventScroll: true });
  };

  const chipGroup = (legend: string, all: string, options: [value: string, label: string][], value: string, set: (v: string) => void) =>
    options.length > 1 ? (
      <fieldset className="min-w-0">
        <legend className="mb-2 text-[0.8125rem] font-bold uppercase tracking-[0.08em] text-muted">{legend}</legend>
        <div className="flex flex-wrap gap-2">
          {[["", all] as [string, string], ...options].map(([v, l]) => {
            const on = value === v;
            return (
              <button key={v || "all"} type="button" aria-pressed={on} onClick={() => set(v)} className={filterChip}>
                {on ? <Icon name="check" size={16} className="-ml-1" /> : null}
                <span>{l}</span>
              </button>
            );
          })}
        </div>
      </fieldset>
    ) : null;

  const count =
    pages > 1
      ? fil
        ? `${first + 1}–${first + onPage.length} sa ${shown.length} bakante ang ipinapakita`
        : `Showing ${first + 1}–${first + onPage.length} of ${shown.length} openings`
      : fil
        ? `${shown.length} sa ${jobs.length} bakante ang ipinapakita`
        : `Showing ${shown.length} of ${jobs.length} ${jobs.length === 1 ? "opening" : "openings"}`;

  return (
    <div className="grid gap-7">
      <div role="search" aria-label={fil ? "Hanapin ang bakante" : "Search openings"} className="grid gap-5 rounded-panel border border-line bg-surface p-5 shadow-soft md:p-7">
        <div className="min-w-0">
          <div className="float-field" data-icon="">
            <input
              id="job-q"
              type="search"
              value={query}
              placeholder=" "
              onChange={(e) => withReset(setQuery)(e.target.value)}
              aria-describedby="job-q-hint"
              autoComplete="off"
              className="field"
            />
            <label htmlFor="job-q">{fil ? "Hanapin ang posisyon" : "Search openings"}</label>
            <Icon name="search" size={20} className="float-icon" />
          </div>
          <p id="job-q-hint" className="mt-1.5 text-[0.9375rem] text-muted">{fil ? "Halimbawa: nurse, laboratory, pharmacist" : "For example nurse, laboratory or pharmacist"}</p>
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          {chipGroup(fil ? "Departamento" : "Department", fil ? "Lahat" : "All", departments.map((d) => [d, d]), dep, withReset(setDep))}
          {chipGroup(fil ? "Uri ng trabaho" : "Job type", fil ? "Lahat" : "All", types, type, withReset(setType))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-2">
        <p ref={statusRef} role="status" tabIndex={-1} className="scroll-mt-28 text-[1.0625rem] font-bold text-ink focus:outline-none">
          {count}
        </p>
        {filtered ? (
          <button type="button" onClick={reset} className={`inline-flex min-h-11 items-center rounded-lg px-2 font-semibold text-blue ${LINK_HOVER}`}>
            {fil ? "Alisin ang filter" : "Clear filters"}
          </button>
        ) : null}
      </div>

      {shown.length === 0 ? (
        <div className="glass mx-auto flex w-full max-w-2xl flex-col items-center rounded-panel px-6 py-10 text-center">
          <IconTile name="search" size="xl" />
          <p className="title-sm mt-5 text-ink">{fil ? "Walang tumugmang bakante" : "No openings match your search"}</p>
          <p className="mt-2 max-w-[46ch] text-base text-muted">{fil ? "Subukan ang ibang salita o alisin ang filter. Maaari ring magpadala ng CV para sa mga susunod na bakante." : "Try another word or clear the filters. You can also send your CV for future openings."}</p>
          <button type="button" onClick={reset} className="btn btn-ghost mt-6">{fil ? "Ipakita lahat" : "Show all openings"}</button>
        </div>
      ) : (
        <div className="grid gap-4">
          {pageHasSamples ? (
            <p id="sample-jobs-note" className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[0.9375rem] text-muted">
              <span className="sample-tag">{fil ? "Halimbawa" : "Sample"}</span>
              {fil
                ? "Halimbawa lamang ang mga bakanteng ito para sa preview, papalitan ng aktuwal na bakante ng MMCC."
                : "These openings are examples for this preview, to be replaced with MMCC's actual vacancies."}
            </p>
          ) : null}
          <ul
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
            aria-label={fil ? "Mga bakante" : "Openings"}
            aria-describedby={pageHasSamples && !mixed ? "sample-jobs-note" : undefined}
          >
            {onPage.map((j) => (
              <JobCard key={j.id} job={j} fil={fil} sampleTag={mixed && j.sample} />
            ))}
          </ul>
        </div>
      )}

      <Pager page={current} pages={pages} onPage={goTo} fil={fil} />
    </div>
  );
}

/** Page buttons under the openings: Previous, the page numbers, Next. Hidden when everything fits on one page. */
function Pager({ page, pages, onPage, fil }: { page: number; pages: number; onPage: (n: number) => void; fil: boolean }) {
  if (pages < 2) return null;
  const step = "btn btn-ghost !min-h-11 !px-4 disabled:pointer-events-none disabled:opacity-45";
  return (
    <nav aria-label={fil ? "Mga pahina ng bakante" : "Openings pages"} className="flex flex-wrap items-center justify-center gap-2 pt-2">
      <button type="button" className={step} disabled={page === 1} onClick={() => onPage(page - 1)}>
        <Icon name="arrow" size={18} className="rotate-180" /> {fil ? "Nakaraan" : "Previous"}
      </button>
      <ul className="flex flex-wrap items-center gap-1.5">
        {pageList(page, pages).map((n, i) =>
          n === "gap" ? (
            <li key={`gap-${i}`} aria-hidden="true" className="px-1 font-bold text-muted">
              …
            </li>
          ) : (
            <li key={n}>
              <button
                type="button"
                onClick={() => onPage(n)}
                aria-current={n === page ? "page" : undefined}
                aria-label={`${fil ? "Pahina" : "Page"} ${n}`}
                className={`grid h-11 min-w-11 place-items-center rounded-full px-3 text-base font-bold tabular-nums transition-colors ${
                  n === page ? "bg-action text-white shadow-soft" : "border border-line bg-surface text-ink hover:border-blue hover:text-blue"
                }`}
              >
                {n}
              </button>
            </li>
          ),
        )}
      </ul>
      <button type="button" className={step} disabled={page === pages} onClick={() => onPage(page + 1)}>
        {fil ? "Susunod" : "Next"} <Icon name="arrow" size={18} />
      </button>
    </nav>
  );
}

/** Opening card: the title link covers the card (stretched); the source link sits above it. */
function JobCard({ job, fil, sampleTag }: { job: JobCardData; fil: boolean; sampleTag: boolean }) {
  return (
    <li className="flex min-w-0">
      <article className="ds-card lift group relative flex w-full min-w-0 flex-col rounded-feature border border-line bg-surface p-5 shadow-soft md:p-6">
        <div className="flex items-start justify-between gap-3">
          <IconTile name="briefcase" size="lg" />
          <span className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-mist px-3 py-1 text-sm font-bold text-blue ring-1 ring-inset ring-line">
            <Icon name="clock" size={15} /> {job.typeLabel}
          </span>
        </div>
        {sampleTag ? <span className="sample-tag mt-4 self-start">{fil ? "Halimbawa" : "Sample"}</span> : null}
        <h3 className="mt-4 text-[1.1875rem] font-extrabold leading-snug text-ink [overflow-wrap:anywhere] group-hover:text-blue">
          <Link href={`/careers/${job.slug}`} className="stretched-link">
            {job.title}
          </Link>
        </h3>
        <p className="mt-1.5 inline-flex items-center gap-1.5 text-[0.9375rem] font-bold text-blue">
          <Icon name="users" size={15} className="shrink-0" /> {job.department}
        </p>
        <p className="mt-3 line-clamp-3 text-base leading-relaxed text-muted">{job.summary}</p>
        {job.sourceUrl ? (
          <a href={job.sourceUrl} target="_blank" rel="noopener noreferrer" className={`relative z-[1] mt-1 inline-flex min-h-11 items-center gap-1.5 self-start text-[0.9375rem] font-semibold text-blue ${LINK_HOVER}`}>
            <Icon name="external" size={15} /> {fil ? "Pinagmulan" : "Source"}: {job.sourceName}
            <span className="sr-only"> {fil ? NEW_TAB.fil : NEW_TAB.en}</span>
          </a>
        ) : null}
        <div className="mt-auto pt-5">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-line pt-4">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted">
              <Icon name="calendar" size={15} className="text-blue" />
              <span>
                {fil ? "Na-post" : "Posted"} <time dateTime={job.postedAt}>{job.postedLabel}</time>
              </span>
            </span>
            <span aria-hidden="true" className="inline-flex items-center gap-1.5 font-bold text-blue">
              {fil ? "Tingnan at mag-apply" : "View and apply"} <Icon name="arrow" size={18} className="arrow-nudge" />
            </span>
          </div>
        </div>
      </article>
    </li>
  );
}

/**
 * Inline application form for one opening (posts multipart to /api/public/apply:
 * jobId, name, email, phone, message, optional cv). Visible labels, inline errors,
 * an error summary that takes focus, and a success panel whose heading takes focus.
 */
export function ApplyForm({ jobId, jobTitle, fil }: { jobId: string; jobTitle: string; fil: boolean }) {
  const [status, setStatus] = useState<Status>({ state: "idle" });
  const summaryRef = useFocusWhen<HTMLDivElement>(status.state === "error");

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

  if (status.state === "done") {
    return (
      <Done
        fil={fil}
        title={fil ? "Natanggap ang aplikasyon" : "Application received"}
        steps={[
          fil ? `Susuriin ng HR ang inyong aplikasyon para sa ${jobTitle}.` : `HR will review your application for ${jobTitle}.`,
          fil ? "Tatawagan o ie-email kayo kung kayo ay napili para sa interview." : "If you are shortlisted, they will contact you by phone or email for an interview.",
        ]}
      >
        <Link href="/careers" className="btn btn-primary">{fil ? "Iba pang bakante" : "See other openings"}</Link>
      </Done>
    );
  }

  const sending = status.state === "sending";
  const serverError = errorText(status, fil);

  return (
    <form
      // POST, never the default GET: a submit before hydration must not put names and numbers in the URL.
      method="post"
      noValidate
      aria-labelledby="ja-title"
      className="form-card relative"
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
      <input type="hidden" name="jobId" value={jobId} />
      <FormHeader icon="send">
        <h2 id="ja-title" className="title-card text-ink">{fil ? "Mag-apply para sa posisyong ito" : "Apply for this position"}</h2>
        <p className="mt-1 text-base text-muted">{fil ? "Pangalan at email lang ang kailangan. Opsyonal ang iba." : "Only your name and email are required. Everything else is optional."}</p>
      </FormHeader>

      {(form.tried && form.summary.length) || serverError ? (
        <div className="mt-6">
          <ErrorSummary items={form.summary} server={form.summary.length ? undefined : serverError} fil={fil} innerRef={summaryRef} />
        </div>
      ) : null}

      <div className="mt-8">
        <Group index="01" title={fil ? "Tungkol sa inyo" : "About you"}>
          <FloatField id="ja-name" need="required" fil={fil} label={fil ? "Buong pangalan" : "Full name"} error={form.errors.name} valid={form.valid("name")}>
            {(a) => <input {...a} name="name" required maxLength={80} autoComplete="name" />}
          </FloatField>
          <div className="grid gap-5 md:grid-cols-2">
            <FloatField id="ja-email" need="required" fil={fil} label="Email" error={form.errors.email} valid={form.valid("email")} icon="mail">
              {(a) => <input {...a} name="email" type="email" required maxLength={120} autoComplete="email" />}
            </FloatField>
            <FloatField id="ja-phone" need="optional" fil={fil} label={fil ? "Numero ng mobile" : "Mobile number"} hint={fil ? "Halimbawa: 09XX XXX XXXX" : "Example: 09XX XXX XXXX"} icon="phone">
              {(a) => <input {...a} name="phone" type="tel" maxLength={30} inputMode="tel" autoComplete="tel" />}
            </FloatField>
          </div>
        </Group>
        <Group index="02" title={fil ? "Aplikasyon" : "Application"}>
          <FloatField
            id="ja-msg"
            need="optional"
            fil={fil}
            textarea
            label={fil ? "Maikling pakilala" : "A short note about you"}
            hint={fil ? "Hal. lisensya, certification at karanasan na may kinalaman sa posisyon" : "For example your licence, certifications and relevant experience"}
          >
            {(a) => <textarea {...a} name="message" rows={4} maxLength={1500} />}
          </FloatField>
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
        </Group>
      </div>

      <SubmitRow
        sending={sending}
        label={fil ? "Ipadala ang aplikasyon" : "Send application"}
        sendingLabel={fil ? "Ipinapadala…" : "Sending…"}
        note={
          fil
            ? "Ang inyong aplikasyon at CV ay ipapadala sa hiring team ng ospital sa pamamagitan ng website na ito, para lang sa aplikasyong ito."
            : "Your application and CV are sent to the hospital's hiring team through this website, for this application only."
        }
      />
    </form>
  );
}
