// Plain helpers for the conditions pages. No "use client": the server pages and the
// client ConditionsBrowser both import from here (a client module's exports would reach
// server code only as references, not values).

import type { ConditionCategory, ConditionSummary } from "@/lib/conditionCategories";
import { deptName } from "@/lib/deptNames";
import type { Department } from "@/lib/types";

/**
 * Department as the pages pass it (names come from site data, so admin renames show up).
 * Only plain data crosses into the client browser.
 */
export type ConditionDept = { id: string; slug: string; icon: string; /** Name in the reader's language. */ label: string };

export function toDept(d: Department, fil: boolean): ConditionDept {
  return { id: d.id, slug: d.slug, icon: d.icon, label: deptName(d.name, fil) };
}

/** Decorative icon per category; the category name is always shown as text beside it. */
export const CATEGORY_ICON: Record<ConditionCategory, string> = {
  "Heart and blood vessels": "heart-pulse",
  "Lungs and breathing": "lungs",
  Infections: "microscope",
  "Stomach and digestion": "pill",
  "Kidneys and urinary": "droplet",
  "Hormones and metabolism": "activity",
  "Women's health and pregnancy": "flower",
  "Children's health": "baby",
  "Bones, joints and injuries": "bone",
  "Brain and nerves": "brain",
  Emergencies: "siren",
};

export const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

/** Lower case, no accents, so "pulmonya" finds "Pulmonya" and "ñ" matches "n". */
export function norm(s: string): string {
  return s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

export function letterOf(name: string): string {
  const ch = norm(name).charAt(0).toUpperCase();
  return LETTERS.includes(ch) ? ch : "#";
}

/** First sentence of the summary, for a one-line card teaser. */
export function firstSentence(text: string): string {
  const m = text.match(/^.*?[.!?](?=\s|$)/);
  return m ? m[0] : text;
}

/** Other names to show on a card: in the reader's language, without repeating the title. */
export function otherNames(c: Pick<ConditionSummary, "name" | "aka">, fil: boolean, max = 3): string[] {
  const title = norm(fil ? c.name.fil : c.name.en);
  const list = (fil ? c.aka?.fil : c.aka?.en) ?? [];
  return list.filter((a) => !title.includes(norm(a))).slice(0, max);
}
