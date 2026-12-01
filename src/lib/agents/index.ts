// Public entry points for the chatbot and the four agents.
// Each one uses Claude when ANTHROPIC_API_KEY is set and falls back to the
// rule-based engine otherwise (or if the Claude call fails).

import "server-only";
import { readDb } from "../db";
import type { Feedback, NewsCategory } from "../types";
import { claudeArticle, claudeChat, claudeOpsAsk, claudeOpsSummary, claudeTriage } from "./claude";
import { emergencyReply, guessLang, isEmergency, rulesArticle, rulesChat, rulesOpsAsk, rulesOpsSummary, rulesTriage } from "./rules";
import type { ArticleDraft, ChatMessage, ChatReply, Lang, OpsAnswer, OpsSummary, TriageResult } from "./types";

export * from "./types";
// The five hospital-side agents (registration, discharge packet, charge check, claims prep, close-out).
export * from "./hospital";

export function aiEnabled() {
  return !!process.env.ANTHROPIC_API_KEY;
}

async function withFallback<T>(label: string, viaClaude: () => Promise<T>, viaRules: () => T): Promise<T> {
  if (!aiEnabled()) return viaRules();
  try {
    return await viaClaude();
  } catch (err) {
    console.error(`[agents] ${label} fell back to rules:`, err instanceof Error ? err.message : err);
    return viaRules();
  }
}

/** Front desk agent: answers a visitor on the public site. */
export async function frontDeskReply(messages: ChatMessage[], lang: Lang): Promise<ChatReply> {
  const db = readDb();
  const last = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
  // Emergency words are checked in code first, so the call button never depends on a model.
  if (isEmergency(last)) return emergencyReply(db, guessLang(last, lang), aiEnabled() ? "claude" : "rules");
  return withFallback("front desk", () => claudeChat(db, messages, lang), () => rulesChat(db, last, lang));
}

/** Feedback agent: topic, urgency and a draft reply for staff to approve. */
export async function triageFeedback(fb: Feedback): Promise<TriageResult> {
  return withFallback("feedback", () => claudeTriage(fb), () => rulesTriage(fb));
}

/** Content agent: turns rough notes or a pasted Facebook post into an article draft. */
export async function draftArticle(notes: string, category?: NewsCategory): Promise<ArticleDraft> {
  return withFallback("content", () => claudeArticle(notes, category), () => rulesArticle(notes, category));
}

/** Operations agent: today's room and inbox summary. */
export async function opsSummary(): Promise<OpsSummary> {
  const db = readDb();
  return withFallback("operations summary", () => claudeOpsSummary(db), () => rulesOpsSummary(db));
}

/** Operations agent: answers a staff question about rooms and queues. */
export async function opsAsk(question: string): Promise<OpsAnswer> {
  const db = readDb();
  return withFallback("operations question", () => claudeOpsAsk(db, question), () => rulesOpsAsk(db, question));
}
