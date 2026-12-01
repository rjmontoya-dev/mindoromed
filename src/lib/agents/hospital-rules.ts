// Rule-based engine for the five hospital-side agents. Runs when no ANTHROPIC_API_KEY is set and
// as the safety net when a Claude call fails. The money checks (charges, claims, close-out) are always
// computed here, in code; Claude only words the explanation.

import { METHOD_LABEL, peso } from "../hospital/billing";
import type { MedGiven, Order } from "../hospital/clinical-types";
import type { Charge, Patient, Payment, PaymentMethod, Soa } from "../hospital/types";
import type {
  ChargeCheck, ChargeFinding, ClaimField, ClaimPrep, CloseOut, DischargeDraft, DuplicateHit, RegistrationFields, RegistrationResult,
} from "./hospital-types";
import type { Lang } from "./types";

/* ================================================================== */
/* Registration helper                                                  */
/* ================================================================== */

const MONTHS: Record<string, number> = {
  jan: 1, january: 1, enero: 1, feb: 2, february: 2, pebrero: 2, mar: 3, march: 3, marso: 3, apr: 4, april: 4, abril: 4, may: 5, mayo: 5,
  jun: 6, june: 6, hunyo: 6, jul: 7, july: 7, hulyo: 7, aug: 8, august: 8, agosto: 8, sep: 9, sept: 9, september: 9, setyembre: 9,
  oct: 10, october: 10, oktubre: 10, nov: 11, november: 11, nobyembre: 11, dec: 12, december: 12, disyembre: 12,
};

const pad2 = (n: number) => String(n).padStart(2, "0");

/** Reads the date formats printed on Philippine IDs. Returns YYYY-MM-DD or "". */
export function parseDate(raw: string): string {
  const s = raw.trim().toLowerCase().replace(/\s+/g, " ");
  let y = 0, m = 0, d = 0;
  let r: RegExpMatchArray | null;
  if ((r = s.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/))) [y, m, d] = [Number(r[1]), Number(r[2]), Number(r[3])];
  else if ((r = s.match(/(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/))) [m, d, y] = [Number(r[1]), Number(r[2]), Number(r[3])]; // MM/DD/YYYY, as on most PH IDs
  else if ((r = s.match(/([a-z]+)\.? (\d{1,2}),? (\d{4})/)) && MONTHS[r[1]]) [m, d, y] = [MONTHS[r[1]], Number(r[2]), Number(r[3])];
  else if ((r = s.match(/(\d{1,2}) ([a-z]+)\.?,? (\d{4})/)) && MONTHS[r[2]]) [d, m, y] = [Number(r[1]), MONTHS[r[2]], Number(r[3])];
  if (!y || m < 1 || m > 12 || d < 1 || d > 31) return "";
  const iso = `${y}-${pad2(m)}-${pad2(d)}`;
  const t = Date.parse(iso);
  if (Number.isNaN(t) || iso > new Date().toISOString().slice(0, 10) || y < 1900) return "";
  return iso;
}

