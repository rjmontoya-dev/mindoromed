// Rule-based engine. This is what runs when no ANTHROPIC_API_KEY is set, and it is
// also the safety net if a Claude call fails. It only ever answers from the site's own data.

import type { Day, Db, Doctor, Feedback, NewsCategory } from "../types";
import { DAY_LONG, occupancy, scheduleLines, STATUS_META, todayKey } from "../format";
import { doctorSlug } from "../doctors";
import { localLandmark } from "../landmark";
import type { ArticleDraft, ChatCard, ChatReply, Lang, OpsAnswer, OpsSummary, TriageResult } from "./types";

const has = (text: string, words: string[]) => words.some((w) => text.includes(w));

/* ------------------------------------------------------------------ */
/* Emergency detection (always runs first, with or without Claude)     */
/* ------------------------------------------------------------------ */

const EMERGENCY_WORDS = [
  "chest pain", "heart attack", "can't breathe", "cant breathe", "cannot breathe", "difficulty breathing", "hard to breathe",
  "not breathing", "unconscious", "passed out", "fainted", "seizure", "convulsion", "stroke", "bleeding a lot", "heavy bleeding",
  "severe bleeding", "overdose", "poison", "suicide", "kill myself", "choking", "had an accident", "car accident", "drowning", "severe burn",
  "hindi makahinga", "di makahinga", "hirap huminga", "nahihirapang huminga", "naninikip ang dibdib", "paninikip ng dibdib",
  "sakit sa dibdib", "masakit ang dibdib", "nahimatay", "walang malay", "kombulsyon", "kinukumbulsyon", "dinudugo", "nagdurugo",
  "aksidente", "nalason", "naaksidente", "inatake", "na-stroke", "nastroke", "magpakamatay", "nabulunan",
];

export function isEmergency(text: string) {
  return has(text.toLowerCase(), EMERGENCY_WORDS);
}

export function emergencyReply(db: Db, lang: Lang, engine: ChatReply["engine"] = "rules"): ChatReply {
  const er = db.settings.phones.find((p) => p.emergency) ?? db.settings.phones[0];
  return {
    emergency: true,
    engine,
    text:
      lang === "fil"
        ? "Mukhang emergency ito. Huwag nang maghintay: tumawag sa aming Emergency Room ngayon o pumunta agad sa pinakamalapit na ospital. Bukas ang aming ER 24 oras."
        : "This sounds like an emergency. Please don't wait: call our Emergency Room now or go to the nearest hospital right away. Our ER is open 24 hours.",
    cards: [
      { type: "call", label: lang === "fil" ? "Tawagan ang Emergency Room" : "Call the Emergency Room", display: er.display, tel: er.tel, emergency: true },
      { type: "link", label: lang === "fil" ? "Paano pumunta sa ospital" : "Directions to the hospital", href: "/contact" },
    ],
  };
}

/* ------------------------------------------------------------------ */
/* Front desk chat                                                     */
/* ------------------------------------------------------------------ */

const FIL_HINTS = [
  "po", "ano", "saan", "kailan", "paano", "magkano", "bukas", "doktor", "ba", "ang", "ng", "sa", "ako", "ko", "kayo", "namin",
  "pwede", "puwede", "salamat", "kumusta", "hindi", "anak", "mga", "may", "wala", "ngayon", "ninyo", "nyo", "siya", "tatay",
  "nanay", "lola", "lolo", "kami", "kasi", "lang", "naman", "yung", "iyong",
];
const FIL_EMERGENCY = EMERGENCY_WORDS.slice(EMERGENCY_WORDS.indexOf("hindi makahinga"));

export function guessLang(text: string, fallback: Lang): Lang {
  const lower = text.toLowerCase();
  const words = new Set(lower.split(/[^a-zñ-]+/));
  const score = FIL_HINTS.filter((w) => words.has(w)).length;
  if (score >= 2 || has(lower, FIL_EMERGENCY)) return "fil";
  return score === 0 && fallback === "fil" && /\b(the|is|are|what|where|when|how|do|you|my)\b/.test(lower) ? "en" : fallback;
}

const DAY_WORDS: [Day, string[]][] = [
  ["Mon", ["monday", "lunes"]], ["Tue", ["tuesday", "martes"]], ["Wed", ["wednesday", "miyerkules", "miyerkoles"]],
  ["Thu", ["thursday", "huwebes"]], ["Fri", ["friday", "biyernes"]], ["Sat", ["saturday", "sabado"]], ["Sun", ["sunday", "linggo"]],
];

