// Helpers for doctor profiles (and job slugs). Client-safe: no DB or file access.

import type { Day, Db, Doctor, Job } from "./types";

/** Kebab-case for URLs: "Ma. Corazon B. Leuterio" -> "ma-corazon-b-leuterio". */
export function slugify(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/** Name without the leading "Dr." / "Dra." title. */
export function nameWithoutTitle(name: string): string {
  return name.replace(/^\s*dra?\.?\s+/i, "").trim();
}

/** Stored slug, or one derived from the name (records created in the admin have none). */
export function doctorSlug(d: Pick<Doctor, "name"> & { slug?: string }): string {
  return d.slug?.trim() || slugify(nameWithoutTitle(d.name));
}

/** Finds a doctor by slug (or by id, so old links like /doctors/doc-01 still resolve). */
export function findDoctorBySlug(db: Pick<Db, "doctors">, slug: string): Doctor | undefined {
  const s = decodeURIComponent(slug).toLowerCase();
  return db.doctors.find((d) => doctorSlug(d) === s) ?? db.doctors.find((d) => d.id === slug);
}

/** Portraits shipped in public/images/doctors (licensed stock models; see credits.json there). */
const PORTRAIT_IDS = new Set(Array.from({ length: 14 }, (_, i) => `doc-${String(i + 1).padStart(2, "0")}`));

/** Portrait path, or undefined when there is none (show DoctorAvatar instead). */
export function doctorPhoto(d: Pick<Doctor, "id"> & { photo?: string; sample?: boolean }): string | undefined {
  if (d.photo) return d.photo;
  // Stock portraits belong to the sample roster only: a real doctor saved over
  // doc-01..14 without a photo gets the initials avatar, never a stock model.
  return d.sample && PORTRAIT_IDS.has(d.id) ? `/images/doctors/${d.id}.webp` : undefined;
}

/** Day names for clinic schedules. */
export const DAY_LABELS: Record<Day, { en: string; fil: string; enShort: string; filShort: string }> = {
  Mon: { en: "Monday", fil: "Lunes", enShort: "Mon", filShort: "Lun" },
  Tue: { en: "Tuesday", fil: "Martes", enShort: "Tue", filShort: "Mar" },
  Wed: { en: "Wednesday", fil: "Miyerkoles", enShort: "Wed", filShort: "Miy" },
  Thu: { en: "Thursday", fil: "Huwebes", enShort: "Thu", filShort: "Huw" },
  Fri: { en: "Friday", fil: "Biyernes", enShort: "Fri", filShort: "Biy" },
  Sat: { en: "Saturday", fil: "Sabado", enShort: "Sat", filShort: "Sab" },
  Sun: { en: "Sunday", fil: "Linggo", enShort: "Sun", filShort: "Lin" },
};

/** Filipino names for the languages listed in Doctor.languages. */
export const LANGUAGE_FIL: Record<string, string> = {
  Filipino: "Filipino",
  English: "Ingles",
  Tagalog: "Tagalog",
  Bisaya: "Bisaya",
  Hiligaynon: "Hiligaynon",
};

/** Stored job slug, or one derived from the title. */
export function jobSlug(j: Pick<Job, "id" | "title"> & { slug?: string }): string {
  return j.slug?.trim() || slugify(j.title) || j.id;
}

/** Finds a job by slug or id. */
export function findJobBySlug(db: Pick<Db, "jobs">, slug: string): Job | undefined {
  const s = decodeURIComponent(slug).toLowerCase();
  return db.jobs.find((j) => jobSlug(j) === s) ?? db.jobs.find((j) => j.id === slug);
}