const titleCase = (s: string) =>
  s
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()
    .replace(/(^|[\s\-'.])([a-zñ])/g, (_, a: string, b: string) => a + b.toUpperCase())
    .replace(/\bDe La\b/g, "dela")
    .replace(/^dela\b/, "Dela")
    .replace(/\b(Ii|Iii|Iv|Vi|Vii|Viii|Ix|Xi|Xii)\b/g, (r) => r.toUpperCase());

type Label = { key: keyof RegistrationFields | "sexWord" | "idNo"; re: RegExp };

// Order matters: "Gitnang Apelyido / Middle Name" must be read before "Apelyido / Last Name".
const LABELS: Label[] = [
  { key: "middleName", re: /(?:middle\s*name|gitnang\s*apelyido)/i },
  { key: "lastName", re: /(?:last\s*name|surname|apelyido)/i },
  { key: "firstName", re: /(?:given\s*names?|first\s*name|mga\s*pangalan|pangalan)/i },
  { key: "birthDate", re: /(?:date\s*of\s*birth|birth\s*date|birthday|petsa\s*ng\s*kapanganakan|\bdob\b)/i },
  { key: "sexWord", re: /(?:\bsex\b|kasarian)/i },
  { key: "address", re: /(?:address|tirahan)/i },
  { key: "civilStatus", re: /(?:civil\s*status|katayuang\s*sibil)/i },
  { key: "idNo", re: /(?:osca\s*id(?:\s*(?:no\.?|number))?|id\s*no\.?|id\s*number|control\s*no\.?)/i },
];

/** Pulls name, birth date, sex and address out of text typed or pasted from an ID card. */
export function parseIdText(raw: string): { fields: RegistrationFields; idType: string; notes: string[] } {
  const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const found: Record<string, string> = {};
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const label = LABELS.find((l) => l.re.test(line));
    if (!label || found[label.key]) continue;
    // Value after the label on the same line ("Last Name: DELA CRUZ"), or on the next line (card layout).
    const m = line.match(label.re)!;
    let sameLine = line.slice((m.index ?? 0) + m[0].length).replace(/^[\s:\-–/]+/, "");
    // Bilingual labels ("Apelyido/Last Name"): drop the second half of the label too.
    if (LABELS.some((l) => l.re.test(sameLine))) sameLine = sameLine.replace(/^.*?(?:names?|birth|sex|address|status|no\.?|number)\b[\s:\-–]*/i, "");
    const next = lines[i + 1];
    const value = sameLine || (next && !LABELS.some((l) => l.re.test(next)) ? next : "");
    if (value) found[label.key] = value;
  }
  // "DELA CRUZ, ROSARIO M." on one line, with no labels.
  if (!found.lastName && !found.firstName) {
    const nameLine = lines.find((l) => /^[A-Za-zÑñ .'\-]+,\s*[A-Za-zÑñ .'\-]+$/.test(l));
    if (nameLine) {
      const [last, rest] = nameLine.split(",").map((x) => x.trim());
      const parts = rest.split(/\s+/);
      const mid = parts.length > 1 && /^[A-Za-z]\.?$/.test(parts[parts.length - 1]) ? parts.pop()! : "";
      found.lastName = last;
      found.firstName = parts.join(" ");
      if (mid) found.middleInitial = mid.replace(".", "");
    }
  }
  if (!found.birthDate) {
    const dateLine = lines.find((l) => parseDate(l));
    if (dateLine) found.birthDate = dateLine;
  }

  const fields: RegistrationFields = {};
  const notes: string[] = [];
  if (found.lastName) fields.lastName = titleCase(found.lastName);
  if (found.firstName) fields.firstName = titleCase(found.firstName);
  if (found.middleName) fields.middleName = titleCase(found.middleName);
  else if (found.middleInitial) notes.push(`Only the middle initial "${found.middleInitial.toUpperCase()}" is on the ID. Ask for the full middle name.`);
  if (found.birthDate) {
    const iso = parseDate(found.birthDate);
    if (iso) fields.birthDate = iso;
    else notes.push(`Could not read the birth date "${found.birthDate}". Type it in.`);
  }
  const sex = (found.sexWord ?? lines.find((l) => /^(m|f|male|female|lalaki|babae)$/i.test(l)) ?? "").toLowerCase();
  if (/^(f|female|babae)/.test(sex)) fields.sex = "F";
  else if (/^(m|male|lalaki)/.test(sex)) fields.sex = "M";
  if (found.address) fields.address = titleCase(found.address).slice(0, 200);
  if (found.civilStatus) fields.civilStatus = titleCase(found.civilStatus).slice(0, 20);

  const all = raw.toLowerCase();
  let idType = "";
  if (/senior\s*citizen|\bosca\b/.test(all)) {
    idType = "Senior citizen ID";
    if (found.idNo) fields.seniorId = found.idNo.replace(/[^A-Za-z0-9\-]/g, "").slice(0, 40);
    else notes.push("This looks like a senior citizen ID. Enter the ID number for the 20% discount.");
  } else if (/\bpwd\b|person with disability|persons with disability/.test(all)) {
    idType = "PWD ID";
    if (found.idNo) fields.pwdId = found.idNo.replace(/[^A-Za-z0-9\-]/g, "").slice(0, 40);
    else notes.push("This looks like a PWD ID. Enter the ID number for the 20% discount.");
  } else if (/philsys|pambansang pagkakakilanlan|national id/.test(all)) idType = "National ID (PhilSys)";
  else if (/driver'?s? license|land transportation/.test(all)) idType = "Driver's license";
  else if (/umid|social security|\bsss\b|\bgsis\b/.test(all)) idType = "UMID";
  else if (/postal/.test(all)) idType = "Postal ID";
  if (idType && !/senior|pwd/i.test(idType)) notes.push("The ID card number itself is not saved. Only the details needed for the patient record are copied.");
  return { fields, idType, notes };
}

/** Edit distance, for names typed slightly differently (Dela Cruz / Delacruz / Dela Crus). */
function distance(a: string, b: string) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z]/g, "");
const near = (a: string, b: string) => !!a && !!b && (a === b || distance(a, b) <= (Math.min(a.length, b.length) > 5 ? 2 : 1) || a.startsWith(b) || b.startsWith(a));

export type PatientLite = Pick<Patient, "id" | "hospitalNo" | "lastName" | "firstName" | "middleName" | "birthDate" | "phone">;

/** Possible existing records for the same person. Stricter than the exact check done on save. */
export function findLikelyDuplicates(f: { lastName?: string; firstName?: string; birthDate?: string; phone?: string }, patients: PatientLite[]): DuplicateHit[] {
  const ln = norm(f.lastName ?? "");
  const fn = norm(f.firstName ?? "");
  const phone = (f.phone ?? "").replace(/\D/g, "").slice(-10);
  if (!ln && !fn && !phone) return [];
  const hits: DuplicateHit[] = [];
  for (const p of patients) {
    const pl = norm(p.lastName);
    const pf = norm(p.firstName);
    const sameDob = !!f.birthDate && p.birthDate === f.birthDate;
    const lastNear = near(ln, pl);
    const firstNear = near(fn, pf) || (!!fn && !!pf && (pf.startsWith(fn.slice(0, 4)) || fn.startsWith(pf.slice(0, 4))));
    const base = { id: p.id, hospitalNo: p.hospitalNo, name: `${p.lastName}, ${p.firstName}${p.middleName ? ` ${p.middleName.charAt(0)}.` : ""}`, birthDate: p.birthDate, phone: p.phone };
    if (sameDob && (lastNear || firstNear) && (ln || fn)) {
      hits.push({ ...base, level: "likely", reason: `Same birth date and ${lastNear && firstNear ? "a near-identical name" : lastNear ? "a similar last name" : "a similar first name"}.` });
    } else if (lastNear && firstNear && ln && fn) {
      hits.push({ ...base, level: "possible", reason: f.birthDate && p.birthDate ? `Same name, different birth date (${p.birthDate}).` : "Same name." });
    } else if (phone.length >= 7 && p.phone.replace(/\D/g, "").slice(-10) === phone) {
      hits.push({ ...base, level: "possible", reason: "Same phone number." });
    }
  }
  return hits.sort((a, b) => (a.level === b.level ? 0 : a.level === "likely" ? -1 : 1)).slice(0, 5);
}

const REQUIRED: [keyof RegistrationFields, string][] = [["lastName", "Last name"], ["firstName", "First name"], ["birthDate", "Birth date"], ["sex", "Sex"], ["address", "Address"]];

export function missingFields(fields: RegistrationFields) {
  return REQUIRED.filter(([k]) => !fields[k]).map(([, label]) => label);
}

export function rulesRegistration(idText: string, patients: PatientLite[], hadImage: boolean): RegistrationResult {
  const { fields, idType, notes } = parseIdText(idText);
  if (hadImage && !idText.trim()) notes.unshift("Reading a photo needs the Claude engine, which is not switched on. Type or paste the details printed on the ID below.");
  return { fields, idType, missing: missingFields(fields), notes, duplicates: findLikelyDuplicates(fields, patients), engine: "rules" };
}

/* ================================================================== */
/* Discharge packet                                                     */
/* ================================================================== */

export type DischargeCtx = {
  lang: Lang;
  patientFirstName: string;
  age: string;
  sex: "F" | "M";
  allergies: string;
  admittedAt: string;
  today: string;
  chiefComplaint: string;
  diagnosis: string;
  condition: string;
  orderNotes: string;
  attending: { name: string; specialty: string; room: string; nextClinic: string; nextClinicLabel: string };
  lastVitals: string;
  labs: { test: string; flags: { label: string; flag: "H" | "L" }[]; text: string }[];
  meds: { drug: string; route: string; dose: string; times: number }[];
  notes: string[];
};

const ORAL = /tablet|tab\b|capsule|syrup|oral|\bpo\b|sachet|ors\b|oral rehydration/i;

function longDate(iso: string, lang: Lang) {
  if (!iso) return "";
  return new Intl.DateTimeFormat(lang === "fil" ? "fil-PH" : "en-PH", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "Asia/Manila" }).format(new Date(`${iso}T09:00:00+08:00`));
}

