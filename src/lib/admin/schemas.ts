// Field definitions that drive the generic CMS editor. Safe to import on server and client.

import type { CollectionKey, Day } from "@/lib/types";

export type FieldType = "text" | "textarea" | "list" | "select" | "boolean" | "date" | "number" | "schedule" | "steps" | "image";

export type Field = {
  key: string;
  label: string;
  type: FieldType;
  options?: string[];
  /** Fill the select from the departments collection (value = id, label = name). */
  optionsFrom?: "departments";
  required?: boolean;
  help?: string;
  wide?: boolean;
  /** Editor tab the field shows in (default "Basics"). A record with one tab shows no tabs. */
  tab?: string;
  /**
   * The stored Filipino copy of this English field (from the seed data or the content agent). The
   * CMS edits English only, so when staff change this field the Filipino copy is dropped and the
   * Filipino site shows the new English.
   */
  fil?: string;
};

/** What the editor sends for an "image" field; the API checks the picture and adds its size. */
export type ImageValue = { src: string; alt: string };

export type CollectionSchema = {
  key: CollectionKey;
  label: string;
  singular: string;
  description: string;
  idPrefix: string;
  titleKey: string;
  subtitleKey?: string;
  fields: Field[];
  defaults: Record<string, unknown>;
};

const ICONS = ["siren", "heart-pulse", "baby", "flower", "scalpel", "microscope", "flask", "scan", "stethoscope", "bed", "card", "clipboard", "bag", "receipt", "clock", "badge"];
const iconField: Field = { key: "icon", label: "Icon", type: "select", options: ICONS };