function dayIn(text: string): Day | null {
  if (has(text, ["today", "ngayon"])) return todayKey();
  return DAY_WORDS.find(([, words]) => has(text, words))?.[0] ?? null;
}

const SPECIALTY_WORDS: { words: string[]; match: (d: Doctor) => boolean; label: string }[] = [
  { words: ["pedia", "child", "baby", "bata", "anak", "sanggol", "vaccine", "bakuna"], match: (d) => d.departmentId === "dep-ped", label: "Pediatrics" },
  { words: ["ob", "gyne", "pregnan", "buntis", "prenatal", "panganak", "women"], match: (d) => d.departmentId === "dep-ob", label: "Ob-Gyne" },
  { words: ["cardio", "heart", "puso", "ecg", "2d echo"], match: (d) => /cardio/i.test(d.specialty), label: "Cardiology" },
  { words: ["lung", "pulmo", "asthma", "hika", "baga", "ubo"], match: (d) => /pulmo/i.test(d.specialty), label: "Pulmonology" },
  { words: ["ortho", "bone", "fracture", "buto", "bali", "knee", "tuhod"], match: (d) => /ortho/i.test(d.specialty), label: "Orthopedics" },
  { words: ["surgery", "surgeon", "opera", "hernia", "gallbladder", "appendix"], match: (d) => d.departmentId === "dep-sur", label: "Surgery" },
  { words: ["internal", "diabetes", "hypertension", "high blood", "altapresyon", "adult"], match: (d) => d.departmentId === "dep-im", label: "Internal Medicine" },
  { words: ["x-ray", "xray", "ultrasound", "ct scan", "radiolog"], match: (d) => /radiolog/i.test(d.specialty), label: "Imaging" },
];

function doctorCard(d: Doctor): ChatCard {
  const line = scheduleLines(d.schedule).map((s) => `${s.days}, ${s.hours}`).join("; ");
  return { type: "doctor", id: d.id, href: `/doctors/${doctorSlug(d)}`, name: d.name, specialty: d.specialty, schedule: line, room: d.room };
}

function onToday(d: Doctor) {
  const today = todayKey();
  return d.schedule.some((s) => s.day === today);
}

const SUGGEST: Record<Lang, string[]> = {
  en: ["Is the ER open now?", "Find a pediatrician", "What HMOs do you accept?", "Visiting hours", "Request an appointment"],
  fil: ["Bukas ba ang ER ngayon?", "Maghanap ng pediatrician", "Anong HMO ang tinatanggap?", "Oras ng dalaw", "Magpa-appointment"],
};