function warningSignsFor(diagnosis: string, fil: boolean): string[] {
  const d = diagnosis.toLowerCase();
  const out = fil
    ? ["Hirap sa paghinga o paninikip ng dibdib", "Lagnat na 38.5°C pataas na hindi bumababa sa gamot", "Pagkahilo, pagkahimatay o pagkalito", "Pagsusuka na hindi tumitigil o hindi makakain o makainom"]
    : ["Difficulty breathing or chest tightness", "Fever of 38.5°C or higher that does not go down with medicine", "Dizziness, fainting or confusion", "Vomiting that does not stop, or unable to eat or drink"];
  if (/dengue/.test(d)) out.push(fil ? "Pagdurugo ng gilagid o ilong, pasa, o maitim na dumi; matinding sakit ng tiyan" : "Bleeding gums or nose, bruises, or black stools; severe stomach pain");
  if (/pneumonia|copd|asthma/.test(d)) out.push(fil ? "Paglala ng ubo, o pangingitim ng labi o kuko" : "Worsening cough, or bluish lips or nails");
  if (/wound|cellulitis|fracture|post|after/.test(d)) out.push(fil ? "Pamumula, pamamaga, nana o lumalalang sakit sa sugat" : "Redness, swelling, pus or worsening pain at the wound");
  if (/gastroenteritis|diarrh/.test(d)) out.push(fil ? "Kaunting ihi, tuyong bibig o labis na panghihina" : "Very little urine, dry mouth or unusual weakness");
  return out.slice(0, 6);
}

