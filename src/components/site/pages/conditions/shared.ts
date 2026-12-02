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

/**
 * 3D icon per condition (Fluent Emoji 3D, MIT licence, github.com/microsoft/fluentui-emoji; files in
 * public/images/conditions/icons, see LICENSE.txt there). Decorative: the condition name is always
 * shown as text beside it. Returns undefined for a condition without an icon (e.g. added later).
 */
const CONDITION_ICONS = new Set([
  "hypertension", "heart-attack", "heart-failure", "anemia", "stroke", "asthma", "pneumonia", "copd", "tuberculosis",
  "dengue", "leptospirosis", "typhoid-fever", "gastroenteritis", "appendicitis", "gallstones", "hernia",
  "urinary-tract-infection", "kidney-stones", "chronic-kidney-disease", "type-2-diabetes", "thyroid-disorders",
  "pregnancy-care", "preeclampsia", "fever-in-children", "measles", "fractures", "anaphylaxis", "heat-stroke",
]);
export function conditionIcon(slug: string): string | undefined {
  return CONDITION_ICONS.has(slug) ? `/images/conditions/icons/${slug}.webp` : undefined;
}

/** 3D icon per category (same Fluent Emoji 3D set), for the /conditions banner. */
const I = "/images/conditions/icons/";
export const CATEGORY_ICON_3D: Record<ConditionCategory, string> = {
  "Heart and blood vessels": `${I}heart-attack.webp`,
  "Lungs and breathing": `${I}pneumonia.webp`,
  Infections: `${I}cat-microbe.webp`,
  "Stomach and digestion": `${I}cat-pill.webp`,
  "Kidneys and urinary": `${I}kidney-stones.webp`,
  "Hormones and metabolism": `${I}type-2-diabetes.webp`,
  "Women's health and pregnancy": `${I}pregnancy-care.webp`,
  "Children's health": `${I}cat-baby.webp`,
  "Bones, joints and injuries": `${I}fractures.webp`,
  "Brain and nerves": `${I}stroke.webp`,
  Emergencies: `${I}cat-ambulance.webp`,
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