export function rulesChat(db: Db, userText: string, langIn: Lang): ChatReply {
  const lang = guessLang(userText, langIn);
  const t = userText.toLowerCase();
  const fil = lang === "fil";
  const s = db.settings;
  const main = s.phones[0];
  const reply = (text: string, extra: Partial<ChatReply> = {}): ChatReply => ({ text, engine: "rules", suggestions: SUGGEST[lang].slice(0, 3), ...extra });

  if (isEmergency(t)) return emergencyReply(db, lang);

  // Named doctor
  const named = db.doctors.find((d) => {
    const last = d.name.split(" ").pop()!.toLowerCase();
    return last.length > 3 && t.includes(last);
  });
  if (named) {
    return reply(
      fil ? `Narito ang iskedyul ni ${named.name}. Mainam na tumawag muna para makumpirma.` : `Here is ${named.name}'s clinic schedule. It's best to call ahead to confirm.`,
      { cards: [doctorCard(named), { type: "link", label: fil ? "Magpa-appointment" : "Request an appointment", href: `/appointment?doctor=${named.id}` }] },
    );
  }

  // Appointment
  if (has(t, ["appointment", "book", "magpa-appointment", "magpa appointment", "magpacheck", "magpa-check", "pa-check", "pa check", "consult", "konsulta", "magpatingin"])) {
    return reply(
      fil
        ? "Pwede po kayong humiling ng appointment dito. Tatawagan kayo ng aming staff para kumpirmahin ang araw at oras."
        : "You can request an appointment here. Our staff will call you back to confirm the day and time.",
      { cards: [{ type: "link", label: fil ? "Buksan ang appointment form" : "Open the appointment form", href: "/appointment" }, { type: "call", label: fil ? "O tumawag" : "Or call us", display: main.display, tel: main.tel }] },
    );
  }

  // Doctors by specialty
  const spec = SPECIALTY_WORDS.find((x) => has(t, x.words));
  if (spec || has(t, ["doctor", "doktor", "specialist", "espesyalista", "clinic hours", "schedule ng", "iskedyul"])) {
    const day = dayIn(t);
    let list = spec ? db.doctors.filter(spec.match) : db.doctors.filter(day ? (d) => d.schedule.some((s) => s.day === day) : onToday);
    if (spec && day) {
      const onDay = list.filter((d) => d.schedule.some((s) => s.day === day));
      if (!onDay.length) {
        return reply(
          fil
            ? `Walang ${spec.label} clinic sa ${dayName(day, true)}. Narito ang kanilang mga araw:`
            : `No ${spec.label} clinic is scheduled on ${DAY_LONG[day]}. Here are their clinic days:`,
          { cards: [...list.slice(0, 4).map(doctorCard), { type: "link", label: fil ? "Tingnan lahat ng doktor" : "See all doctors", href: "/doctors" }] },
        );
      }
      list = onDay;
    }
    if (list.length) {
      const when = day ? (fil ? ` sa ${dayName(day, true)}` : ` on ${DAY_LONG[day]}`) : "";
      const intro = spec
        ? fil ? `Ito ang aming mga doktor sa ${spec.label}${when}:` : `These are our ${spec.label} doctors${when}:`
        : day ? (fil ? `Mga doktor na may clinic${when}:` : `Doctors with clinic hours${when}:`)
        : fil ? "Ito ang ilan sa mga doktor na may clinic ngayong araw:" : "Here are some doctors with clinic hours today:";
      return reply(intro, {
        cards: [...list.slice(0, 4).map(doctorCard), { type: "link", label: fil ? "Tingnan lahat ng doktor" : "See all doctors", href: "/doctors" }],
      });
    }
  }

  // HMO
  if (has(t, ["hmo", "philhealth", "pacific cross", "medocare", "medicard", "intellicare", "icare", "insular", "cocolife", "avega", "wellcare", "allianz", "maxicare", "philcare", "insurance", "health card", "loa", "letter of authorization"])) {
    const names = db.hmo.filter((h) => h.verified && !h.sample).map((h) => h.name).join(", ");
    return reply(
      fil
        ? `May sarili kaming HMO department. Nakalista ang MMCC sa mga provider na ito: ${names}. Dalhin ang inyong HMO card at isang valid ID. Para makasiguro sa inyong plan, tumawag sa ${main.display}.`
        : `We have a dedicated HMO department. MMCC is listed by these providers: ${names}. Bring your HMO card and one valid ID. To check your own plan, call ${main.display}.`,
      {
        cards: [
          { type: "link", label: fil ? "Mga tinatanggap na HMO" : "Accepted HMOs and PhilHealth", href: "/services#hmo-partners" },
          { type: "link", label: fil ? "Proseso ng HMO" : "How the HMO process works", href: "/patient-guide#hmo" },
        ],
      },
    );
  }

  // Visiting hours
  if (has(t, ["visit", "dalaw", "bisita", "watcher", "bantay"])) {
    return reply(
      fil ? `Oras ng dalaw: ${s.visitingHours} May hiwalay na oras para sa ICU at NICU.` : `Visiting hours: ${s.visitingHours} ICU and NICU have separate hours.`,
      { cards: [{ type: "link", label: fil ? "Buong gabay sa pagdalaw" : "Full visiting guide", href: "/patient-guide#visiting-hours" }] },
    );
  }

  // Location
  if (has(t, ["where", "saan", "address", "location", "direction", "paano pumunta", "map", "mapa", "landmark", "find you"])) {
    return reply(
      `${fil ? `Nasa ${s.address} kami.` : `We are at ${s.address}.`}${s.landmark ? ` ${localLandmark(s.landmark, fil).text.replace(/\.+$/, "")}.` : ""}`,
      { cards: [{ type: "link", label: fil ? "Buksan ang mapa" : "Open the map", href: "/contact" }] },
    );
  }

  // Hours / ER open
  if (has(t, ["open", "bukas", "hours", "oras", "24", "sarado", "closed", "er ", " er", "emergency room"])) {
    return reply(
      fil
        ? "Bukas ang aming Emergency Room, laboratoryo at botika 24 oras, araw-araw. Ang mga clinic ng doktor ay may kanya-kanyang iskedyul."
        : "Our Emergency Room, laboratory and pharmacy are open 24 hours, every day. Doctors' clinics follow their own schedules.",
      { cards: [{ type: "call", label: fil ? "Tawagan ang ER" : "Call the ER", display: main.display, tel: main.tel, emergency: true }, { type: "link", label: fil ? "Iskedyul ng mga doktor" : "Doctors' schedules", href: "/doctors" }] },
    );
  }

  // Admission / what to bring
  if (has(t, ["admit", "admission", "confine", "bring", "dalhin", "requirements", "kailangan"])) {
    return reply(
      fil
        ? "Sa admission, pumunta sa Admitting desk sa tabi ng main lobby. Dalhin ang valid ID, HMO card kung mayroon, at mga resulta ng laboratoryo o listahan ng gamot."
        : "For admission, go to the Admitting desk beside the main lobby. Bring a valid ID, your HMO card if you have one, and recent lab results or a list of your medicines.",
      { cards: [{ type: "link", label: fil ? "Gabay ng pasyente" : "Patient guide", href: "/patient-guide" }] },
    );
  }

  // Billing / prices
  if (has(t, ["bill", "bayad", "payment", "pay", "gcash", "magkano", "price", "rate", "presyo", "cost", "how much", "deposit", "discount"])) {
    return reply(
      fil
        ? `Tumatanggap ang cashier ng cash, card at e-wallet, at bukas ito 24 oras. Para sa presyo ng kuwarto o procedure, tumawag po sa ${main.display} dahil nag-iiba ito ayon sa kaso.`
        : `Our cashier takes cash, cards and e-wallets and is open 24 hours. For room or procedure rates, please call ${main.display}, since they depend on your case.`,
      { cards: [{ type: "link", label: fil ? "Billing at pagbabayad" : "Billing and payment", href: "/patient-guide#billing" }, { type: "call", label: fil ? "Tumawag para sa presyo" : "Call for rates", display: main.display, tel: main.tel }] },
    );
  }

  // Lab / results / packages
  if (has(t, ["lab", "result", "resulta", "test", "check-up", "checkup", "check up", "package", "x-ray", "ultrasound"])) {
    return reply(
      fil
        ? "Bukas ang laboratoryo at imaging 24 oras para sa emergency, at 6:00 AM hanggang 8:00 PM para sa outpatient. May mga check-up package din kami."
        : "Laboratory and imaging are open 24 hours for emergencies, and 6:00 AM to 8:00 PM for outpatients. We also offer check-up packages.",
      { cards: [{ type: "link", label: fil ? "Mga serbisyo at package" : "Services and packages", href: "/services" }] },
    );
  }

  // Careers
  if (has(t, ["job", "hiring", "apply", "career", "trabaho", "vacancy", "bakante"])) {
    const open = db.jobs.filter((j) => j.open).length;
    return reply(
      fil ? `May ${open} bukas na posisyon ngayon. Makikita ang detalye at paraan ng pag-apply dito:` : `We have ${open} open positions right now. Details and how to apply are here:`,
      { cards: [{ type: "link", label: fil ? "Mga bakanteng trabaho" : "Open positions", href: "/careers" }] },
    );
  }

  // Contact
  if (has(t, ["phone", "number", "contact", "call", "tawag", "email", "numero"])) {
    return reply(fil ? "Narito ang aming mga numero:" : "Here is how to reach us:", {
      cards: [...s.phones.map((p): ChatCard => ({ type: "call", label: p.label, display: p.display, tel: p.tel, emergency: p.emergency })), { type: "link", label: s.email, href: `mailto:${s.email}` }],
    });
  }

  // Feedback
  if (has(t, ["complain", "reklamo", "feedback", "concern", "suggest", "puna"])) {
    return reply(
      fil ? "Salamat sa pagsasabi. Mababasa ng aming pamunuan ang inyong mensahe dito:" : "Thank you for telling us. Our management reads every message sent here:",
      { cards: [{ type: "link", label: fil ? "Magpadala ng feedback" : "Send feedback", href: "/feedback" }] },
    );
  }

  // Symptoms / medical advice: never answered
  if (has(t, ["fever", "lagnat", "pain", "masakit", "sakit", "symptom", "sintomas", "medicine", "gamot", "dose", "dosage", "rashes", "cough", "sipon", "headache", "nahihilo", "dizzy", "vomit", "suka", "diarrhea", "pagtatae", "infection", "should i take", "is it normal"])) {
    return reply(
      fil
        ? "Hindi po ako makapagbigay ng medikal na payo o diagnosis. Pinakamainam na magpatingin sa doktor. Kung lumalala o nakakabahala, pumunta agad sa aming ER na bukas 24 oras."
        : "I can't give medical advice or a diagnosis. The safest step is to see a doctor. If it is getting worse or worries you, please come to our ER, which is open 24 hours.",
      { cards: [{ type: "link", label: fil ? "Maghanap ng doktor" : "Find a doctor", href: "/doctors" }, { type: "call", label: fil ? "Tawagan ang ER" : "Call the ER", display: main.display, tel: main.tel, emergency: true }] },
    );
  }

  // Greetings / thanks
  if (has(t, ["hello", "hi ", "hi!", "good morning", "good afternoon", "good evening", "kumusta", "kamusta", "magandang", "hey"]) || t.trim() === "hi") {
    return reply(
      fil
        ? "Magandang araw po! Ako ang MMCC assistant. Matutulungan ko kayo sa iskedyul ng doktor, HMO, oras ng dalaw, direksyon at appointment. Ano po ang kailangan ninyo?"
        : "Hello, and welcome to Mindoro Medical Center-Calapan. I can help with doctor schedules, HMO, visiting hours, directions and appointments. What do you need today?",
      { suggestions: SUGGEST[lang] },
    );
  }
  if (has(t, ["thank", "salamat", "thanks"])) {
    return reply(fil ? "Walang anuman po. Ingat kayo, at nandito lang kami 24 oras." : "You're welcome. Take care, and remember we are here 24 hours.");
  }

  // Could not answer: offer to pass the message to staff
  return reply(
    fil
      ? "Pasensya na, wala akong tiyak na sagot diyan. Gusto ba ninyong iwanan ang inyong mensahe para matawagan kayo ng aming staff?"
      : "I'm sorry, I don't have a sure answer for that. Would you like to leave a message so our staff can get back to you?",
    { handoff: true, cards: [{ type: "call", label: fil ? "O tumawag sa amin" : "Or call us", display: main.display, tel: main.tel }] },
  );
}

