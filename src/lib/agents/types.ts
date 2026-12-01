// Shapes shared by the chatbot, the four agents, and the screens that show their work.

import type { NewsCategory } from "../types";

export type Lang = "en" | "fil";
export type Engine = "claude" | "rules";

export type ChatCard =
  | { type: "doctor"; id: string; /** Profile page, e.g. /doctors/<slug>. */ href?: string; name: string; specialty: string; schedule: string; room: string }
  | { type: "link"; label: string; href: string }
  | { type: "call"; label: string; display: string; tel: string; emergency?: boolean }
  | { type: "confirm"; title: string; lines: string[] };

export type ChatMessage = { role: "user" | "assistant"; content: string };

export type ChatReply = {
  text: string;
  emergency?: boolean;
  cards?: ChatCard[];
  suggestions?: string[];
  /** True when the bot could not answer and offers to pass a message to staff. */
  handoff?: boolean;
  engine: Engine;
};

export type TriageResult = {
  topic: string;
  urgency: "low" | "medium" | "high";
  draftReply: string;
  note: string;
  engine: Engine;
};

export type ArticleDraft = {
  title: string;
  category: NewsCategory;
  excerpt: string;
  body: string[];
  titleFil: string;
  bodyFil: string[];
  engine: Engine;
};

export type OpsSummary = {
  headline: string;
  bullets: string[];
  flags: { level: "info" | "warn"; text: string }[];
  engine: Engine;
};

export type OpsAnswer = { answer: string; engine: Engine };

export const FEEDBACK_TOPICS = ["Waiting time", "Billing & HMO", "Staff", "Facilities", "Clinical care", "Other"] as const;
