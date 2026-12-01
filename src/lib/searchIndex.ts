// Site-wide search: builds a small in-memory index from the site data and the
// conditions library, and scores it with simple accent-insensitive token matching.
// Server-only (reads the database). Used by /api/public/search and the /search page.

import "server-only";
import { conditions, CONDITION_CATEGORY_FIL } from "./conditions";
import { readDb, siteRevision } from "./db";
import { doctorPhoto, doctorSlug, jobSlug, LANGUAGE_FIL } from "./doctors";
import { formatDate } from "./format";
import type { Lang } from "./i18n";
import type { Bilingual, Db, NewsCategory } from "./types";

export type SearchType = "doctor" | "department" | "service" | "condition" | "news" | "job" | "page";

export type SearchEntry = {
  id: string;
  type: SearchType;
  title: Bilingual;
  subtitle: Bilingual;
  href: string;
  /** EN + FIL names, aka, specialty, department, symptoms. */
  keywords: string;
  icon: string;
  /** Portrait (doctors only); shown instead of the icon, alt="" beside the name. */
  image?: string;
  /** Placeholder record (sample: true in the data). */
  sample?: boolean;
};

/** One localized result, ready to render. */
export type SearchResult = { id: string; type: SearchType; title: string; subtitle: string; href: string; icon: string; image?: string; sample?: boolean };
/** `note`: one discreet line for groups that contain placeholder records (doctors, jobs). */
export type SearchGroup = { type: SearchType; label: string; results: SearchResult[]; note?: string };

/** One line per group, shown once, when doctor or job results are still placeholders. */
const SAMPLE_NOTES: Partial<Record<SearchType, Bilingual>> = {
  doctor: { en: "Sample profiles, to be replaced with MMCC's roster", fil: "Sample na profile, papalitan ng listahan ng MMCC" },
  job: { en: "Sample openings for this concept", fil: "Halimbawang bakante para sa konseptong ito" },
  news: { en: "Includes sample posts for this preview", fil: "May kasamang halimbawang post para sa preview na ito" },
};
export type SearchResponse = { q: string; lang: Lang; total: number; groups: SearchGroup[] };

/** Group labels, in the order used when scores tie. */
export const SEARCH_TYPE_LABELS: Record<SearchType, Bilingual> = {
  page: { en: "Pages", fil: "Mga pahina" },
  doctor: { en: "Doctors", fil: "Mga doktor" },
  condition: { en: "Conditions and treatments", fil: "Mga sakit at gamutan" },
  department: { en: "Departments", fil: "Mga departamento" },
  service: { en: "Services", fil: "Mga serbisyo" },
  news: { en: "News", fil: "Balita" },
  job: { en: "Careers", fil: "Trabaho" },
};
const TYPE_ORDER: SearchType[] = ["page", "doctor", "condition", "department", "service", "news", "job"];

// Filipino names for the seeded departments, services and guide sections (fallback: the English name).
const DEPT_FIL: Record<string, string> = {
  emergency: "Emergency",
  "internal-medicine": "Internal Medicine",
  pediatrics: "Pediatrics (bata)",
  "ob-gyne": "Ob-Gyne",
  surgery: "Operasyon (Surgery)",
  "laboratory-imaging": "Laboratoryo at Imaging",
};
const DEPT_WORDS: Record<string, string> = {
  emergency: "er emergency room aksidente pinsala sugat agaran",
  "internal-medicine": "internist matanda puso baga bato altapresyon diabetes",
  pediatrics: "pedia bata sanggol bagong silang bakuna pediatrician",
  "ob-gyne": "obgyne ob gyn obstetrics gynecology buntis pagbubuntis panganganak babae prenatal",
  surgery: "surgeon opera operasyon siruhano orthopedic buto",
  "laboratory-imaging": "lab laboratoryo xray x-ray ultrasound pagsusuri dugo ihi",
};
const SERVICE_FIL: Record<string, string> = {
  "emergency-room": "Emergency Room",
  laboratory: "Laboratoryo",
  imaging: "Imaging (X-ray at ultrasound)",
  "specialist-clinics": "Mga clinic ng espesyalista",
  "inpatient-care": "Pag-confine (Inpatient)",
  "hmo-billing": "HMO at Billing",
};
const SERVICE_WORDS: Record<string, string> = {
  "emergency-room": "er emergency agaran 24 oras triage",
  laboratory: "lab laboratoryo pagsusuri dugo ihi dumi test",
  imaging: "xray x-ray ultrasound scan radiology",
  "specialist-clinics": "clinic konsulta espesyalista checkup check-up",
  "inpatient-care": "kuwarto kwarto room admission confine ward",
  "hmo-billing": "hmo bayad bayarin billing cashier philhealth card insurance",
};
const GUIDE_FIL: Record<string, string> = {
  admission: "Paano magpa-admit",
  "what-to-bring": "Ano ang dadalhin",
  billing: "Bayarin at pagbabayad",
  hmo: "Proseso ng HMO",
  "visiting-hours": "Oras ng dalaw",
};
const GUIDE_WORDS: Record<string, string> = {
  admission: "admit admitting confine pagpasok kuwarto",
  "what-to-bring": "dalhin id gamit documents",
  billing: "bayad bayarin cashier deposit discount senior pwd",
  hmo: "hmo card loa letter of authorization philhealth insurance",
  "visiting-hours": "dalaw bisita bumisita visitor watcher oras",
};
// Same labels as the /news topic filter.
const NEWS_CAT_FIL: Record<NewsCategory, string> = {
  Announcement: "Anunsiyo",
  "Health tip": "Payong pangkalusugan",
  Training: "Pagsasanay",
  Community: "Komunidad",
};