/* ------------------------------------------------------------------ */
/* Feedback agent                                                      */
/* ------------------------------------------------------------------ */

export function rulesTriage(fb: Feedback): TriageResult {
  const t = `${fb.message} ${fb.department}`.toLowerCase();
  let topic = "Other";
  if (has(t, ["wait", "hour", "queue", "pila", "tagal", "late", "delay", "antay"])) topic = "Waiting time";
  else if (has(t, ["bill", "hmo", "payment", "charge", "bayad", "cashier", "discharge", "refund"])) topic = "Billing & HMO";
  else if (has(t, ["nurse", "doctor", "staff", "guard", "rude", "kind", "bastos", "mabait", "attitude"])) topic = "Staff";
  else if (has(t, ["clean", "dirty", "parking", "aircon", "comfort room", "cr ", "toilet", "sign", "light", "room", "facility", "elevator"])) topic = "Facilities";
  else if (has(t, ["treatment", "diagnos", "medicine", "surgery", "result", "lab", "care"])) topic = "Clinical care";

  const clinicalRisk = has(t, ["chest pain", "bleeding", "wrong medicine", "wrong dose", "fell", "injur", "infection", "allerg", "nobody came", "no one came", "neglect", "unsafe"]);
  let urgency: TriageResult["urgency"] = "low";
  if (fb.type === "Concern" || fb.rating <= 3) urgency = "medium";
  if (clinicalRisk || fb.rating <= 1 || has(t, ["lawyer", "demand", "report to doh", "media", "viral"])) urgency = "high";
  if (fb.type === "Compliment") urgency = "low";

  const first = fb.name && fb.name !== "Anonymous" ? fb.name.split(" ")[0] : "";
  const hello = first ? `Dear ${first},` : "Good day,";
  let body: string;
  if (fb.type === "Compliment") {
    body = "Thank you for taking the time to write to us. Your kind words mean a great deal, and we will share them with the team who cared for you.";
  } else if (fb.type === "Suggestion") {
    body = "Thank you for your suggestion. We have passed it to the department in charge, and we will review what can be done.";
  } else if (fb.type === "Question") {
    body = "Thank you for your message. A member of our staff will contact you with an answer within one working day.";
  } else {
    const about: Record<string, string> = {
      "Waiting time": "the long wait you experienced",
      "Billing & HMO": "the delay with your billing and HMO processing",
      Staff: "how you were treated by our staff",
      Facilities: "the condition of our facilities",
      "Clinical care": "the care you received",
      Other: "your experience",
    };
    body = `We are sorry about ${about[topic]}. This is not the standard we want for our patients. We are looking into what happened with the department concerned, and we would like to call you to hear more. Please let us know the best time to reach you.`;
  }
  const note =
    urgency === "high"
      ? "Possible patient-safety or reputational issue. Recommend a phone call from the unit head today."
      : urgency === "medium"
        ? "Service concern. Recommend a reply within 24 hours and a note to the department head."
        : "No action needed beyond a thank-you reply.";

  return {
    topic,
    urgency,
    draftReply: `${hello}\n\n${body}\n\nSincerely,\nPatient Relations, Mindoro Medical Center-Calapan`,
    note,
    engine: "rules",
  };
}