export const SCHEMAS: CollectionSchema[] = [
  {
    key: "news", label: "News and advisories", singular: "post", idPrefix: "news", titleKey: "title", subtitleKey: "category",
    description: "Announcements, health tips, training and community updates.",
    fields: [
      { key: "title", label: "Title", type: "text", required: true, wide: true, fil: "titleFil" },
      { key: "status", label: "Status", type: "select", options: ["published", "draft"] },
      { key: "category", label: "Category", type: "select", options: ["Announcement", "Health tip", "Training", "Community"] },
      { key: "date", label: "Date", type: "date" },
      { key: "author", label: "Author", type: "text" },
      { key: "source", label: "Source", type: "select", options: ["cms", "facebook", "agent"] },
      { key: "slug", label: "Web address (slug)", type: "text", help: "Leave empty to build it from the title." },
      { key: "excerpt", label: "Short summary", type: "textarea", wide: true },
      { key: "body", label: "Article (one paragraph per line)", type: "list", wide: true, tab: "Article", fil: "bodyFil" },
    ],
    defaults: { title: "", status: "draft", category: "Announcement", date: new Date().toISOString(), author: "MMCC Communications", source: "cms", slug: "", excerpt: "", body: [] },
  },
  {
    key: "doctors", label: "Doctors", singular: "doctor", idPrefix: "doc", titleKey: "name", subtitleKey: "specialty",
    description: "Directory with specialty, clinic days and hours.",
    fields: [
      { key: "name", label: "Full name", type: "text", required: true },
      { key: "specialty", label: "Specialty", type: "text", required: true, fil: "specialtyFil" },
      { key: "departmentId", label: "Department", type: "select", optionsFrom: "departments" },
      { key: "credentials", label: "Credentials", type: "text" },
      { key: "room", label: "Clinic room", type: "text" },
      { key: "acceptsHmo", label: "Accepts HMO", type: "boolean" },
      { key: "sample", label: "Sample profile (placeholder, not a real MMCC doctor)", type: "boolean", help: "Untick once this is a real doctor on MMCC's roster." },
      { key: "photo", label: "Photo path", type: "text", help: "A real photo of this doctor, e.g. /images/doctors/dr-name.webp. Leave empty to show initials.", tab: "Photo and profile" },
      { key: "bio", label: "Short profile", type: "textarea", wide: true, tab: "Photo and profile", fil: "bioFil" },
      { key: "schedule", label: "Clinic schedule", type: "schedule", wide: true, tab: "Clinic schedule" },
    ],
    defaults: { name: "", specialty: "", departmentId: "", credentials: "MD", room: "", acceptsHmo: true, sample: false, photo: "", bio: "", schedule: [], avatar: { skin: "#e0ac83", hair: "#1f1a17", hairStyle: "short", coat: "#e8f1fb" } },
  },
  {
    key: "departments", label: "Departments", singular: "department", idPrefix: "dep", titleKey: "name", subtitleKey: "hours",
    description: "What each department covers and when it is open.",
    fields: [
      { key: "name", label: "Name", type: "text", required: true },
      { key: "slug", label: "Web address (slug)", type: "text", help: "Leave empty to build it from the name." },
      { key: "hours", label: "Hours", type: "text" },
      { key: "location", label: "Location", type: "text" },
      iconField,
      { key: "photo", label: "Photo", type: "image", wide: true, help: "Shown beside this department on the Departments page. Without one, the page uses a stock photo.", tab: "Photo" },
      { key: "summary", label: "Summary", type: "textarea", wide: true },
      { key: "covers", label: "What it covers (one per line)", type: "list", wide: true, tab: "What it covers" },
    ],
    defaults: { name: "", slug: "", hours: "", location: "", icon: "stethoscope", summary: "", covers: [] },
  },
  {
    key: "services", label: "Services", singular: "service", idPrefix: "svc", titleKey: "name", subtitleKey: "hours",
    description: "Emergency room, laboratory, imaging, clinics, inpatient care, HMO and billing.",
    fields: [
      { key: "name", label: "Name", type: "text", required: true },
      { key: "slug", label: "Web address (slug)", type: "text", help: "Leave empty to build it from the name." },
      { key: "hours", label: "Hours", type: "text" },
      iconField,
      { key: "photo", label: "Photo", type: "image", wide: true, help: "Shown on this service's card on the Services page. Without one, the page uses a stock photo.", tab: "Photo" },
      { key: "summary", label: "Summary", type: "textarea", wide: true },
      { key: "details", label: "Details (one per line)", type: "list", wide: true, tab: "What's included" },
    ],
    defaults: { name: "", slug: "", hours: "", icon: "stethoscope", summary: "", details: [] },
  },
  {
    key: "guide", label: "Patient guide", singular: "guide section", idPrefix: "guide", titleKey: "title", subtitleKey: "intro",
    description: "Admission, what to bring, billing, HMO process and visiting hours.",
    fields: [
      { key: "title", label: "Title", type: "text", required: true },
      { key: "slug", label: "Web address (slug)", type: "text", help: "Leave empty to build it from the title." },
      iconField,
      { key: "intro", label: "Introduction", type: "textarea", wide: true },
      { key: "steps", label: "Steps", type: "steps", wide: true, tab: "Steps" },
    ],
    defaults: { title: "", slug: "", icon: "clipboard", intro: "", steps: [] },
  },
  {
    key: "jobs", label: "Careers", singular: "job opening", idPrefix: "job", titleKey: "title", subtitleKey: "department",
    description: "Open positions shown on the careers page.",
    fields: [
      { key: "title", label: "Job title", type: "text", required: true, fil: "titleFil" },
      { key: "department", label: "Department", type: "text" },
      { key: "type", label: "Type", type: "select", options: ["Full-time", "Part-time", "Reliever"] },
      { key: "open", label: "Accepting applications", type: "boolean" },
      { key: "postedAt", label: "Posted on", type: "date" },
      { key: "location", label: "Location", type: "text", help: "Leave empty for Calapan City, Oriental Mindoro." },
      { key: "sourceUrl", label: "Public posting link", type: "text", help: "Link to the real posting (Facebook, JobStreet...), if any." },
      { key: "summary", label: "Summary", type: "textarea", wide: true, fil: "summaryFil" },
      { key: "responsibilities", label: "What you'll do (one per line)", type: "list", wide: true, tab: "Duties and requirements", fil: "responsibilitiesFil" },
      { key: "requirements", label: "Requirements (one per line)", type: "list", wide: true, tab: "Duties and requirements", fil: "requirementsFil" },
    ],
    defaults: { title: "", department: "", type: "Full-time", open: true, postedAt: new Date().toISOString(), location: "", sourceUrl: "", summary: "", responsibilities: [], requirements: [] },
  },
  {
    key: "hmo", label: "HMO partners", singular: "HMO partner", idPrefix: "hmo", titleKey: "name", subtitleKey: "note",
    description: "Providers shown on the home, services, contact and patient guide pages.",
    fields: [
      { key: "name", label: "Name", type: "text", required: true },
      { key: "kind", label: "Kind", type: "select", options: ["hmo", "government", "insurer"] },
      { key: "note", label: "Note", type: "text", fil: "noteFil" },
      { key: "logo", label: "Logo path", type: "text", help: "e.g. /images/hmo/name.png. Leave empty to show the name only." },
      { key: "evidenceUrl", label: "Public source link", type: "text", help: "The provider's published list of accredited hospitals that names MMCC." },
      { key: "verified", label: "Confirmed partner", type: "boolean" },
    ],
    defaults: { name: "", kind: "hmo", note: "", logo: "", evidenceUrl: "", verified: false },
  },
  {
    key: "packages", label: "Check-up packages", singular: "package", idPrefix: "pkg", titleKey: "name", subtitleKey: "forWho",
    description: "Health check packages shown on the services page (no prices).",
    fields: [
      { key: "name", label: "Name", type: "text", required: true },
      { key: "forWho", label: "Who it is for", type: "text" },
      iconField,
      { key: "includes", label: "What is included (one per line)", type: "list", wide: true },
    ],
    defaults: { name: "", forWho: "", icon: "clipboard", includes: [] },
  },
  {
    key: "stories", label: "Patient stories", singular: "story", idPrefix: "story", titleKey: "name", subtitleKey: "department",
    description: "Short quotes from patients, shown on the home page.",
    fields: [
      { key: "name", label: "Name", type: "text", required: true },
      { key: "department", label: "Department", type: "text" },
      { key: "rating", label: "Rating (1 to 5)", type: "number" },
      { key: "quote", label: "Quote", type: "textarea", wide: true },
    ],
    defaults: { name: "", department: "", rating: 5, quote: "" },
  },
];