const bi = (en: string, fil?: string): Bilingual => ({ en, fil: fil || en });
/** Non-empty parts without repeats (e.g. specialty "Pediatrics" in department "Pediatrics"). */
const unique = (parts: (string | undefined)[]) => [...new Set(parts.filter((p): p is string => Boolean(p)))];

/** Static pages (and in-page sections that always exist). */
function staticPages(db: Db): SearchEntry[] {
  const p = (id: string, href: string, icon: string, title: Bilingual, subtitle: Bilingual, keywords: string): SearchEntry => ({
    id: `page-${id}`, type: "page", href, icon, title, subtitle, keywords,
  });
  const pages: SearchEntry[] = [
    p("about", "/about", "info", bi("About MMCC", "Tungkol sa MMCC"), bi("Who we are and what we stand for", "Sino kami at ang aming layunin"),
      "about tungkol history kasaysayan mission vision hospital ospital"),
    p("services", "/services", "stethoscope", bi("Services", "Mga serbisyo"), bi("Emergency, laboratory, imaging, clinics and rooms", "Emergency, laboratoryo, imaging, clinic at kuwarto"),
      "services serbisyo check-up packages package"),
    p("departments", "/departments", "users", bi("Departments", "Mga departamento"), bi("Specialist care under one roof", "Espesyalistang alaga sa iisang lugar"),
      "departments departamento specialty espesyalista"),
    p("doctors", "/doctors", "stethoscope", bi("Find a doctor", "Maghanap ng doktor"), bi("Doctors, specialties and clinic schedules", "Mga doktor, espesyalidad at iskedyul ng clinic"),
      "doctors doktor doctor manggagamot specialist espesyalista schedule iskedyul clinic"),
    p("conditions", "/conditions", "heart", bi("Conditions and treatments", "Mga sakit at gamutan"), bi("Plain-language guides to common illnesses", "Simpleng gabay sa karaniwang sakit"),
      "conditions sakit karamdaman treatments gamutan symptoms sintomas illness disease"),
    p("guide", "/patient-guide", "clipboard", bi("Patient guide", "Gabay ng pasyente"), bi("Admission, billing, HMO and visiting hours", "Admission, bayarin, HMO at oras ng dalaw"),
      "patient guide gabay pasyente admission billing hmo visiting"),
    p("news", "/news", "info", bi("News and advisories", "Balita at abiso"), bi("Announcements, health tips and training updates", "Anunsiyo, health tip at balita sa training"),
      "news balita advisory abiso announcement anunsiyo"),
    p("careers", "/careers", "briefcase", bi("Careers", "Trabaho sa MMCC"), bi("Open positions and how to apply", "Mga bakanteng posisyon at paano mag-apply"),
      "careers trabaho jobs job hiring hiring bakante apply aplikasyon nurse"),
    p("contact", "/contact", "pin", bi("Find us and contact", "Lokasyon at kontak"), bi("Address, phone numbers, map and directions", "Address, numero ng telepono, mapa at direksyon"),
      "contact find us lokasyon address map mapa direction direksyon phone telepono numero email masipit calapan nautical highway landmark"),
    p("appointment", "/appointment", "calendar", bi("Request an appointment", "Magpa-appointment"), bi("Send a request and we call you to confirm", "Magpadala ng request at tatawagan namin kayo"),
      "appointment schedule iskedyul konsulta consultation request"),
    p("feedback", "/feedback", "chat", bi("Feedback", "Feedback"), bi("Compliments, concerns and suggestions", "Papuri, reklamo at mungkahi"),
      "feedback reklamo complaint papuri compliment suggestion mungkahi"),
  ];
  // Patient-guide sections that exist in the data (HMO and billing, visiting hours, ...).
  for (const g of db.guide) {
    pages.push(
      p(`guide-${g.slug}`, `/patient-guide#${g.slug}`, g.icon || "clipboard", bi(g.title, GUIDE_FIL[g.slug]),
        bi(`Patient guide · ${g.intro}`, `Gabay ng pasyente · ${g.intro}`), `${g.title} ${GUIDE_FIL[g.slug] ?? ""} ${GUIDE_WORDS[g.slug] ?? ""} ${g.steps.map((s) => s.title).join(" ")}`),
    );
  }
  return pages;
}

