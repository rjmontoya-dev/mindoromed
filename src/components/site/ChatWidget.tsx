"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LogoMark } from "../three/LogoMark";
import { Icon } from "./Icon";
import type { ChatCard, ChatReply } from "@/lib/agents/types";
import type { Lang } from "@/lib/i18n";

type Msg = { role: "user" | "assistant"; content: string; reply?: Omit<ChatReply, "text"> };

const STORE = "mmcc-chat";
export const OPEN_CHAT_EVENT = "mmcc:open-chat";

const COPY = {
  en: {
    title: "Ask MMCC",
    sub: "Front desk assistant · replies instantly",
    hello: "Hello! I can help with doctor schedules, HMO, visiting hours, directions and appointment requests. What do you need today?",
    placeholder: "Type your question…",
    note: "For information only, not medical advice. In an emergency, call the ER.",
    starters: ["Is the ER open now?", "Find a pediatrician", "What HMOs do you accept?", "Visiting hours"],
    handoffTitle: "Leave a message for our staff",
    name: "Your name",
    contact: "Mobile number or email",
    message: "Your question",
    send: "Send to staff",
    sent: "Sent. Our staff will get back to you within one working day.",
    error: "Sorry, something went wrong. Please call us instead.",
    reset: "New chat",
  },
  fil: {
    title: "Magtanong sa MMCC",
    sub: "Front desk assistant · agad sumasagot",
    hello: "Magandang araw po! Matutulungan ko kayo sa iskedyul ng doktor, HMO, oras ng dalaw, direksyon at appointment. Ano po ang kailangan ninyo?",
    placeholder: "I-type ang tanong…",
    note: "Para sa impormasyon lamang, hindi medikal na payo. Kung emergency, tawagan ang ER.",
    starters: ["Bukas ba ang ER ngayon?", "Maghanap ng pediatrician", "Anong HMO ang tinatanggap?", "Oras ng dalaw"],
    handoffTitle: "Mag-iwan ng mensahe sa staff",
    name: "Pangalan",
    contact: "Mobile number o email",
    message: "Ang inyong tanong",
    send: "Ipadala sa staff",
    sent: "Naipadala. Sasagutin kayo ng aming staff sa loob ng isang araw ng trabaho.",
    error: "Paumanhin, may problema. Pakitawagan na lang po kami.",
    reset: "Bagong chat",
  },
};