export function getSchema(key: string): CollectionSchema | undefined {
  return SCHEMAS.find((s) => s.key === key);
}

export const slugify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 80);

const DAY_SET: Day[] = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Keep only the fields the schema knows, coerced to the right type. Returns an error string if a required field is empty. */
export function sanitize(schema: CollectionSchema, body: Record<string, unknown>): { values: Record<string, unknown> } | { error: string } {
  const values: Record<string, unknown> = {};
  for (const f of schema.fields) {
    const raw = body[f.key];
    switch (f.type) {
      case "text":
        values[f.key] = str(raw, 200);
        break;
      case "textarea":
        values[f.key] = str(raw, 4000);
        break;
      case "select": {
        const v = str(raw, 80);
        values[f.key] = f.options && !f.options.includes(v) ? (f.options[0] ?? "") : v;
        break;
      }
      case "boolean":
        values[f.key] = raw === true;
        break;
      case "number": {
        const n = Number(raw);
        values[f.key] = Number.isFinite(n) ? Math.min(5, Math.max(1, Math.round(n))) : 5;
        break;
      }
      case "date": {
        const d = new Date(typeof raw === "string" ? raw : "");
        values[f.key] = Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
        break;
      }
      case "list":
        values[f.key] = Array.isArray(raw) ? raw.map((x) => str(x, 2000)).filter(Boolean).slice(0, 40) : [];
        break;
      case "steps":
        values[f.key] = Array.isArray(raw)
          ? raw
              .map((x) => ({ title: str((x as Record<string, unknown>)?.title, 120), text: str((x as Record<string, unknown>)?.text, 1000) }))
              .filter((x) => x.title || x.text)
              .slice(0, 12)
          : [];
        break;
      case "schedule":
        values[f.key] = Array.isArray(raw)
          ? raw
              .map((x) => x as Record<string, unknown>)
              .filter((x) => DAY_SET.includes(x?.day as Day) && /^\d{2}:\d{2}$/.test(String(x?.start)) && /^\d{2}:\d{2}$/.test(String(x?.end)))
              .map((x) => ({ day: x.day as Day, start: String(x.start), end: String(x.end) }))
              .slice(0, 14)
          : [];
        break;
      case "image": {
        // Empty means "use the default photo". The API route checks the picture (resolveImages).
        const r = (raw ?? {}) as Record<string, unknown>;
        const src = str(r.src, 300);
        values[f.key] = src ? ({ src, alt: str(r.alt, 300) } satisfies ImageValue) : null;
        break;
      }
    }
    if (f.required && !values[f.key]) return { error: `${f.label} is required.` };
  }
  if ("slug" in values && !values.slug) values.slug = slugify(String(values[schema.titleKey] ?? ""));
  return { values };
}