/** Builds the full index from the current data. Cheap enough to run per request. */
export function buildSearchIndex(db: Db = readDb()): SearchEntry[] {
  const entries: SearchEntry[] = staticPages(db);
  const deptName = new Map(db.departments.map((d) => [d.id, d] as const));

  for (const d of db.doctors) {
    const dep = deptName.get(d.departmentId);
    const conds = (d.conditionSlugs ?? []).map((s) => conditions.find((c) => c.slug === s)).filter(Boolean);
    entries.push({
      id: d.id,
      type: "doctor",
      href: `/doctors/${doctorSlug(d)}`,
      icon: "stethoscope",
      image: doctorPhoto(d),
      title: bi(d.name),
      sample: d.sample,
      subtitle: bi(
        unique([d.specialty, dep?.name]).join(" · "),
        unique([d.specialtyFil || d.specialty, dep ? DEPT_FIL[dep.slug] ?? dep.name : ""]).join(" · "),
      ),
      keywords: [
        "doctor doktor dr",
        d.specialty, d.specialtyFil, d.title, d.titleFil, d.credentials,
        dep?.name, dep ? DEPT_FIL[dep.slug] : "", dep ? DEPT_WORDS[dep.slug] : "",
        ...(d.expertise ?? []), ...(d.expertiseFil ?? []),
        ...(d.languages ?? []).flatMap((l) => [l, LANGUAGE_FIL[l]]),
        ...conds.flatMap((c) => [c!.name.en, c!.name.fil]),
      ].filter(Boolean).join(" "),
    });
  }

  for (const d of db.departments) {
    entries.push({
      id: d.id,
      type: "department",
      href: `/departments#${d.slug}`,
      icon: d.icon || "users",
      title: bi(d.name, DEPT_FIL[d.slug]),
      subtitle: bi(d.summary),
      keywords: [d.name, DEPT_FIL[d.slug], DEPT_WORDS[d.slug], ...d.covers, "department departamento"].filter(Boolean).join(" "),
    });
  }

  for (const s of db.services) {
    entries.push({
      id: s.id,
      type: "service",
      href: `/services#${s.slug}`,
      icon: s.icon || "stethoscope",
      title: bi(s.name, SERVICE_FIL[s.slug]),
      subtitle: bi(s.summary),
      keywords: [s.name, SERVICE_FIL[s.slug], SERVICE_WORDS[s.slug], ...s.details, "service serbisyo"].filter(Boolean).join(" "),
    });
  }

  for (const c of conditions) {
    entries.push({
      id: `cond-${c.slug}`,
      type: "condition",
      href: `/conditions/${c.slug}`,
      icon: "heart",
      title: c.name,
      subtitle: bi(c.category, CONDITION_CATEGORY_FIL[c.category]),
      keywords: [
        "sakit condition",
        c.name.en, c.name.fil,
        ...(c.aka?.en ?? []), ...(c.aka?.fil ?? []),
        c.category, CONDITION_CATEGORY_FIL[c.category],
        ...c.specialties,
        ...c.symptoms.en, ...c.symptoms.fil,
      ].join(" "),
    });
  }

  for (const n of db.news) {
    if (n.status !== "published") continue;
    entries.push({
      id: n.id,
      type: "news",
      href: `/news/${n.slug}`,
      icon: "info",
      sample: n.sample,
      title: bi(n.title, n.titleFil),
      // Same date format as the rest of the site (Asia/Manila), not the raw ISO date. Posts copied
      // from Facebook carry no copied date, so they say "Facebook" instead of an invented one.
      subtitle:
        n.source === "facebook"
          ? bi(`${n.category} · Facebook`, `${NEWS_CAT_FIL[n.category] ?? n.category} · Facebook`)
          : bi(`${n.category} · ${formatDate(n.date)}`, `${NEWS_CAT_FIL[n.category] ?? n.category} · ${formatDate(n.date, undefined, "fil-PH")}`),
      keywords: [n.title, n.titleFil, n.category, NEWS_CAT_FIL[n.category], n.excerpt, "news balita"].filter(Boolean).join(" "),
    });
  }

  for (const j of db.jobs) {
    if (!j.open) continue;
    entries.push({
      id: j.id,
      type: "job",
      href: `/careers/${jobSlug(j)}`,
      icon: "briefcase",
      sample: j.sample,
      title: bi(j.title, j.titleFil),
      subtitle: bi(`${j.department} · ${j.type}`, `${j.department} · ${j.type}`),
      keywords: [j.title, j.titleFil, j.department, j.type, j.summary, "job trabaho career hiring bakante"].filter(Boolean).join(" "),
    });
  }

  return entries;
}