const CBC_FIL: Record<string, string> = {
  Hemoglobin: "hemoglobin", Hematocrit: "hematocrit", "Red blood cells": "pulang selula ng dugo", "White blood cells": "puting selula ng dugo",
  Neutrophils: "neutrophils", Lymphocytes: "lymphocytes", Monocytes: "monocytes", Eosinophils: "eosinophils", Basophils: "basophils", Platelets: "platelets",
};
const CONDITION_FIL: Record<string, string> = { Improved: "bumuti", Recovered: "gumaling", Unchanged: "walang pagbabago", "Against medical advice": "umuwi nang labag sa payo ng doktor" };

/** "38 y" / "7 mo" / "12 d" in Filipino. */
const ageFil = (a: string) => a.replace(/ y$/, " taong gulang").replace(/ mo$/, " buwang gulang").replace(/ d$/, " araw na gulang");

export function rulesDischarge(c: DischargeCtx): DischargeDraft {
  const fil = c.lang === "fil";
  const labLine = c.labs.length
    ? c.labs
        .map((l) => {
          const flags = l.flags.map((f) => `${l.test === "Complete blood count" && fil ? (CBC_FIL[f.label] ?? f.label) : f.label} ${f.flag === "H" ? (fil ? "mataas" : "high") : fil ? "mababa" : "low"}`);
          return `${fil ? (l.test === "Complete blood count" ? "CBC" : l.test) : l.test}${flags.length ? ` (${flags.join(", ")})` : fil ? " (normal)" : " (within range)"}`;
        })
        .join("; ")
    : "";
  const inHospital = c.meds.map((m) => m.drug).filter((v, i, a) => a.indexOf(v) === i);
  const admitted = longDate(c.admittedAt.slice(0, 10), c.lang);
  const summary = fil
    ? [
        `Si ${c.patientFirstName} (${ageFil(c.age)}, ${c.sex === "F" ? "babae" : "lalaki"}) ay na-admit noong ${admitted}. Dahilan ng pagpunta: ${c.chiefComplaint || "karamdaman"}.`,
        `Diyagnosis: ${c.diagnosis || "ilalagay ng doktor"}.`,
        labLine ? `Mga laboratoryo: ${labLine}.` : "",
        inHospital.length ? `Mga gamot na ibinigay sa ospital: ${inHospital.join(", ")}.` : "",
        `Kalagayan sa paglabas: ${CONDITION_FIL[c.condition] ?? (c.condition || "ilalagay ng doktor")}.`,
        c.lastVitals ? `Huling vital signs: ${c.lastVitals}.` : "",
        c.orderNotes ? `Tala ng doktor: ${c.orderNotes}` : "",
      ]
    : [
        `${c.patientFirstName} (${c.age}, ${c.sex === "F" ? "female" : "male"}) was admitted on ${admitted} for ${c.chiefComplaint.toLowerCase() || "care"}.`,
        `Diagnosis: ${c.diagnosis || "to be completed by the doctor"}.`,
        labLine ? `Laboratory: ${labLine}.` : "",
        inHospital.length ? `Medicines given in the hospital: ${inHospital.join(", ")}.` : "",
        `Condition on discharge: ${c.condition || "to be completed by the doctor"}.`,
        c.lastVitals ? `Last vital signs: ${c.lastVitals}.` : "",
        c.orderNotes ? `Doctor's note: ${c.orderNotes}` : "",
      ];

  // Only oral medicines already given are carried over as a starting point; the doctor sets the take-home list.
  const homeMeds = c.meds
    .filter((m) => ORAL.test(m.drug) || ORAL.test(m.route))
    .map((m) => ({
      drug: m.drug,
      dose: m.dose,
      how: fil ? "Kumpirmahin ng doktor ang oras at dalas" : "Doctor to confirm how often",
      days: "",
    }));

  const instructions = fil
    ? [
        "Inumin ang mga gamot ayon sa nakasulat sa listahan.",
        c.allergies ? `Allergy: ${c.allergies}. Sabihin ito sa bawat doktor at botika.` : "",
        "Magpahinga at uminom ng sapat na tubig, maliban kung sinabi ng doktor na limitahan ito.",
        "Dalhin ang papel na ito at ang mga resulta ng laboratoryo sa follow-up.",
      ]
    : [
        "Take your medicines exactly as listed.",
        c.allergies ? `Allergy: ${c.allergies}. Tell every doctor and pharmacy.` : "",
        "Rest and drink enough fluids, unless your doctor told you to limit them.",
        "Bring this paper and your lab results to your follow-up visit.",
      ];

  return {
    lang: c.lang,
    summary: summary.filter(Boolean).join(" "),
    homeMeds,
    instructions: instructions.filter(Boolean),
    warningSigns: warningSignsFor(c.diagnosis, fil),
    followUpDate: c.attending.nextClinic,
    followUpWith: c.attending.name ? `${c.attending.name}${c.attending.room ? `, ${c.attending.room}` : ""}${c.attending.nextClinicLabel ? ` · ${c.attending.nextClinicLabel}` : ""}` : "",
    engine: "rules",
  };
}

/* ================================================================== */
/* Charge capture checker                                               */
/* ================================================================== */

