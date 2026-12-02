// Condition categories and the slim card shape, split out of lib/conditions.ts so client
// components (the /conditions browser and its cards) never pull the long-form guide text
// (about 100 KB) into the browser bundle. lib/conditions.ts re-exports everything here.

export type ConditionCategory =
  | "Heart and blood vessels"
  | "Lungs and breathing"
  | "Infections"
  | "Stomach and digestion"
  | "Kidneys and urinary"
  | "Hormones and metabolism"
  | "Women's health and pregnancy"
  | "Children's health"
  | "Bones, joints and injuries"
  | "Brain and nerves"
  | "Emergencies";

/** Category labels in display order, with Filipino labels. */
export const CONDITION_CATEGORIES: { id: ConditionCategory; en: string; fil: string }[] = [
  { id: "Heart and blood vessels", en: "Heart and blood vessels", fil: "Puso at daluyan ng dugo" },
  { id: "Lungs and breathing", en: "Lungs and breathing", fil: "Baga at paghinga" },
  { id: "Infections", en: "Infections", fil: "Mga impeksiyon" },
  { id: "Stomach and digestion", en: "Stomach and digestion", fil: "Sikmura at pagtunaw" },
  { id: "Kidneys and urinary", en: "Kidneys and urinary", fil: "Bato at daanan ng ihi" },
  { id: "Hormones and metabolism", en: "Hormones and metabolism", fil: "Hormone at metabolismo" },
  { id: "Women's health and pregnancy", en: "Women's health and pregnancy", fil: "Kalusugan ng kababaihan at pagbubuntis" },
  { id: "Children's health", en: "Children's health", fil: "Kalusugan ng mga bata" },
  { id: "Bones, joints and injuries", en: "Bones, joints and injuries", fil: "Buto, kasukasuan at pinsala" },
  { id: "Brain and nerves", en: "Brain and nerves", fil: "Utak at nerbiyos" },
  { id: "Emergencies", en: "Emergencies", fil: "Mga emergency" },
];

/** URL slug for a category ("Heart and blood vessels" -> "heart-and-blood-vessels"), for ?category= links. */
export function categorySlug(id: ConditionCategory): string {
  return id.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

/** Category for a ?category= slug, or undefined. */
export function categoryFromSlug(slug: string | undefined): ConditionCategory | undefined {
  return slug ? CONDITION_CATEGORIES.find((c) => categorySlug(c.id) === slug)?.id : undefined;
}

/** Just what a condition card and the A–Z filter need (plain data; safe to pass to the client). */
export type ConditionSummary = {
  slug: string;
  name: { en: string; fil: string };
  aka?: { en: string[]; fil: string[] };
  category: ConditionCategory;
  summary: { en: string; fil: string };
  departmentIds: string[];
};

/** Slim copy of a condition for cards and lists. */
export function toConditionSummary(c: ConditionSummary): ConditionSummary {
  return { slug: c.slug, name: c.name, aka: c.aka, category: c.category, summary: c.summary, departmentIds: c.departmentIds };
}
