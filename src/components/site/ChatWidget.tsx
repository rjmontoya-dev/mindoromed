"use client";

import Link from "next/link";
import { useEffect, useEffectEvent, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { BrandLogo } from "./BrandLogo";
import { Icon } from "./Icon";
import { useEscDismiss } from "./useEscDismiss";
import type { ChatCard, ChatReply } from "@/lib/agents/types";
import type { Lang } from "@/lib/i18n";

type Msg = { role: "user" | "assistant"; content: string; reply?: Omit<ChatReply, "text"> };

const STORE = "mmcc-chat";
export const OPEN_CHAT_EVENT = "mmcc:open-chat";
/** Fired with `detail: boolean` whenever the chat panel opens or closes. */
export const CHAT_STATE_EVENT = "mmcc:chat-state";

/** Below md the panel is a bottom sheet over the page, so it acts as a modal. */
const NARROW = "(max-width: 767.98px)";
function subscribeNarrow(cb: () => void) {
  const mq = window.matchMedia(NARROW);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
const getNarrow = () => window.matchMedia(NARROW).matches;
const getNarrowServer = () => false;

function subscribeChatState(cb: () => void) {
  window.addEventListener(CHAT_STATE_EVENT, cb);
  return () => window.removeEventListener(CHAT_STATE_EVENT, cb);
}
let chatIsOpen = false;
const getChatOpen = () => chatIsOpen;
const getChatOpenServer = () => false;

/**
 * Hides a floating button that would sit behind the open chat panel (the 3D
 * tour launcher), so Tab and Shift+Tab cannot land on it. Only the direct
 * child button is hidden; any overlay the child renders is left alone.
 */
export function HideWhileChatOpen({ children }: { children: ReactNode }) {
  const chatOpen = useSyncExternalStore(subscribeChatState, getChatOpen, getChatOpenServer);
  return <div className={`contents ${chatOpen ? "[&>button]:pointer-events-none [&>button]:invisible [&>button]:opacity-0" : ""}`}>{children}</div>;
}

const COPY = {
  en: {
    title: "Ask MMCC",
    sub: "Front desk assistant · replies instantly",
    hello: "Hello! I can help with doctor schedules, HMO, visiting hours, directions and appointment requests. What do you need today?",
    inputLabel: "Your question",
    placeholder: "Type your question…",
    required: "required",
    note: "For information only, not medical advice. In an emergency, call the ER.",
    starters: ["Is the ER open now?", "Find a pediatrician", "What HMOs do you accept?", "Visiting hours"],
    suggestions: "Suggested questions",
    handoffTitle: "Leave a message for our staff",
    name: "Your name",
    contact: "Mobile number or email",
    message: "Your question",
    send: "Send to staff",
    sending: "Sending…",
    sent: "Sent. Our staff will get back to you within one working day.",
    error: "Sorry, something went wrong. Please call us instead.",
    reset: "New chat",
    close: "Close chat",
    sendLabel: "Send question",
    typing: "MMCC is typing…",
    emergency: "Emergency",
    erStrip: "Emergency? Call now:",
    nudge: "Hi! Need help finding a doctor?",
    dismiss: "Dismiss",
    errName: "Please enter your name.",
    errContact: "Please enter a mobile number or email so we can reply.",
    errMessage: "Please write your question.",
  },
  fil: {
    title: "Magtanong sa MMCC",
    sub: "Front desk assistant · agad sumasagot",
    hello: "Magandang araw po! Matutulungan ko kayo sa iskedyul ng doktor, HMO, oras ng dalaw, direksyon at appointment. Ano po ang kailangan ninyo?",
    inputLabel: "Ang inyong tanong",
    placeholder: "I-type ang tanong…",
    required: "kailangan",
    note: "Para sa impormasyon lamang, hindi medikal na payo. Kung emergency, tawagan ang ER.",
    starters: ["Bukas ba ang ER ngayon?", "Maghanap ng pediatrician", "Anong HMO ang tinatanggap?", "Oras ng dalaw"],
    suggestions: "Mga mungkahing tanong",
    handoffTitle: "Mag-iwan ng mensahe sa staff",
    name: "Pangalan",
    contact: "Mobile number o email",
    message: "Ang inyong tanong",
    send: "Ipadala sa staff",
    sending: "Ipinapadala…",
    sent: "Naipadala. Sasagutin kayo ng aming staff sa loob ng isang araw ng trabaho.",
    error: "Paumanhin, may problema. Pakitawagan na lang po kami.",
    reset: "Bagong chat",
    close: "Isara ang chat",
    sendLabel: "Ipadala ang tanong",
    typing: "Sumasagot ang MMCC…",
    emergency: "Emergency",
    erStrip: "Emergency? Tumawag agad:",
    nudge: "Kumusta! May maitutulong ba ako?",
    dismiss: "Isara",
    errName: "Pakilagay ang inyong pangalan.",
    errContact: "Pakilagay ang mobile number o email para makasagot kami.",
    errMessage: "Pakisulat ang inyong tanong.",
  },
};

type Copy = (typeof COPY)["en"];

export function ChatWidget({ lang, erTel, erDisplay }: { lang: Lang; erTel: string; erDisplay: string }) {
  const c = COPY[lang];
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [nudge, setNudge] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const launcherLabel = useEscDismiss();
  const panelRef = useRef<HTMLElement>(null);
  const returnRef = useRef<HTMLElement | null>(null);
  const messagesRef = useRef<Msg[]>([]);
  const loaded = useRef(false);
  const inputId = useId();
  const narrow = useSyncExternalStore(subscribeNarrow, getNarrow, getNarrowServer);

  /** Updates the conversation and keeps the ref in step for the next send. */
  function commit(update: (prev: Msg[]) => Msg[]) {
    const next = update(messagesRef.current);
    messagesRef.current = next;
    setMessages(next);
  }

  /** Restores this browser tab's conversation the first time the panel opens. */
  function openChat() {
    if (!loaded.current) {
      loaded.current = true;
      try {
        const saved = sessionStorage.getItem(STORE);
        if (saved) commit(() => JSON.parse(saved) as Msg[]);
      } catch {
        /* ignore */
      }
    }
    // Remember what opened the chat (launcher or an in-page "Ask MMCC" button).
    const active = document.activeElement;
    if (active instanceof HTMLElement && active !== document.body && !panelRef.current?.contains(active)) returnRef.current = active;
    setNudge(false);
    setOpen(true);
  }

  /** Closes the panel and puts focus back on whatever opened it, else the launcher. */
  function closeChat() {
    setOpen(false);
    window.setTimeout(() => {
      const back = returnRef.current;
      returnRef.current = null;
      if (back && back.isConnected && !panelRef.current?.contains(back)) back.focus();
      else launcherRef.current?.focus();
    }, 30);
  }

  // Effect event: always sees the current lang, busy flag and copy (the widget stays mounted
  // across language switches), so a page ChatButton never posts the old language or starts a
  // second request while one is pending.
  const onOpenRequest = useEffectEvent((q?: string) => {
    openChat();
    if (q) void send(q);
  });
  useEffect(() => {
    const onOpen = (e: Event) => onOpenRequest((e as CustomEvent<string | undefined>).detail);
    window.addEventListener(OPEN_CHAT_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_CHAT_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (!loaded.current) return;
    try {
      sessionStorage.setItem(STORE, JSON.stringify(messages.slice(-30)));
    } catch {
      /* ignore */
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: reduce ? "auto" : "smooth" });
  }, [messages, busy]);

  // Tell other floating controls (the 3D tour launcher) whether the chat is open.
  useEffect(() => {
    chatIsOpen = open;
    window.dispatchEvent(new CustomEvent(CHAT_STATE_EVENT, { detail: open }));
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 250);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeChat();
        return;
      }
      // On phones the sheet covers the page, so Tab and Shift+Tab stay inside it.
      if (e.key !== "Tab" || !window.matchMedia(NARROW).matches || !panelRef.current) return;
      const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled])")).filter(
        (el) => el.getClientRects().length > 0,
      );
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const current = document.activeElement as HTMLElement | null;
      const inside = current ? panelRef.current.contains(current) : false;
      if (e.shiftKey && (current === first || !inside)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (current === last || !inside)) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || busy) return;
    setInput("");
    commit((prev) => [...prev, { role: "user", content }]);
    const history = messagesRef.current;
    setBusy(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lang, messages: history.map((m) => ({ role: m.role, content: m.content })) }),
      });
      const data = (await res.json()) as ChatReply & { error?: string };
      if (!res.ok || data.error) throw new Error(data.error);
      const { text: reply, ...rest } = data;
      commit((prev) => [...prev, { role: "assistant", content: reply, reply: rest }]);
    } catch {
      commit((prev) => [...prev, { role: "assistant", content: c.error, reply: { engine: "rules", cards: [{ type: "call", label: "Call", display: erDisplay, tel: erTel, emergency: true }] } }]);
    } finally {
      setBusy(false);
    }
  }

  const lastMsg = messages[messages.length - 1];
  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");
  const suggestions = lastAssistant?.reply?.suggestions ?? (messages.length ? [] : c.starters);

  return (
    <>
      {/* Launcher. Sits above the phone quick-action bar, with the round 3D tour
          button stacked directly above it (Tour.tsx; keep the offsets in step).
          The nudge opens to the left of the launcher, clear of the tour button. */}
      <div
        inert={open}
        className={`fixed bottom-[calc(88px+env(safe-area-inset-bottom))] right-4 z-[60] md:bottom-6 md:right-6 ${open ? "pointer-events-none opacity-0" : "opacity-100"} transition-opacity duration-200`}
      >
        {nudge ? (
          <div className="absolute bottom-0 right-full mr-3 hidden w-max max-w-[240px] items-start gap-1 rounded-2xl rounded-br-sm border border-line bg-surface py-1.5 pl-4 pr-1 text-ink shadow-lift sm:flex" style={{ animation: "fade 0.3s ease both" }}>
            <button type="button" onClick={openChat} className="min-h-11 py-1.5 text-left text-[15px] font-semibold leading-snug">
              {c.nudge}
            </button>
            <button type="button" onClick={() => setNudge(false)} className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-subtle hover:bg-mist hover:text-ink" aria-label={c.dismiss}>
              <Icon name="x" size={18} />
            </button>
          </div>
        ) : null}
        <button
          ref={launcherRef}
          type="button"
          onClick={openChat}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls="mmcc-chat-panel"
          className="group relative grid h-12 w-12 place-items-center rounded-full bg-action text-white shadow-lift ring-4 ring-surface transition hover:scale-[1.04] hover:bg-cobalt-deep active:scale-95 md:h-14 md:w-14"
          aria-label={c.title}
          {...launcherLabel.handlers}
        >
          <Icon name="chat" size={26} />
          {/* Visible label on hover and keyboard focus (desktop), matching the tour button above. Esc hides it. */}
          {nudge ? null : (
            <span
              aria-hidden="true"
              className={`invisible absolute right-full top-1/2 mr-4 -translate-y-1/2 whitespace-nowrap rounded-full bg-navy px-3.5 py-1.5 text-[15px] font-semibold text-white opacity-0 shadow-lift transition-opacity max-md:hidden ${launcherLabel.hidden ? "" : "group-hover:visible group-hover:opacity-100 group-focus-visible:visible group-focus-visible:opacity-100"}`}
            >
              {c.title}
            </span>
          )}
        </button>
      </div>

      {/* Panel */}
      <section
        ref={panelRef}
        id="mmcc-chat-panel"
        role="dialog"
        aria-modal={narrow ? "true" : "false"}
        aria-labelledby="mmcc-chat-title"
        className={`fixed inset-x-0 bottom-0 z-[70] flex h-[min(88dvh,680px)] flex-col overflow-hidden rounded-t-3xl border border-line bg-surface shadow-lift transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] max-md:[@media(max-height:500px)]:h-dvh max-md:[@media(max-height:500px)]:rounded-none md:inset-x-auto md:bottom-6 md:right-6 md:h-[min(80dvh,660px)] md:w-[420px] md:rounded-3xl md:[@media(max-height:500px)]:bottom-3 md:[@media(max-height:500px)]:h-[calc(100dvh-1.5rem)] ${
          open ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-6 opacity-0"
        }`}
        style={{ visibility: open ? "visible" : "hidden" }}
      >
        <header className="hero-bg relative flex items-center gap-3 px-4 py-3.5 text-white sm:px-5 [@media(max-height:500px)]:py-2">
          {/* Real MMCC emblem on a white disc; decorative next to the visible title. */}
          <BrandLogo size={44} className="ring-2 ring-white/30" />
          <div className="min-w-0 flex-1">
            <h2 id="mmcc-chat-title" className="text-lg font-bold leading-tight">{c.title}</h2>
            <p className="text-base leading-snug text-white/85 [@media(max-height:500px)]:hidden">{c.sub}</p>
          </div>
          {messages.length ? (
            <button type="button" onClick={() => commit(() => [])} className="min-h-11 shrink-0 rounded-full px-3 text-sm font-semibold text-white hover:bg-white/15">
              {c.reset}
            </button>
          ) : null}
          <button type="button" onClick={closeChat} className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-white hover:bg-white/15" aria-label={c.close}>
            <Icon name="x" size={22} />
          </button>
        </header>

        <a href={`tel:${erTel}`} className="flex min-h-11 items-center justify-center gap-2 border-b border-line bg-er-soft px-4 py-2 text-[15px] font-bold text-er-text">
          <Icon name="phone" size={16} /> {c.erStrip} <span className="tabular-nums">{erDisplay}</span>
        </a>

        <div ref={listRef} className="flex-1 overflow-y-auto px-4 py-4">
          {/* Only the conversation is live; the staff form below is not read out as a message. */}
          <div className="space-y-3" aria-live="polite" aria-relevant="additions">
            <Bubble role="assistant" copy={c}>{c.hello}</Bubble>
            {/* On short screens the note moves here, out of the fixed composer. */}
            <p className="hidden pl-10 text-base leading-relaxed text-subtle [@media(max-height:500px)]:block">{c.note}</p>
            {messages.map((m, i) => (
              <div key={i} className="space-y-2">
                <Bubble role={m.role} emergency={m.reply?.emergency} copy={c}>{m.content}</Bubble>
                {m.reply?.cards?.length ? (
                  <div className="ml-10 grid gap-2">
                    {m.reply.cards.map((card, j) => <Card key={j} card={card} lang={lang} />)}
                  </div>
                ) : null}
              </div>
            ))}
            {busy ? (
              <div className="flex items-center gap-2 pl-10 text-sm text-subtle" role="status">
                <span aria-hidden="true" className="flex gap-1">
                  {[0, 1, 2].map((d) => (
                    <span key={d} className="h-2 w-2 animate-pulse rounded-full bg-blue" style={{ animationDelay: `${d * 0.15}s` }} />
                  ))}
                </span>
                {c.typing}
              </div>
            ) : null}
          </div>
          {lastMsg?.reply?.handoff ? (
            <div className="mt-2">
              <Handoff key={messages.length} lang={lang} copy={c} lastQuestion={messages[messages.length - 2]?.content ?? ""} />
            </div>
          ) : null}
        </div>

        {suggestions.length && !busy ? (
          <div
            className={`flex gap-2 overflow-x-auto px-4 pb-2 pt-1 [scrollbar-width:none] ${messages.length ? "[@media(max-height:500px)]:hidden" : ""}`}
            role="group"
            aria-label={c.suggestions}
          >
            {suggestions.map((s) => (
              <button key={s} type="button" onClick={() => send(s)} className="chip shrink-0 hover:border-blue hover:bg-mist hover:text-blue">
                {s}
              </button>
            ))}
          </div>
        ) : null}

        <form
          className="border-t border-line bg-surface p-3"
          onSubmit={(e) => {
            e.preventDefault();
            void send(input);
          }}
        >
          <label htmlFor={inputId} className="mb-1.5 block text-sm font-bold text-ink">{c.inputLabel}</label>
          <div className="flex items-end gap-2">
            <textarea
              id={inputId}
              ref={inputRef}
              rows={1}
              value={input}
              maxLength={600}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void send(input);
                }
              }}
              placeholder={c.placeholder}
              className="field max-h-28 min-h-12 resize-none !rounded-2xl"
            />
            <button type="submit" disabled={!input.trim() || busy} className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-action text-white transition hover:bg-cobalt-deep disabled:cursor-not-allowed disabled:opacity-50" aria-label={c.sendLabel}>
              <Icon name="send" size={20} />
            </button>
          </div>
          <p className="mt-2 text-center text-base leading-relaxed text-subtle [@media(max-height:500px)]:hidden">{c.note}</p>
        </form>
      </section>
    </>
  );
}