/* ------------------------------------------------------------------ */
/* Content agent                                                       */
/* ------------------------------------------------------------------ */

export function rulesArticle(notes: string, categoryHint?: NewsCategory): ArticleDraft {
  const clean = notes
    .replace(/#[\p{L}\d_]+/gu, "")
    .replace(/https?:\/\/\S+/g, "")
    // Drop shouted labels such as "ANNOUNCEMENT!" or "ADVISORY:" at the start of a line.
    .replace(/^\s*[A-Z][A-Z ]{3,}[!:.\-–]+\s*/gm, "")
    .replace(/[ \t]+/g, " ")
    .trim();
  const sentences = clean.split(/(?<=[.!?])\s+|\n+/).map((x) => x.trim()).filter((x) => x.length > 2);
  const firstLine = sentences[0] ?? "Hospital update";
  let title = firstLine.replace(/[.!?]+$/, "");
  if (title.length > 80) title = `${title.slice(0, 77).replace(/\s+\S*$/, "")}...`;
  title = title.charAt(0).toUpperCase() + title.slice(1);

  const t = clean.toLowerCase();
  const category: NewsCategory =
    categoryHint ??
    (has(t, ["training", "seminar", "drill", "workshop", "certif"]) ? "Training"
      : has(t, ["tip", "prevent", "symptom", "healthy", "avoid", "signs"]) ? "Health tip"
        : has(t, ["mass", "outreach", "mission", "community", "donat", "volunteer"]) ? "Community"
          : "Announcement");

  const body: string[] = [];
  for (let i = 0; i < sentences.length; i += 2) body.push(sentences.slice(i, i + 2).join(" "));
  if (!body.length) body.push(clean || "Details to follow.");
  const excerpt = (sentences.slice(0, 2).join(" ") || clean).slice(0, 180);

  return {
    title,
    category,
    excerpt,
    body,
    titleFil: `${title} (isasalin)`,
    bodyFil: ["Wala pang salin sa Filipino. Magdagdag ng API key para awtomatikong maisalin, o isulat dito ang salin bago i-publish."],
    engine: "rules",
  };
}

/* ------------------------------------------------------------------ */
/* Operations agent                                                    */
/* ------------------------------------------------------------------ */

export function rulesOpsSummary(db: Db): OpsSummary {
  const o = occupancy(db.rooms);
  const freeByType = o.byType.map((x) => `${x.available} ${x.type}`).join(", ");
  const newFb = db.feedback.filter((f) => f.status === "new");
  const highFb = db.feedback.filter((f) => f.urgency === "high" && f.status !== "resolved");
  const newApt = db.appointments.filter((a) => a.status === "new").length;

  const flags: OpsSummary["flags"] = [];
  for (const r of o.staleCleaning) {
    const hrs = Math.round((Date.now() - new Date(r.updatedAt).getTime()) / 3600_000);
    flags.push({ level: "warn", text: `Bed ${r.number} has been in cleaning for about ${hrs} hours. Check with housekeeping.` });
  }
  const icu = o.byType.find((x) => x.type === "ICU");
  if (icu && icu.available === 0) flags.push({ level: "warn", text: "No ICU bed is available. Review pending transfers." });
  if (o.rate >= 85) flags.push({ level: "warn", text: `Occupancy is at ${o.rate}%. Consider speeding up planned discharges.` });
  if (highFb.length) flags.push({ level: "warn", text: `${highFb.length} high-urgency feedback item${highFb.length === 1 ? "" : "s"} still open.` });
  if (!flags.length) flags.push({ level: "info", text: "No issues need attention right now." });

  return {
    headline: `${o.byStatus.occupied} of ${o.total} beds occupied (${o.rate}%). ${o.byStatus.available} ready now.`,
    bullets: [
      `Available by type: ${freeByType}.`,
      `${o.byStatus.cleaning} being cleaned, ${o.byStatus.reserved} reserved, ${o.byStatus.maintenance} under maintenance.`,
      `${newFb.length} new feedback message${newFb.length === 1 ? "" : "s"} and ${newApt} new appointment request${newApt === 1 ? "" : "s"} waiting.`,
    ],
    flags,
    engine: "rules",
  };
}

export function rulesOpsAsk(db: Db, question: string): OpsAnswer {
  const t = question.toLowerCase();
  const o = occupancy(db.rooms);
  const answer = (a: string): OpsAnswer => ({ answer: a, engine: "rules" });

  const type = o.byType.find((x) => t.includes(x.type.toLowerCase()) || (x.type === "Semi-private" && t.includes("semi")));
  const statusKey = (Object.keys(STATUS_META) as (keyof typeof STATUS_META)[]).find(
    (k) => t.includes(k) || (k === "available" && has(t, ["free", "vacant", "bakante", "open"])) || (k === "occupied" && has(t, ["taken", "full", "puno"])),
  );
  const floorMatch = t.match(/(\d)(?:st|nd|rd|th)?\s*floor|floor\s*(\d)/);
  const floor = floorMatch ? Number(floorMatch[1] ?? floorMatch[2]) : null;

  let list = db.rooms;
  const parts: string[] = [];
  if (type) { list = list.filter((r) => r.type === type.type); parts.push(type.type); }
  if (floor) { list = list.filter((r) => r.floor === floor); parts.push(`floor ${floor}`); }
  if (statusKey) {
    const match = list.filter((r) => r.status === statusKey);
    const scope = parts.length ? ` (${parts.join(", ")})` : "";
    if (!match.length) return answer(`No beds are ${STATUS_META[statusKey].label.toLowerCase()}${scope} right now.`);
    return answer(`${match.length} bed${match.length === 1 ? " is" : "s are"} ${STATUS_META[statusKey].label.toLowerCase()}${scope}: ${match.map((r) => r.number).join(", ")}.`);
  }
  if (type || floor) {
    const counts = (Object.keys(STATUS_META) as (keyof typeof STATUS_META)[])
      .map((k) => [k, list.filter((r) => r.status === k).length] as const)
      .filter(([, n]) => n > 0)
      .map(([k, n]) => `${n} ${STATUS_META[k].label.toLowerCase()}`)
      .join(", ");
    return answer(`${parts.join(", ")}: ${list.length} beds. ${counts}.`);
  }
  if (has(t, ["occupancy", "rate", "how full", "census"])) return answer(`Occupancy is ${o.rate}%: ${o.byStatus.occupied} of ${o.total - o.byStatus.maintenance} beds in service are occupied.`);
  if (has(t, ["feedback", "complain", "concern"])) {
    const open = db.feedback.filter((f) => f.status !== "resolved");
    return answer(`${open.length} feedback items are open: ${open.filter((f) => f.status === "new").length} new and ${open.filter((f) => f.status === "in_review").length} in review.`);
  }
  if (has(t, ["appointment"])) {
    return answer(`${db.appointments.filter((a) => a.status === "new").length} appointment requests are waiting for confirmation.`);
  }
  if (has(t, ["doctor", "duty", "clinic today"])) {
    const today = todayKey();
    const on = db.doctors.filter((d) => d.schedule.some((x) => x.day === today));
    return answer(`${on.length} doctors have clinic hours today (${DAY_LONG[today]}): ${on.map((d) => d.name.replace("Dr. ", "")).join("; ")}.`);
  }
  const s = rulesOpsSummary(db);
  return answer(`${s.headline} ${s.bullets[0]} Try asking "how many private beds are free?" or "which beds are in cleaning?"`);
}

function dayName(day: Day, fil: boolean) {
  if (!fil) return DAY_LONG[day];
  const word = DAY_WORDS.find(([d]) => d === day)![1][1];
  return word.charAt(0).toUpperCase() + word.slice(1);
}