export function ChatWidget({ lang, erTel, erDisplay }: { lang: Lang; erTel: string; erDisplay: string }) {
  const c = COPY[lang];
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [nudge, setNudge] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const messagesRef = useRef<Msg[]>([]);
  const loaded = useRef(false);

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
    setNudge(false);
    setOpen(true);
  }

  useEffect(() => {
    const onOpen = (e: Event) => {
      openChat();
      const q = (e as CustomEvent<string | undefined>).detail;
      if (q) void send(q);
    };
    window.addEventListener(OPEN_CHAT_EVENT, onOpen);
    const t = window.setTimeout(() => setNudge(true), 9000);
    return () => {
      window.removeEventListener(OPEN_CHAT_EVENT, onOpen);
      window.clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!loaded.current) return;
    try {
      sessionStorage.setItem(STORE, JSON.stringify(messages.slice(-30)));
    } catch {
      /* ignore */
    }
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  useEffect(() => {
    if (open) window.setTimeout(() => inputRef.current?.focus(), 250);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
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

  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");
  const suggestions = lastAssistant?.reply?.suggestions ?? (messages.length ? [] : c.starters);

  return (
    <>
      {/* Launcher */}
      <div className={`fixed bottom-[88px] right-4 z-[60] flex items-end gap-3 md:bottom-6 md:right-6 ${open ? "pointer-events-none opacity-0" : "opacity-100"} transition-opacity duration-300`}>
        {nudge ? (
          <button type="button" onClick={openChat} className="mb-2 hidden max-w-[220px] rounded-2xl rounded-br-sm bg-white px-4 py-3 text-left text-sm font-medium text-ink shadow-lift sm:block" style={{ animation: "rise 0.5s var(--ease-out-soft) both" }}>
            {lang === "fil" ? "Kumusta! May maitutulong ba ako?" : "Hi! Need help finding a doctor?"}
          </button>
        ) : null}
        <button
          type="button"
          onClick={openChat}
          className="relative grid h-16 w-16 place-items-center rounded-full bg-navy text-white shadow-lift transition-transform hover:scale-105 active:scale-95"
          aria-label={c.title}
        >
          <span className="absolute inset-0 rounded-full bg-sky/40 animate-pulse-ring" />
          <Icon name="chat" size={26} />
          <span className="absolute -right-0.5 -top-0.5 h-4 w-4 rounded-full border-2 border-white bg-ok" />
        </button>
      </div>

      {/* Panel */}
      <section
        role="dialog"
        aria-modal="false"
        aria-label={c.title}
        className={`fixed inset-x-0 bottom-0 z-[70] flex h-[min(88dvh,680px)] flex-col overflow-hidden rounded-t-3xl bg-cloud shadow-lift transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] md:inset-x-auto md:bottom-6 md:right-6 md:h-[min(80dvh,640px)] md:w-[400px] md:rounded-3xl ${
          open ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-8 opacity-0"
        }`}
        style={{ visibility: open ? "visible" : "hidden" }}
      >
        <header className="hero-bg relative flex items-center gap-3 px-5 pb-5 pt-5 text-white">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white">
            <LogoMark size={34} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-bold">{c.title}</p>
            <p className="flex items-center gap-1.5 text-xs text-white/70">
              <span className="h-2 w-2 rounded-full bg-ok" /> {c.sub}
            </p>
          </div>
          {messages.length ? (
            <button type="button" onClick={() => commit(() => [])} className="rounded-full px-2.5 py-1.5 text-xs font-semibold text-white/70 hover:bg-white/10 hover:text-white">
              {c.reset}
            </button>
          ) : null}
          <button type="button" onClick={() => setOpen(false)} className="grid h-9 w-9 place-items-center rounded-full hover:bg-white/10" aria-label="Close chat">
            <Icon name="x" size={20} />
          </button>
        </header>

        <a href={`tel:${erTel}`} className="flex items-center justify-center gap-2 bg-er-soft px-4 py-2 text-xs font-semibold text-er">
          <Icon name="phone" size={14} /> {lang === "fil" ? "Emergency? Tumawag agad:" : "Emergency? Call now:"} {erDisplay}
        </a>

        <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
          <Bubble role="assistant">{c.hello}</Bubble>
          {messages.map((m, i) => (
            <div key={i} className="space-y-2">
              <Bubble role={m.role} emergency={m.reply?.emergency}>{m.content}</Bubble>
              {m.reply?.cards?.length ? (
                <div className="ml-9 grid gap-2">
                  {m.reply.cards.map((card, j) => <Card key={j} card={card} lang={lang} />)}
                </div>
              ) : null}
              {m.reply?.handoff && i === messages.length - 1 ? <Handoff lang={lang} copy={c} lastQuestion={messages[i - 1]?.content ?? ""} /> : null}
            </div>
          ))}
          {busy ? (
            <div className="flex items-center gap-2 pl-9">
              {[0, 1, 2].map((d) => (
                <span key={d} className="h-2 w-2 rounded-full bg-sky" style={{ animation: `float 1s ease-in-out ${d * 0.15}s infinite` }} />
              ))}
            </div>
          ) : null}
        </div>

        {suggestions.length && !busy ? (
          <div className="flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
            {suggestions.map((s) => (
              <button key={s} type="button" onClick={() => send(s)} className="shrink-0 rounded-full border border-line bg-white px-3.5 py-2 text-[13px] font-semibold text-navy transition hover:border-sky hover:bg-mist">
                {s}
              </button>
            ))}
          </div>
        ) : null}

        <form
          className="border-t border-line bg-white p-3"
          onSubmit={(e) => {
            e.preventDefault();
            void send(input);
          }}
        >
          <div className="flex items-end gap-2">
            <textarea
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
              className="field max-h-28 min-h-11 resize-none !rounded-2xl"
              aria-label={c.placeholder}
            />
            <button type="submit" disabled={!input.trim() || busy} className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-navy text-white transition disabled:opacity-40" aria-label="Send">
              <Icon name="send" size={18} />
            </button>
          </div>
          <p className="mt-2 text-center text-[11px] text-muted">{c.note}</p>
        </form>
      </section>
    </>
  );
}

function Bubble({ role, children, emergency }: { role: "user" | "assistant"; children: React.ReactNode; emergency?: boolean }) {
  if (role === "user") {
    return (
      <div className="flex justify-end">
        <p className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-navy px-4 py-2.5 text-[14px] leading-relaxed text-white">{children}</p>
      </div>
    );
  }
  return (
    <div className="flex items-start gap-2" style={{ animation: "rise 0.4s var(--ease-out-soft) both" }}>
      <span className="mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white shadow-soft">
        <LogoMark size={22} />
      </span>
      <p className={`max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-tl-md px-4 py-2.5 text-[14px] leading-relaxed ${emergency ? "border border-er/30 bg-er-soft font-semibold text-er" : "bg-white text-ink shadow-soft"}`}>
        {children}
      </p>
    </div>
  );
}

function Card({ card, lang }: { card: ChatCard; lang: Lang }) {
  if (card.type === "call") {
    return (
      <a href={`tel:${card.tel}`} className={`btn w-full justify-between !rounded-2xl ${card.emergency ? "btn-er" : "btn-ghost"}`}>
        <span className="flex items-center gap-2"><Icon name="phone" size={16} /> {card.label}</span>
        <span className="tabular-nums">{card.display}</span>
      </a>
    );
  }
  if (card.type === "link") {
    const external = card.href.startsWith("mailto:") || card.href.startsWith("http");
    const cls = "flex items-center justify-between rounded-2xl border border-line bg-white px-4 py-3 text-[13px] font-semibold text-navy transition hover:border-sky hover:bg-mist";
    return external ? (
      <a href={card.href} className={cls}>{card.label}<Icon name="arrow" size={16} /></a>
    ) : (
      <Link href={card.href} className={cls}>{card.label}<Icon name="arrow" size={16} /></Link>
    );
  }
  if (card.type === "doctor") {
    return (
      <Link href={`/doctors?d=${card.id}`} className="block rounded-2xl border border-line bg-white p-3.5 transition hover:border-sky">
        <p className="text-[14px] font-bold text-navy">{card.name}</p>
        <p className="text-xs font-semibold text-blue">{card.specialty}</p>
        <p className="mt-1.5 flex items-start gap-1.5 text-xs text-muted"><Icon name="clock" size={14} className="mt-px shrink-0" />{card.schedule}</p>
        <p className="mt-1 flex items-center gap-1.5 text-xs text-muted"><Icon name="pin" size={14} />{card.room}</p>
      </Link>
    );
  }
  return (
    <div className="rounded-2xl border border-ok/30 bg-[#e3f6ef] p-3.5 text-[13px] text-[#0b6b4e]">
      <p className="flex items-center gap-1.5 font-bold"><Icon name="check" size={16} /> {card.title}</p>
      {card.lines.map((l) => <p key={l} className="mt-1">{l}</p>)}
      <span className="sr-only">{lang}</span>
    </div>
  );
}

function Handoff({ lang, copy, lastQuestion }: { lang: Lang; copy: (typeof COPY)["en"]; lastQuestion: string }) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [form, setForm] = useState({ name: "", contact: "", message: lastQuestion });
  if (state === "sent") return <p className="ml-9 rounded-2xl bg-[#e3f6ef] p-3.5 text-[13px] font-semibold text-[#0b6b4e]">{copy.sent}</p>;
  return (
    <form
      className="ml-9 grid gap-2 rounded-2xl border border-line bg-white p-3.5"
      onSubmit={async (e) => {
        e.preventDefault();
        setState("sending");
        const res = await fetch("/api/public/feedback", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...form, type: "Question", department: "Front desk", rating: 0, source: "chat", lang }),
        }).catch(() => null);
        setState(res?.ok ? "sent" : "error");
      }}
    >
      <p className="text-[13px] font-bold text-navy">{copy.handoffTitle}</p>
      <input required className="field !min-h-10 !text-sm" placeholder={copy.name} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      <input required className="field !min-h-10 !text-sm" placeholder={copy.contact} value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} />
      <textarea required rows={2} className="field !text-sm" placeholder={copy.message} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
      <button disabled={state === "sending"} className="btn btn-primary !min-h-10 !text-sm">{copy.send}</button>
      {state === "error" ? <p className="text-xs text-er">{copy.error}</p> : null}
    </form>
  );
}