function Bubble({ role, children, emergency, copy }: { role: "user" | "assistant"; children: React.ReactNode; emergency?: boolean; copy: Copy }) {
  if (role === "user") {
    return (
      <div className="flex justify-end">
        <p className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-action px-4 py-2.5 text-base leading-relaxed text-white">{children}</p>
      </div>
    );
  }
  return (
    <div className="flex items-start gap-2">
      <span aria-hidden="true" className="mt-1 shrink-0">
        <BrandLogo size={32} className="border border-line" />
      </span>
      {emergency ? (
        <div className="max-w-[85%] rounded-2xl rounded-tl-md border-[1.5px] border-er-text bg-er-soft px-4 py-2.5 text-base leading-relaxed text-er-text">
          <p className="flex items-center gap-1.5 font-extrabold">
            <Icon name="alert" size={18} /> {copy.emergency}
          </p>
          <p className="mt-1 whitespace-pre-wrap font-semibold">{children}</p>
        </div>
      ) : (
        <p className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-tl-md bg-mist px-4 py-2.5 text-base leading-relaxed text-ink">{children}</p>
      )}
    </div>
  );
}

function Card({ card, lang }: { card: ChatCard; lang: Lang }) {
  if (card.type === "call") {
    return (
      <a href={`tel:${card.tel}`} className={`btn w-full justify-between !rounded-2xl ${card.emergency ? "btn-er" : "btn-ghost"}`}>
        <span className="flex items-center gap-2"><Icon name="phone" size={18} /> {card.label}</span>
        <span className="tabular-nums">{card.display}</span>
      </a>
    );
  }
  if (card.type === "link") {
    const external = card.href.startsWith("mailto:") || card.href.startsWith("http");
    const cls = "flex min-h-12 items-center justify-between gap-3 rounded-2xl border-[1.5px] border-field bg-surface px-4 py-2.5 text-[15px] font-semibold text-ink transition hover:border-blue hover:bg-mist hover:text-blue";
    return external ? (
      <a href={card.href} className={cls}>{card.label}<Icon name="arrow" size={18} className="shrink-0" /></a>
    ) : (
      <Link href={card.href} className={cls}>{card.label}<Icon name="arrow" size={18} className="shrink-0" /></Link>
    );
  }
  if (card.type === "doctor") {
    return (
      <Link href={card.href ?? `/doctors?d=${card.id}`} className="block rounded-2xl border-[1.5px] border-field bg-surface p-3.5 transition hover:border-blue">
        <p className="text-base font-bold text-ink">{card.name}</p>
        <p className="text-sm font-semibold text-blue">{card.specialty}</p>
        <p className="mt-1.5 flex items-start gap-1.5 text-sm text-muted"><Icon name="clock" size={16} className="mt-0.5 shrink-0" />{card.schedule}</p>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-muted"><Icon name="pin" size={16} className="shrink-0" />{card.room}</p>
      </Link>
    );
  }
  return (
    <div className="rounded-2xl border border-line bg-mint-soft p-3.5 text-[15px] text-ok" lang={lang === "fil" ? "fil" : "en"}>
      <p className="flex items-center gap-1.5 font-bold"><Icon name="check" size={18} /> {card.title}</p>
      {card.lines.map((l) => <p key={l} className="mt-1">{l}</p>)}
    </div>
  );
}