export type ChargeCtx = {
  type: "ER" | "OPD" | "INPATIENT";
  cameThroughEr: boolean;
  attendingId: string;
  charges: Charge[];
  orders: Order[];
  meds: MedGiven[];
  roomDays: number;
  expectedRoomDays: number;
  hasBed: boolean;
  priceByCode: Map<string, { id: string; name: string; price: number }>;
};

const ONCE_PER_STAY = /^(ER-FEE|MISC-KIT|SUP-IVSET|PROC-OR|PROC-DR|OPD-CONSULT)$/;

export function computeChargeCheck(c: ChargeCtx): Omit<ChargeCheck, "summary" | "engine"> {
  const live = c.charges.filter((ch) => !ch.voided);
  const liveIds = new Set(live.map((ch) => ch.id));
  const findings: ChargeFinding[] = [];
  const codeOf = new Map([...c.priceByCode.entries()].map(([code, v]) => [v.id, code]));

  // 1. Lab tests the laboratory took a specimen for, with no charge (or the charge was removed).
  const labs = c.orders.filter((o) => o.kind === "lab");
  for (const o of labs) {
    if (o.status === "received" || o.status === "released") {
      const charged = (o.chargeId && liveIds.has(o.chargeId)) || live.some((ch) => ch.itemId === o.itemId && ch.category === "lab");
      if (!charged && o.itemId) findings.push({ kind: "missed", severity: "warn", text: `${o.details.test ?? o.testCode} was done (${o.orderNo}) but is not on the bill.`, itemId: o.itemId, qty: 1 });
    }
    if (o.status === "cancelled" && o.chargeId && liveIds.has(o.chargeId)) {
      findings.push({ kind: "duplicate", severity: "warn", text: `${o.details.test ?? o.testCode} was cancelled (${o.orderNo}) but is still charged.`, chargeId: o.chargeId });
    }
  }

  // 2. Medicines given on the ward whose charge is missing or removed.
  for (const m of c.meds) {
    if (!m.chargeId || !liveIds.has(m.chargeId)) findings.push({ kind: "missed", severity: "warn", text: `${m.qty} × ${m.drug} was given but its charge is missing.`, itemId: m.itemId, qty: m.qty });
  }

  // 3. The same item posted twice within 30 minutes, or a once-per-stay item posted more than once.
  const byItem = new Map<string, Charge[]>();
  for (const ch of live) if (ch.itemId) byItem.set(ch.itemId, [...(byItem.get(ch.itemId) ?? []), ch]);
  for (const [itemId, list] of byItem) {
    const sorted = [...list].sort((a, b) => a.chargedAt.localeCompare(b.chargedAt));
    const code = codeOf.get(itemId) ?? "";
    if (ONCE_PER_STAY.test(code) && sorted.length > 1) {
      for (const extra of sorted.slice(1)) findings.push({ kind: "duplicate", severity: "warn", text: `${extra.description} is charged ${sorted.length} times; it is normally charged once per stay.`, chargeId: extra.id });
      continue;
    }
    for (let i = 1; i < sorted.length; i++) {
      const a = sorted[i - 1];
      const b = sorted[i];
      const gap = new Date(b.chargedAt).getTime() - new Date(a.chargedAt).getTime();
      const fromOrderOrMed = c.orders.some((o) => o.chargeId === b.id) || c.meds.some((m) => m.chargeId === b.id);
      if (gap < 30 * 60_000 && a.qty === b.qty && !fromOrderOrMed) {
        findings.push({ kind: "duplicate", severity: "warn", text: `${b.description} was posted twice ${Math.max(1, Math.round(gap / 60_000))} min apart by ${b.chargedBy}. Check if it was given twice.`, chargeId: b.id });
      }
    }
  }

  // 4. Lab charges with no doctor order, on a visit that uses orders.
  if (labs.length) {
    const orderedItems = new Set(labs.filter((o) => o.status !== "cancelled").map((o) => o.itemId));
    for (const ch of live.filter((x) => x.category === "lab" && x.itemId && !orderedItems.has(x.itemId))) {
      findings.push({ kind: "check", severity: "info", text: `${ch.description} is charged but has no doctor order on this visit.`, chargeId: ch.id });
    }
  }

  // 5. Fees the visit normally carries.
  const erFee = c.priceByCode.get("ER-FEE");
  if ((c.type === "ER" || c.cameThroughEr) && erFee && !live.some((ch) => ch.itemId === erFee.id)) {
    findings.push({ kind: "missed", severity: "warn", text: "The patient came through the ER but the emergency room fee is not on the bill.", itemId: erFee.id, qty: 1 });
  }
  if (c.type === "INPATIENT" && c.attendingId && !live.some((ch) => ch.category === "pf")) {
    findings.push({ kind: "check", severity: "info", text: "No professional fee is posted for the attending doctor. Confirm with the doctor's secretary before the final bill." });
  }

  // 6. Room days: counted from the bed history, so they cannot be keyed in wrong; flag only a stay without a bed.
  if (c.type === "INPATIENT" && !c.hasBed) findings.push({ kind: "check", severity: "warn", text: "Admitted but no bed history, so no room and board is billed." });
  else if (c.type === "INPATIENT" && c.roomDays !== c.expectedRoomDays) {
    findings.push({ kind: "check", severity: "info", text: `Room and board shows ${c.roomDays} day(s); the stay so far counts ${c.expectedRoomDays}.` });
  }

  return {
    findings,
    checked: { orders: c.orders.length, labs: labs.length, meds: c.meds.length, roomDays: c.roomDays, charges: live.length },
  };
}