// ---------------------------------------------------------------- scoring

/** Lowercase, strip accents (ñ -> n), keep letters and digits only. */
export function normalize(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Words that carry no meaning on their own (English and Filipino). */
const STOP = new Set([
  "a", "an", "the", "of", "and", "or", "for", "in", "on", "to", "at", "is", "my", "with", "about", "what", "how",
  "ang", "ng", "nang", "sa", "mga", "at", "na", "ay", "si", "ni", "kay", "ko", "po", "ano", "paano", "saan",
]);

/** Common Filipino spellings people type (o/u and e/i swap, k/c). Expands a token to its variants. */
function variants(token: string): string[] {
  const out = new Set([token]);
  if (token.includes("c")) out.add(token.replace(/c/g, "k"));
  if (token.includes("k")) out.add(token.replace(/k/g, "c"));
  if (token.endsWith("o")) out.add(`${token.slice(0, -1)}u`);
  if (token.endsWith("u")) out.add(`${token.slice(0, -1)}o`);
  return [...out];
}

type Prepared = { entry: SearchEntry; titleWords: string[]; titleText: string; keyWords: string[]; keyText: string };

function prepare(entry: SearchEntry): Prepared {
  const titleText = normalize(`${entry.title.en} ${entry.title.fil}`);
  const keyText = normalize(`${entry.subtitle.en} ${entry.subtitle.fil} ${entry.keywords}`);
  return { entry, titleText, titleWords: titleText.split(" "), keyText, keyWords: keyText.split(" ") };
}

function tokenScore(p: Prepared, token: string): number {
  let best = 0;
  for (const v of variants(token)) {
    if (p.titleWords.includes(v)) best = Math.max(best, 10);
    else if (p.titleWords.some((w) => w.startsWith(v))) best = Math.max(best, 7);
    else if (v.length >= 3 && p.titleText.includes(v)) best = Math.max(best, 4);
    if (best >= 10) break;
    if (p.keyWords.includes(v)) best = Math.max(best, 5);
    else if (p.keyWords.some((w) => w.startsWith(v))) best = Math.max(best, 3.5);
    else if (v.length >= 4 && p.keyText.includes(v)) best = Math.max(best, 1.5);
  }
  return best;
}

/** Scores every entry; all meaningful words must match (falls back to "any word" when nothing does). */
export function searchEntries(entries: SearchEntry[], q: string): { entry: SearchEntry; score: number }[] {
  return searchPrepared(entries.map(prepare), q);
}

/**
 * The prepared index, cached in module scope until the site document changes (siteRevision),
 * so page renders and search keystrokes no longer rebuild and re-normalize it every time.
 */
let cached: { rev: string; entries: SearchEntry[]; prepared: Prepared[] } | null = null;
function liveIndex(db?: Db) {
  const rev = siteRevision();
  if (cached?.rev !== rev) {
    const entries = buildSearchIndex(db ?? readDb());
    cached = { rev, entries, prepared: entries.map(prepare) };
  }
  return cached;
}

function searchPrepared(prepared: Prepared[], q: string): { entry: SearchEntry; score: number }[] {
  const phrase = normalize(q);
  if (!phrase) return [];
  const all = phrase.split(" ");
  const tokens = all.filter((t) => !STOP.has(t));
  const words = tokens.length ? tokens : all;

  const run = (requireAll: boolean) => {
    const hits: { entry: SearchEntry; score: number }[] = [];
    for (const p of prepared) {
      let score = 0;
      let matched = 0;
      for (const t of words) {
        const s = tokenScore(p, t);
        if (s > 0) matched++;
        score += s;
      }
      if (matched === 0 || (requireAll && matched < words.length)) continue;
      if (words.length > 1 && p.titleText.includes(phrase)) score += 8;
      if (p.titleText.startsWith(phrase) || normalize(p.entry.title.fil).startsWith(phrase)) score += 4;
      if (p.entry.type === "page") score += 0.5; // pages win ties: they are the broadest answer
      hits.push({ entry: p.entry, score: score / (requireAll ? 1 : 2) });
    }
    return hits;
  };

  let hits = run(true);
  if (!hits.length && words.length > 1) hits = run(false);
  return hits.sort((a, b) => b.score - a.score || a.entry.title.en.localeCompare(b.entry.title.en));
}

/** Ids of the "Popular" suggestions shown before anything is typed (skipped if missing). */
const POPULAR_IDS = ["svc-er", "page-doctors", "cond-dengue", "page-guide-hmo", "page-guide-visiting-hours", "page-conditions"];
/** Short labels for the popular chips (the page title can be longer). */
const POPULAR_LABEL: Record<string, Bilingual> = {
  "svc-er": { en: "Emergency room", fil: "Emergency room" },
  "page-doctors": { en: "Find a doctor", fil: "Maghanap ng doktor" },
  "page-guide-hmo": { en: "HMO", fil: "HMO" },
  "page-guide-visiting-hours": { en: "Visiting hours", fil: "Oras ng dalaw" },
};

/** Popular suggestions, localized; only entries that exist in the current data. */
export function popularSearches(lang: Lang, db?: Db): SearchResult[] {
  const index = liveIndex(db).entries;
  return POPULAR_IDS.flatMap((id) => {
    const e = index.find((x) => x.id === id);
    if (!e) return [];
    return [{ id: e.id, type: e.type, title: (POPULAR_LABEL[id] ?? e.title)[lang], subtitle: e.subtitle[lang], href: e.href, icon: e.icon }];
  });
}

/** Search the live data and return localized results grouped by type (best group first). */
export function searchSite(q: string, lang: Lang, opts: { limit?: number; perGroup?: number } = {}): SearchResponse {
  const limit = opts.limit ?? 12;
  const perGroup = opts.perGroup ?? 5;
  const query = q.trim().slice(0, 100);
  const hits = searchPrepared(liveIndex().prepared, query);

  const byType = new Map<SearchType, { best: number; results: SearchResult[] }>();
  let total = 0;
  for (const { entry, score } of hits) {
    if (total >= limit) break;
    const g = byType.get(entry.type) ?? { best: score, results: [] };
    if (g.results.length >= perGroup) continue;
    g.results.push({ id: entry.id, type: entry.type, title: entry.title[lang], subtitle: entry.subtitle[lang], href: entry.href, icon: entry.icon, image: entry.image, sample: entry.sample });
    byType.set(entry.type, g);
    total++;
  }

  const groups: SearchGroup[] = [...byType.entries()]
    .sort((a, b) => b[1].best - a[1].best || TYPE_ORDER.indexOf(a[0]) - TYPE_ORDER.indexOf(b[0]))
    .map(([type, g]) => {
      const note = g.results.some((r) => r.sample) ? SAMPLE_NOTES[type]?.[lang] : undefined;
      return note ? { type, label: SEARCH_TYPE_LABELS[type][lang], results: g.results, note } : { type, label: SEARCH_TYPE_LABELS[type][lang], results: g.results };
    });

  return { q: query, lang, total, groups };
}