type FieldKey = "name" | "contact" | "message";

function Handoff({ lang, copy, lastQuestion }: { lang: Lang; copy: Copy; lastQuestion: string }) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [form, setForm] = useState({ name: "", contact: "", message: lastQuestion });
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const id = useId();
  const sentRef = useRef<HTMLParagraphElement>(null);

  // The form is replaced by the confirmation, so move focus onto it.
  useEffect(() => {
    if (state === "sent") sentRef.current?.focus();
  }, [state]);

  if (state === "sent") {
    return (
      <p ref={sentRef} tabIndex={-1} role="status" className="ml-10 flex items-start gap-2 rounded-2xl border border-line bg-mint-soft p-3.5 text-[15px] font-semibold text-ok">
        <Icon name="check" size={18} className="mt-0.5 shrink-0" /> {copy.sent}
      </p>
    );
  }

  // Name only; the contact field takes a mobile number or an email, so no autofill hint.
  const fields: { key: FieldKey; label: string; error: string; multiline?: boolean; autoComplete?: string }[] = [
    { key: "name", label: copy.name, error: copy.errName, autoComplete: "name" },
    { key: "contact", label: copy.contact, error: copy.errContact },
    { key: "message", label: copy.message, error: copy.errMessage, multiline: true },
  ];

  return (
    <form
      noValidate
      className="ml-10 grid gap-3 rounded-2xl border border-line bg-surface p-3.5"
      onSubmit={async (e) => {
        e.preventDefault();
        const next: Partial<Record<FieldKey, string>> = {};
        for (const f of fields) if (!form[f.key].trim()) next[f.key] = f.error;
        setErrors(next);
        const firstBad = fields.find((f) => next[f.key]);
        if (firstBad) {
          document.getElementById(`${id}-${firstBad.key}`)?.focus();
          return;
        }
        setState("sending");
        const res = await fetch("/api/public/feedback", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...form, type: "Question", department: "Front desk", rating: 0, source: "chat", lang }),
        }).catch(() => null);
        setState(res?.ok ? "sent" : "error");
      }}
    >
      <p className="text-base font-bold text-ink">{copy.handoffTitle}</p>
      {fields.map((f) => {
        const fid = `${id}-${f.key}`;
        const err = errors[f.key];
        const common = {
          id: fid,
          value: form[f.key],
          "aria-invalid": err ? true : undefined,
          "aria-describedby": err ? `${fid}-err` : undefined,
          className: "field",
          onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
            setForm({ ...form, [f.key]: e.target.value });
            if (err) setErrors({ ...errors, [f.key]: undefined });
          },
        };
        return (
          <div key={f.key}>
            <label htmlFor={fid} className="label !text-sm">
              {f.label} <span className="text-sm font-medium text-subtle">({copy.required})</span>
            </label>
            {f.multiline ? <textarea rows={2} {...common} /> : <input type="text" autoComplete={f.autoComplete} {...common} />}
            {err ? (
              <p id={`${fid}-err`} className="field-error !text-sm">
                <Icon name="alert" size={16} className="mt-0.5 shrink-0" /> {err}
              </p>
            ) : null}
          </div>
        );
      })}
      <button type="submit" disabled={state === "sending"} className="btn btn-primary">
        {state === "sending" ? copy.sending : copy.send}
      </button>
      {state === "error" ? (
        <p role="alert" className="field-error !mt-0 !text-sm">
          <Icon name="alert" size={16} className="mt-0.5 shrink-0" /> {copy.error}
        </p>
      ) : null}
    </form>
  );
}