export function rulesChargeSummary(r: Omit<ChargeCheck, "summary" | "engine">): string {
  const missed = r.findings.filter((f) => f.kind === "missed").length;
  const dup = r.findings.filter((f) => f.kind === "duplicate").length;
  const check = r.findings.filter((f) => f.kind === "check").length;
  if (!r.findings.length) return `Checked ${r.checked.charges} charges against ${r.checked.orders} orders, ${r.checked.meds} medicines given and ${r.checked.roomDays} room day(s). Nothing missing or doubled.`;
  return [
    missed ? `${missed} item(s) look missing from the bill.` : "",
    dup ? `${dup} charge(s) look doubled or should be removed.` : "",
    check ? `${check} thing(s) to confirm.` : "",
    "Post or remove each one only after checking the chart.",
  ].filter(Boolean).join(" ");
}

/* ================================================================== */
/* PhilHealth and HMO claims prep                                       */
/* ================================================================== */

/** Suggested ICD-10 codes for diagnoses used in the demo. A claims coder always confirms the code. */
const ICD10: [RegExp, string, string][] = [
  [/pneumonia/i, "J18.9", "Pneumonia, unspecified organism"],
  [/dengue/i, "A90", "Dengue fever"],
  [/gastroenteritis/i, "A09", "Diarrhoea and gastroenteritis of presumed infectious origin"],
  [/urinary tract infection|\buti\b/i, "N39.0", "Urinary tract infection, site not specified"],
  [/appendic/i, "K35.8", "Acute appendicitis, other and unspecified"],
  [/typhoid/i, "A01.0", "Typhoid fever"],
  [/copd/i, "J44.1", "COPD with acute exacerbation"],
  [/asthma/i, "J45.9", "Asthma, unspecified"],
  [/ischemic stroke|ischaemic stroke/i, "I63.9", "Cerebral infarction, unspecified"],
  [/nstemi/i, "I21.4", "Acute subendocardial myocardial infarction"],
  [/heart failure/i, "I50.0", "Congestive heart failure"],
  [/kidney injury/i, "N17.9", "Acute kidney failure, unspecified"],
  [/cellulitis/i, "L03.1", "Cellulitis of other parts of limb"],
  [/distal radius/i, "S52.5", "Fracture of lower end of radius"],
  [/type 2 diabetes/i, "E11.9", "Type 2 diabetes mellitus without complications"],
  [/hypertensi/i, "I10", "Essential (primary) hypertension"],
];

/** SAMPLE amounts (pesos) for the demo only. They are not PhilHealth case rates. */
const SAMPLE_CASE_RATES: [RegExp, number][] = [
  [/pneumonia/i, 15000], [/dengue/i, 10000], [/gastroenteritis/i, 6000], [/urinary tract|\buti\b/i, 8000], [/appendic/i, 24000],
  [/typhoid/i, 9000], [/copd|asthma/i, 9000], [/stroke/i, 28000], [/nstemi|heart failure/i, 20000], [/kidney injury/i, 12000],
];

export type ClaimsCtx = {
  patientName: string;
  sex: "F" | "M";
  birthDate: string;
  hospitalNo: string;
  encNo: string;
  admittedAt: string | null;
  dischargeDate: string;
  /** True when the patient has left; otherwise dischargeDate is when the doctor wrote the discharge order. */
  discharged: boolean;
  diagnosis: string;
  doctorName: string;
  pin: string;
  memberType: "member" | "dependent" | "";
  memberName: string;
  packetSigned: boolean;
  labsPending: number;
  discountType: string;
  soa: Soa;
  philhealthApplied: number;
  hmoProvider: string;
  hmoMemberNo: string;
  hmoPendingOrApproved: number;
};

const day = (iso: string | null) => (iso ? new Intl.DateTimeFormat("en-PH", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Manila" }).format(new Date(iso)) : "");

export function computeClaims(c: ClaimsCtx): Omit<ClaimPrep, "engine"> {
  const code = ICD10.find(([re]) => re.test(c.diagnosis));
  const rate = SAMPLE_CASE_RATES.find(([re]) => re.test(c.diagnosis));
  const pinOk = /^\d{2}-?\d{9}-?\d$/.test(c.pin.trim());
  // In this demo the deduction covers hospital charges only; the doctors' professional-fee share is not modelled.
  const pfNet = c.soa.byCategory.find((x) => x.category === "pf")?.net ?? 0;
  const owedBeforePhic = Math.max(0, c.soa.netOfDiscount - pfNet - (c.soa.hmoCovered - c.philhealthApplied));
  const caseRate = rate ? rate[1] * 100 : 0;
  const deduction = c.philhealthApplied ? 0 : Math.min(caseRate, owedBeforePhic);

  const fields: ClaimField[] = [
    { label: "Patient", value: `${c.patientName} · ${c.sex} · born ${c.birthDate} · ${c.hospitalNo}`, ok: true },
    { label: "PhilHealth ID number (PIN)", value: c.pin || "Not given", ok: pinOk },
    { label: "Member or dependent", value: c.memberType ? (c.memberType === "member" ? "Patient is the member" : `Dependent of ${c.memberName || "member (name needed)"}`) : "Not given", ok: !!c.memberType && (c.memberType === "member" || !!c.memberName) },
    { label: "Admitted", value: day(c.admittedAt) || "Not admitted", ok: !!c.admittedAt },
    { label: c.discharged ? "Discharged" : "Discharge ordered", value: c.dischargeDate ? day(c.dischargeDate) : "No discharge order yet", ok: !!c.dischargeDate },
    { label: "Final diagnosis", value: c.diagnosis || "Missing", ok: !!c.diagnosis },
    { label: "ICD-10 (suggested)", value: code ? `${code[1]} · ${code[2]}` : "No suggestion; coder to assign", ok: !!code },
    { label: "Attending doctor", value: c.doctorName || "Missing", ok: !!c.doctorName },
    { label: "Visit", value: c.encNo, ok: true },
  ];

  const missingDocs: string[] = [];
  if (!pinOk) missingDocs.push("PhilHealth ID number (PIN) of the member, from the member's ID or Member Data Record");
  if (c.memberType === "dependent" && !c.memberName) missingDocs.push("Name of the PhilHealth member the patient is a dependent of");
  missingDocs.push("Claim Form 1 (member and patient information), signed by the member");
  missingDocs.push("Claim Signature Form, signed by the patient or representative");
  if (!c.packetSigned) missingDocs.push("Signed discharge summary from the doctor (needed for Claim Form 4, the clinical summary)");
  if (c.labsPending) missingDocs.push(`${c.labsPending} lab result(s) not yet released`);
  if (c.discountType === "senior") missingDocs.push("Photocopy of the senior citizen ID (for the 20% discount)");
  if (c.discountType === "pwd") missingDocs.push("Photocopy of the PWD ID (for the 20% discount)");
  if (c.hmoProvider) missingDocs.push(`${c.hmoProvider} member card and a valid ID, for the letter of authorization`);

  const notes: string[] = [];
  if (c.philhealthApplied) notes.push(`A PhilHealth deduction of ${peso(c.philhealthApplied)} is already on this bill.`);
  if (rate) notes.push("The case-rate amount here is a SAMPLE for the demo, not a PhilHealth rate. Use the rate in the current PhilHealth circular.");
  if (rate && caseRate > owedBeforePhic) notes.push(`The deduction is capped at the hospital charges (${peso(owedBeforePhic)}); professional fees are billed separately in this demo.`);
  else notes.push("No sample case rate matches this diagnosis. Enter the amount from the current PhilHealth circular.");
  notes.push("The ICD-10 code is a suggestion. The claims coder confirms it against the chart.");

  let hmo: ClaimPrep["hmo"] = null;
  if (c.hmoProvider) {
    const afterPhic = Math.max(0, c.soa.balance - deduction);
    const request = Math.max(0, afterPhic - c.hmoPendingOrApproved);
    hmo = {
      provider: c.hmoProvider,
      memberNo: c.hmoMemberNo,
      requestAmount: request,
      letter: [
        `To: ${c.hmoProvider}, Approvals Desk`,
        `Re: Request for a letter of authorization`,
        "",
        `Patient: ${c.patientName} (member no. ${c.hmoMemberNo || "to follow"})`,
        `Admitted: ${day(c.admittedAt) || "—"}${c.dischargeDate ? ` · Discharge: ${day(c.dischargeDate)}` : ""}`,
        `Diagnosis: ${c.diagnosis || "—"} · Attending: ${c.doctorName || "—"}`,
        `Hospital bill to date: ${peso(c.soa.netOfDiscount)}${deduction ? `, less PhilHealth ${peso(deduction)}` : ""}${c.hmoPendingOrApproved ? `, less earlier requests ${peso(c.hmoPendingOrApproved)}` : ""}`,
        `Amount requested: ${peso(request)}`,
        "",
        "Statement of account and the doctor's summary are attached. Please send the LOA number once approved.",
        "Billing and HMO Office, Mindoro Medical Center-Calapan",
      ].join("\n"),
    };
  }

  return {
    philhealth: {
      fields,
      icd10: code?.[1] ?? "",
      icd10Label: code?.[2] ?? "",
      caseRateAmount: caseRate,
      caseRateLabel: rate ? `Sample case rate for "${c.diagnosis}"` : "",
      deduction,
    },
    hmo,
    missingDocs,
    notes,
  };
}

/* ================================================================== */
/* Cashier close-out reconciler                                         */
/* ================================================================== */

export type CloseOutCtx = {
  cashier: string;
  startedAt: string;
  endedAt: string;
  /** This cashier's receipts in the shift. */
  payments: Payment[];
  /** Every receipt issued in the shift by anyone, to see gaps in the numbering. */
  allReceipts: Payment[];
  counted: Record<PaymentMethod, number>;
  /** Every receipt number ever issued: a number between two shift receipts is only "skipped" if it was never issued. */
  issued: Set<string>;
};

const receiptNum = (r: string) => Number(r.replace(/^.*-/, ""));

export function computeCloseOut(c: CloseOutCtx): Omit<CloseOut, "explanation" | "engine"> {
  const methods = Object.keys(METHOD_LABEL) as PaymentMethod[];
  const live = c.payments.filter((p) => !p.voided);
  const lines = methods.map((m) => {
    const expected = live.filter((p) => p.method === m).reduce((t, p) => t + p.amount, 0);
    const counted = c.counted[m] ?? 0;
    return { method: METHOD_LABEL[m], expected, counted, difference: counted - expected };
  });
  const sorted = [...c.allReceipts].sort((a, b) => receiptNum(a.receiptNo) - receiptNum(b.receiptNo));
  const gaps: string[] = [];
  for (let i = 1; i < sorted.length && gaps.length < 10; i++) {
    const a = receiptNum(sorted[i - 1].receiptNo);
    const b = receiptNum(sorted[i].receiptNo);
    const prefix = sorted[i].receiptNo.replace(/\d+$/, "");
    for (let n = a + 1; n < b && gaps.length < 10; n++) {
      const no = `${prefix}${String(n).padStart(6, "0")}`;
      if (!c.issued.has(no)) gaps.push(no);
    }
  }
  const mine = [...c.payments].sort((a, b) => receiptNum(a.receiptNo) - receiptNum(b.receiptNo));
  const voided = c.payments.filter((p) => p.voided).map((p) => p.receiptNo);
  const difference = lines.reduce((t, l) => t + l.difference, 0);

  const flags: CloseOut["flags"] = [];
  for (const l of lines) {
    if (l.difference > 0) flags.push({ level: "warn", text: `${l.method}: ${peso(l.difference)} over what the receipts show.` });
    if (l.difference < 0) flags.push({ level: "warn", text: `${l.method}: ${peso(-l.difference)} short of what the receipts show.` });
  }
  if (voided.length) flags.push({ level: "info", text: `${voided.length} receipt(s) cancelled this shift: ${voided.join(", ")}. Keep the cancelled originals for audit.` });
  if (gaps.length) flags.push({ level: "warn", text: `Receipt numbers skipped: ${gaps.join(", ")}. Find the booklet copies or note why.` });
  for (const p of live.filter((x) => x.method !== "cash" && !x.reference)) flags.push({ level: "warn", text: `${p.receiptNo} (${METHOD_LABEL[p.method]}) has no reference number.` });
  if (!flags.length) flags.push({ level: "info", text: "Counted amounts match the receipts. Nothing to explain." });

  return {
    cashier: c.cashier,
    startedAt: c.startedAt,
    endedAt: c.endedAt,
    lines,
    receipts: { first: mine[0]?.receiptNo ?? "", last: mine[mine.length - 1]?.receiptNo ?? "", count: mine.length, voided, gaps },
    difference,
    flags,
  };
}

export function rulesCloseOutExplanation(r: Omit<CloseOut, "explanation" | "engine">): string {
  const total = r.lines.reduce((t, l) => t + l.expected, 0);
  const head = `${r.receipts.count} receipt(s) this shift${r.receipts.first ? ` (${r.receipts.first} to ${r.receipts.last})` : ""}, ${peso(total)} expected in all.`;
  if (r.difference === 0 && !r.flags.some((f) => f.level === "warn")) return `${head} The count matches. Ready to hand over.`;
  const parts = [head];
  const cash = r.lines.find((l) => l.method === "Cash");
  if (cash && cash.difference < 0) parts.push(`The cash drawer is short by ${peso(-cash.difference)}. Recount the drawer, then check for change given twice or a payment keyed as cash that was paid by card or e-wallet.`);
  if (cash && cash.difference > 0) parts.push(`The cash drawer is over by ${peso(cash.difference)}. Check for a payment taken without a receipt, or change not given.`);
  for (const l of r.lines.filter((x) => x.method !== "Cash" && x.difference !== 0)) {
    parts.push(`${l.method} differs by ${peso(Math.abs(l.difference))}: compare the terminal or app settlement report with the receipts.`);
  }
  if (r.receipts.gaps.length) parts.push("Skipped receipt numbers must be accounted for before the shift is closed.");
  parts.push("Write what you found in the note and give it to the supervisor with the count.");
  return parts.join(" ");
}
