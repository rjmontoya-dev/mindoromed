// SAMPLE DATA for the presentation build.
// Contact details at the top are the hospital's real public details.
// Everything flagged `sample: true` is invented for the demo and must be replaced
// with records supplied by MMCC before the site goes public.

import { randomBytes, scryptSync } from "node:crypto";
import type {
  Db,
  Day,
  Doctor,
  Feedback,
  NewsPost,
  Room,
  RoomStatus,
  RoomType,
  User,
  Role,
} from "./types";

/** Password for the three demo staff accounts. Override with DEMO_PASSWORD in .env.local. */
export const DEMO_PASSWORD = process.env.DEMO_PASSWORD || "mmcc-demo-2026";

export function hashPassword(password: string, salt: string) {
  return scryptSync(password, salt, 32).toString("hex");
}

function user(id: string, name: string, email: string, role: Role, title: string): User {
  const salt = randomBytes(8).toString("hex");
  return { id, name, email, role, title, salt, passwordHash: hashPassword(DEMO_PASSWORD, salt), sample: true };
}

const daysAgo = (now: Date, d: number, h = 9) => {
  const t = new Date(now);
  t.setDate(t.getDate() - d);
  t.setHours(h, 15, 0, 0);
  return t.toISOString();
};

const sched = (days: Day[], start: string, end: string) => days.map((day) => ({ day, start, end }));

function doctors(): Doctor[] {
  const skins = ["#f1c9a5", "#e0ac83", "#c98d62", "#f6d7b8"];
  const hairs = ["#1f1a17", "#2f241d", "#3b2a20", "#111111"];
  const coats = ["#e8f1fb", "#dfeefa", "#eef6ff"];
  const list: Omit<Doctor, "id" | "avatar" | "sample">[] = [
    { name: "Dr. Ramon T. Villareal", specialty: "Emergency Medicine", departmentId: "dep-er", credentials: "MD, DPCEM", bio: "Leads the day shift of the emergency team. Interested in trauma care and fast triage.", room: "Emergency Room", schedule: sched(["Mon", "Tue", "Wed", "Thu", "Fri"], "07:00", "19:00"), acceptsHmo: true },
    { name: "Dr. Katrina Mae D. Soriano", specialty: "Emergency Medicine", departmentId: "dep-er", credentials: "MD", bio: "Night and weekend emergency physician. Calm, quick and good with worried families.", room: "Emergency Room", schedule: sched(["Thu", "Fri", "Sat", "Sun"], "19:00", "07:00"), acceptsHmo: true },
    { name: "Dr. Antonio L. Marasigan", specialty: "Internal Medicine", departmentId: "dep-im", credentials: "MD, FPCP", bio: "Adult medicine with a focus on hypertension and diabetes follow-up.", room: "Clinic 201", schedule: sched(["Mon", "Wed", "Fri"], "09:00", "12:00"), acceptsHmo: true },
    { name: "Dr. Liza Marie P. Gatdula", specialty: "Cardiology", departmentId: "dep-im", credentials: "MD, FPCP, FPCC", bio: "Heart check-ups, ECG and 2D echo reading, and long-term care for heart patients.", room: "Clinic 203", schedule: sched(["Tue", "Thu"], "13:00", "17:00"), acceptsHmo: true },
    { name: "Dr. Jerome C. Abad", specialty: "Pulmonology", departmentId: "dep-im", credentials: "MD, FPCP, FPCCP", bio: "Asthma, pneumonia and long-standing cough. Runs the lung function clinic.", room: "Clinic 204", schedule: sched(["Mon", "Thu", "Sat"], "10:00", "14:00"), acceptsHmo: false },
    { name: "Dr. Maria Corazon B. Leuterio", specialty: "Pediatrics", departmentId: "dep-ped", credentials: "MD, DPPS", bio: "Well-baby visits, vaccines and childhood illness. Known for patient explanations to parents.", room: "Clinic 105", schedule: sched(["Mon", "Tue", "Wed", "Thu", "Fri"], "09:00", "12:00"), acceptsHmo: true },
    { name: "Dr. Paolo Miguel S. Evangelista", specialty: "Pediatrics (Newborn care)", departmentId: "dep-ped", credentials: "MD, DPPS", bio: "Looks after newborns in the nursery and NICU, and follows them through their first year.", room: "Clinic 106", schedule: sched(["Tue", "Thu", "Sat"], "13:00", "17:00"), acceptsHmo: true },
    { name: "Dr. Angelica R. Manalo", specialty: "Obstetrics & Gynecology", departmentId: "dep-ob", credentials: "MD, FPOGS", bio: "Prenatal care, normal and caesarean delivery, and women's wellness check-ups.", room: "Clinic 210", schedule: sched(["Mon", "Wed", "Fri"], "13:00", "17:00"), acceptsHmo: true },
    { name: "Dr. Bernadette Q. Aceron", specialty: "Obstetrics & Gynecology", departmentId: "dep-ob", credentials: "MD, DPOGS", bio: "High-risk pregnancy monitoring and ultrasound. Bilingual consults in Filipino and English.", room: "Clinic 211", schedule: sched(["Tue", "Thu", "Sat"], "09:00", "12:00"), acceptsHmo: true },
    { name: "Dr. Emmanuel V. Dimaculangan", specialty: "General Surgery", departmentId: "dep-sur", credentials: "MD, FPCS", bio: "Hernia, gallbladder and appendix surgery, including keyhole procedures.", room: "Clinic 215", schedule: sched(["Mon", "Wed"], "14:00", "17:00"), acceptsHmo: true },
    { name: "Dr. Carlo Benedict M. Ilagan", specialty: "Orthopedic Surgery", departmentId: "dep-sur", credentials: "MD, FPOA", bio: "Fractures, sports injuries and joint pain. On call for trauma cases.", room: "Clinic 216", schedule: sched(["Tue", "Fri"], "09:00", "13:00"), acceptsHmo: false },
    { name: "Dr. Josefina A. Castillo", specialty: "Anesthesiology", departmentId: "dep-sur", credentials: "MD, DPBA", bio: "Makes sure surgery and delivery are safe and as pain-free as possible.", room: "Operating Suite", schedule: sched(["Mon", "Tue", "Wed", "Thu", "Fri"], "07:00", "16:00"), acceptsHmo: true },
    { name: "Dr. Rafael G. Punzalan", specialty: "Radiology", departmentId: "dep-lab", credentials: "MD, FPCR", bio: "Reads X-ray, ultrasound and CT studies and reports them back to your doctor.", room: "Imaging Center", schedule: sched(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], "08:00", "17:00"), acceptsHmo: true },
    { name: "Dr. Theresa N. Macalintal", specialty: "Clinical Pathology", departmentId: "dep-lab", credentials: "MD, FPSP", bio: "Heads the laboratory and signs out blood, urine and tissue results.", room: "Laboratory", schedule: sched(["Mon", "Tue", "Wed", "Thu", "Fri"], "08:00", "17:00"), acceptsHmo: true },
  ];
  const styles: Doctor["avatar"]["hairStyle"][] = ["short", "bun", "crop", "long"];
  return list.map((d, i) => {
    const female = /Katrina|Liza|Maria|Angelica|Bernadette|Josefina|Theresa/.test(d.name);
    return {
      ...d,
      id: `doc-${String(i + 1).padStart(2, "0")}`,
      avatar: {
        skin: skins[i % skins.length],
        hair: hairs[(i * 3) % hairs.length],
        hairStyle: female ? (i % 2 ? "bun" : "long") : styles[i % 2 ? 0 : 2],
        coat: coats[i % coats.length],
      },
      sample: true,
    };
  });
}

function rooms(now: Date): Room[] {
  const plan: { floor: number; ward: string; type: RoomType; beds: number; numbers: string[] }[] = [
    { floor: 2, ward: "Intensive Care Unit", type: "ICU", beds: 1, numbers: ["ICU-1", "ICU-2", "ICU-3", "ICU-4"] },
    { floor: 2, ward: "Newborn Intensive Care", type: "NICU", beds: 1, numbers: ["NICU-1", "NICU-2", "NICU-3"] },
    { floor: 2, ward: "Maternity Wing", type: "Semi-private", beds: 2, numbers: ["201", "202", "203", "204", "205", "206"] },
    { floor: 3, ward: "Medical-Surgical Ward", type: "Ward", beds: 4, numbers: ["301", "302", "303", "304"] },
    { floor: 3, ward: "Medical-Surgical Wing", type: "Semi-private", beds: 2, numbers: ["305", "306", "307", "308", "309", "310"] },
    { floor: 3, ward: "Pediatric Wing", type: "Private", beds: 1, numbers: ["311", "312", "313"] },
    { floor: 4, ward: "Private Wing", type: "Private", beds: 1, numbers: ["401", "402", "403", "404", "405", "406", "407", "408", "409", "410"] },
    { floor: 4, ward: "Executive Suites", type: "Suite", beds: 1, numbers: ["411", "412", "413", "414"] },
  ];
  // Fixed pattern so the board looks lived-in but is the same on every fresh start.
  const pattern: RoomStatus[] = [
    "occupied", "occupied", "available", "occupied", "cleaning", "occupied", "available",
    "occupied", "reserved", "occupied", "available", "occupied", "occupied", "maintenance",
    "available", "occupied", "cleaning", "available", "occupied", "reserved",
  ];
  const notes: Partial<Record<RoomStatus, string>> = {
    cleaning: "Terminal cleaning after discharge",
    reserved: "Held for scheduled admission",
    maintenance: "Aircon servicing",
  };
  const staff = ["Nurse Station 2", "Nurse Station 3", "Nurse Station 4", "Housekeeping"];
  const out: Room[] = [];
  let i = 0;
  for (const w of plan) {
    for (const number of w.numbers) {
      const status = pattern[i % pattern.length];
      const t = new Date(now.getTime() - ((i * 37) % 400) * 60_000 - (status === "cleaning" && i % 2 ? 5 * 3600_000 : 0));
      out.push({
        id: `room-${number.toLowerCase()}`,
        number,
        floor: w.floor,
        ward: w.ward,
        type: w.type,
        beds: w.beds,
        status,
        note: notes[status] ?? "",
        updatedAt: t.toISOString(),
        updatedBy: staff[i % staff.length],
        sample: true,
      });
      i++;
    }
  }
  return out;
}

function news(now: Date): NewsPost[] {
  const p = (
    n: number,
    d: number,
    category: NewsPost["category"],
    title: string,
    excerpt: string,
    body: string[],
    extra: Partial<NewsPost> = {},
  ): NewsPost => ({
    id: `news-${String(n).padStart(2, "0")}`,
    slug: title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
    title,
    category,
    excerpt,
    body,
    date: daysAgo(now, d),
    author: "MMCC Communications",
    status: "published",
    source: "cms",
    sample: true,
    ...extra,
  });
  return [
    p(1, 3, "Community", "First Friday Holy Mass at the hospital lobby",
      "Patients, families and staff are welcome to join the First Friday Holy Mass, also streamed live on our Facebook page.",
      [
        "Every first Friday of the month, Mindoro Medical Center-Calapan holds a Holy Mass for patients, their families and our staff.",
        "The Mass is streamed live on our official Facebook page for patients who cannot leave their rooms.",
        "Everyone is welcome. Please keep the lobby entrance clear for patients coming in.",
      ],
      { source: "facebook", sample: false, titleFil: "Banal na Misa tuwing Unang Biyernes sa lobby ng ospital", bodyFil: [
        "Tuwing unang Biyernes ng buwan, may Banal na Misa sa Mindoro Medical Center-Calapan para sa mga pasyente, kanilang pamilya at aming mga kawani.",
        "Naka-live din ito sa aming opisyal na Facebook page para sa mga pasyenteng hindi makalabas ng kuwarto.",
        "Malugod naming inaanyayahan ang lahat. Pakiiwasang harangan ang pasukan ng lobby para sa mga dumarating na pasyente.",
      ] }),
    p(2, 6, "Announcement", "Holiday schedule: clinics and outpatient services",
      "The emergency room stays open 24 hours through the holidays. Outpatient clinics follow a shorter schedule on selected dates.",
      [
        "Our emergency room, laboratory and pharmacy remain open 24 hours a day throughout the holiday season.",
        "Outpatient clinics will be closed on December 25 and January 1. On December 24 and 31, clinics are open from 8:00 AM to 12:00 noon only.",
        "Please call ahead to confirm your doctor's clinic hours before travelling.",
      ]),
    p(3, 10, "Health tip", "Dengue season: warning signs you should not ignore",
      "Fever for two days or more? Know the signs that mean you should come to the emergency room right away.",
      [
        "Dengue often starts like an ordinary fever. Watch closely on days three to five, when the fever goes down. This is when the danger signs can appear.",
        "Come to the emergency room if you see any of these: stomach pain that does not go away, repeated vomiting, bleeding gums or nose, black stools, or unusual sleepiness.",
        "Drink plenty of fluids, rest, and avoid aspirin and ibuprofen unless your doctor says otherwise.",
      ], { author: "Dr. Antonio L. Marasigan (sample)" }),
    p(4, 14, "Training", "Nurses complete Basic Life Support refresher",
      "Thirty-two of our nurses renewed their Basic Life Support and Advanced Cardiac Life Support skills this month.",
      [
        "Thirty-two nurses from the emergency room, wards and intensive care unit completed their life support refresher this month.",
        "The two-day training covered chest compressions, safe use of the defibrillator and team roles during a code.",
        "Regular drills like this keep our response fast when every second counts.",
      ]),
    p(5, 19, "Health tip", "Five things to bring to your child's check-up",
      "A little preparation makes a clinic visit shorter and calmer for you and your child.",
      [
        "Bring your child's baby book or vaccination record, a list of medicines and vitamins, and any recent laboratory results.",
        "Write down your questions before the visit so nothing is forgotten.",
        "Pack a small snack, water and a favourite toy for the waiting time.",
      ], { author: "Dr. Maria Corazon B. Leuterio (sample)" }),
    p(6, 24, "Announcement", "HMO desk now open on Saturdays",
      "Our HMO department now accepts letters of authorization on Saturdays from 8:00 AM to 12:00 noon.",
      [
        "To serve members who work on weekdays, the HMO desk at the main lobby is now open on Saturdays from 8:00 AM to 12:00 noon.",
        "Please bring your HMO card and one valid ID. For planned procedures, request your letter of authorization at least two working days ahead.",
      ]),
    p(7, 31, "Community", "Free blood pressure screening for our Masipit neighbours",
      "Our nurses checked the blood pressure and blood sugar of more than 150 residents and students across the highway.",
      [
        "As part of our community outreach, MMCC nurses offered free blood pressure and blood sugar checks to residents and students near our Masipit campus.",
        "More than 150 people were screened, and those with high readings were advised to follow up with a doctor.",
      ]),
    p(8, 40, "Training", "Fire and earthquake drill completed",
      "All departments joined this quarter's emergency drill to practise safe patient evacuation.",
      [
        "Staff from all floors practised moving patients safely during a fire and earthquake drill held with local fire officers.",
        "Drills are held every quarter so that every shift knows its role in an emergency.",
      ]),
  ];
}

function feedback(now: Date): Feedback[] {
  const f = (n: number, d: number, h: number, v: Omit<Feedback, "id" | "createdAt" | "source" | "sample">): Feedback => ({
    id: `fb-${String(n).padStart(2, "0")}`,
    createdAt: daysAgo(now, d, h),
    source: "web",
    sample: true,
    ...v,
  });
  return [
    f(1, 0, 8, { name: "Marites D.", contact: "0917 000 0101", type: "Concern", department: "Emergency", rating: 2, status: "new",
      message: "We waited almost two hours at the ER last night before a doctor saw my father. He had chest pain. The nurses were kind but nobody told us what was happening." }),
    f(2, 0, 10, { name: "Jun R.", contact: "jun.r@example.com", type: "Concern", department: "Billing", rating: 2, status: "new",
      message: "My HMO approval took the whole afternoon and we were discharged at 8 PM. Can billing start processing earlier in the day?" }),
    f(3, 1, 15, { name: "Anna Liza P.", contact: "0917 000 0103", type: "Compliment", department: "Obstetrics & Gynecology", rating: 5, status: "new",
      message: "Thank you to the nurses on the second floor and to my doctor. They took such good care of me and my baby. The room was very clean." }),
    f(4, 2, 11, { name: "Rodel M.", contact: "0917 000 0104", type: "Suggestion", department: "Facilities", rating: 4, status: "in_review", topic: "Facilities", urgency: "low",
      message: "The parking area needs more lights at night. Maybe add a covered waiting area for tricycles too." , assignedTo: "Engineering" }),
    f(5, 3, 9, { name: "Grace T.", contact: "grace.t@example.com", type: "Compliment", department: "Pediatrics", rating: 5, status: "resolved", topic: "Staff", urgency: "low",
      message: "The pediatric clinic staff were so patient with my son who is afraid of injections. Salamat po!", draftReply: "Maraming salamat po, Ma'am Grace. Ipaaabot namin ang inyong mensahe sa aming pediatric team." }),
    f(6, 4, 16, { name: "Anonymous", contact: "", type: "Concern", department: "Laboratory", rating: 3, status: "in_review", topic: "Waiting time", urgency: "medium",
      message: "Lab results were promised by 3 PM but released at 6 PM. Please give a more realistic time.", assignedTo: "Laboratory" }),
    f(7, 6, 13, { name: "Benjie S.", contact: "0917 000 0107", type: "Suggestion", department: "Front desk", rating: 4, status: "resolved", topic: "Facilities", urgency: "low",
      message: "Please add signs in Tagalog pointing to the laboratory and X-ray. First-time visitors get lost." }),
  ];
}

export function buildSeed(now = new Date()): Db {
  const docs = doctors();
  return {
    version: 1,
    settings: {
      name: "Mindoro Medical Center-Calapan",
      shortName: "MindoroMed",
      tagline: "Care that feels like home, open 24 hours.",
      address: "Strong Republic Nautical Highway, Masipit, Calapan City, Oriental Mindoro",
      landmark: "Across Mindoro State University (MinSU)",
      phones: [
        { label: "Emergency & main line", display: "0917 567 8103", tel: "+639175678103", emergency: true },
        { label: "Information", display: "0917 177 7673", tel: "+639171777673" },
        { label: "Landline", display: "(043) 738-9085", tel: "+63437389085" },
      ],
      email: "mindoromedoffice@gmail.com",
      facebook: "https://www.facebook.com/mindoromed",
      mapQuery: "Mindoro Medical Center-Calapan, Masipit, Calapan City",
      visitingHours: "10:00 AM to 12:00 noon and 4:00 PM to 8:00 PM daily. Two visitors per patient at a time.",
      advisory: {
        active: true,
        level: "info",
        text: "Our emergency room, laboratory and pharmacy are open 24 hours through the holidays.",
      },
      stats: [
        { label: "Hours open, every day", value: 24 },
        { label: "Patient rooms and suites", value: 40 },
        { label: "Doctors and specialists", value: docs.length },
        { label: "Clinical departments", value: 6 },
      ],
    },
    departments: [
      { id: "dep-er", slug: "emergency", name: "Emergency", icon: "siren", hours: "Open 24 hours, every day", location: "Ground floor, main entrance",
        summary: "Doctors and nurses ready at any hour for accidents, sudden illness and urgent care.",
        covers: ["Trauma and accidents", "Chest pain and stroke signs", "High fever and dehydration", "Minor surgery and wound care", "Ambulance coordination"], sample: true },
      { id: "dep-im", slug: "internal-medicine", name: "Internal Medicine", icon: "heart-pulse", hours: "Mon to Sat, 8:00 AM to 5:00 PM", location: "2nd floor clinics",
        summary: "Care for adults, from yearly check-ups to long-term conditions of the heart, lungs and kidneys.",
        covers: ["Hypertension and diabetes", "Heart and lung conditions", "Infections", "Executive check-ups", "Senior care"], sample: true },
      { id: "dep-ped", slug: "pediatrics", name: "Pediatrics", icon: "baby", hours: "Mon to Sat, 9:00 AM to 5:00 PM", location: "Ground floor clinics",
        summary: "Gentle care for newborns, children and teens, with a nursery and newborn intensive care.",
        covers: ["Well-baby check-ups", "Vaccination", "Childhood illness", "Newborn screening", "Nursery and NICU"], sample: true },
      { id: "dep-ob", slug: "ob-gyne", name: "Ob-Gyne", icon: "flower", hours: "Mon to Sat, 9:00 AM to 5:00 PM", location: "2nd floor, Maternity Wing",
        summary: "Support through pregnancy, delivery and every stage of a woman's health.",
        covers: ["Prenatal check-ups", "Normal and caesarean delivery", "Ultrasound", "Family planning", "Women's wellness"], sample: true },
      { id: "dep-sur", slug: "surgery", name: "Surgery", icon: "scalpel", hours: "Clinics Mon to Fri; operating suite on call 24 hours", location: "2nd floor clinics and operating suite",
        summary: "General and orthopedic surgery in modern operating rooms, with a recovery team beside you.",
        covers: ["General surgery", "Keyhole (laparoscopic) surgery", "Orthopedics and fractures", "Anesthesia and pain care", "Post-operative recovery"], sample: true },
      { id: "dep-lab", slug: "laboratory-imaging", name: "Laboratory and Imaging", icon: "microscope", hours: "Open 24 hours for emergencies; outpatients 6:00 AM to 8:00 PM", location: "Ground floor, east wing",
        summary: "Fast, accurate tests and scans so your doctor can decide with confidence.",
        covers: ["Blood chemistry and CBC", "Urinalysis and stool exam", "X-ray", "Ultrasound and 2D echo", "CT scan"], sample: true },
    ],
    services: [
      { id: "svc-er", slug: "emergency-room", name: "Emergency Room", icon: "siren", hours: "24 hours",
        summary: "Walk in or call ahead at any hour. A triage nurse sees you first, so the most urgent cases are treated first.",
        details: ["Triage on arrival", "Resuscitation bay", "Minor operating room", "Ambulance bay beside the entrance"], sample: true },
      { id: "svc-lab", slug: "laboratory", name: "Laboratory", icon: "flask", hours: "24 hours for emergencies",
        summary: "Routine and special tests with results released at the laboratory window or through your doctor.",
        details: ["Blood, urine and stool tests", "Blood typing and cross-matching", "Drug testing", "Pre-employment packages"], sample: true },
      { id: "svc-img", slug: "imaging", name: "Imaging", icon: "scan", hours: "6:00 AM to 8:00 PM; on call overnight",
        summary: "X-ray, ultrasound, 2D echo and CT scan read by our radiologist.",
        details: ["Digital X-ray", "Ultrasound", "2D echocardiography", "CT scan"], sample: true },
      { id: "svc-clinic", slug: "specialist-clinics", name: "Specialist Clinics", icon: "stethoscope", hours: "Mon to Sat",
        summary: "Consult our specialists by schedule. Check the doctors page for clinic days and hours.",
        details: ["Internal medicine and cardiology", "Pediatrics", "Ob-Gyne", "Surgery and orthopedics"], sample: true },
      { id: "svc-inp", slug: "inpatient-care", name: "Inpatient Care", icon: "bed", hours: "24 hours",
        summary: "Wards, semi-private rooms, private rooms and suites, with nurses on every floor day and night.",
        details: ["Ward and semi-private rooms", "Private rooms and suites", "ICU and NICU", "Diet and nutrition service"], sample: true },
      { id: "svc-hmo", slug: "hmo-billing", name: "HMO and Billing", icon: "card", hours: "Mon to Sat, 8:00 AM to 5:00 PM; cashier 24 hours",
        summary: "A dedicated HMO department helps with approvals, and our billing team explains every charge.",
        details: ["Letter of authorization assistance", "Itemised statements", "Cash, card and e-wallet payments", "Discounts for senior citizens and PWD"], sample: true },
    ],
    doctors: docs,
    news: news(now),
    guide: [
      { id: "guide-admission", slug: "admission", title: "Admission steps", icon: "clipboard", sample: true,
        intro: "Being admitted can feel overwhelming. Here is what happens, step by step.",
        steps: [
          { title: "Go to the Admitting desk", text: "It is beside the main lobby. Bring your doctor's admitting order, or come through the emergency room." },
          { title: "Fill in the patient form", text: "A relative can do this for you. We will ask for a valid ID and your HMO card if you have one." },
          { title: "Choose your room", text: "Our staff will show which room types are free and their rates." },
          { title: "Settle in", text: "A nurse brings you to your room, checks your vital signs and explains the call button and meal times." },
        ] },
      { id: "guide-bring", slug: "what-to-bring", title: "What to bring", icon: "bag", sample: true,
        intro: "Pack light. These are the things that help most.",
        steps: [
          { title: "Documents", text: "Valid ID, HMO card, and senior citizen or PWD ID if you have one." },
          { title: "Medical records", text: "Recent laboratory results, X-rays, and a list of the medicines you take." },
          { title: "Personal items", text: "Comfortable clothes, slippers, toiletries and a phone charger." },
          { title: "Leave at home", text: "Jewellery, large amounts of cash and other valuables." },
        ] },
      { id: "guide-billing", slug: "billing", title: "Billing and payment", icon: "receipt", sample: true,
        intro: "No surprises. You can ask for your running bill at any time.",
        steps: [
          { title: "Deposit", text: "A deposit may be asked on admission for patients without an HMO." },
          { title: "Running bill", text: "Ask the nurse station or billing office for an updated statement any day of your stay." },
          { title: "Ways to pay", text: "Cash, debit or credit card, and e-wallets are accepted at the cashier, which is open 24 hours." },
          { title: "Discounts", text: "Senior citizen and PWD discounts are applied when you present your ID." },
        ] },
      { id: "guide-hmo", slug: "hmo", title: "HMO process", icon: "card", sample: true,
        intro: "Our HMO department works with your provider so you can focus on getting well.",
        steps: [
          { title: "Show your card", text: "Present your HMO card and a valid ID at the HMO desk in the main lobby." },
          { title: "Approval", text: "We request a letter of authorization from your HMO. Simple consults take minutes; procedures may take longer." },
          { title: "During your stay", text: "We update your HMO on your treatment so your coverage keeps pace." },
          { title: "Before you go home", text: "Billing shows you what your HMO covered and what, if anything, is left to pay." },
        ] },
      { id: "guide-visiting", slug: "visiting-hours", title: "Visiting hours", icon: "clock", sample: true,
        intro: "Rest helps healing, so we keep visits short and calm.",
        steps: [
          { title: "Regular rooms", text: "10:00 AM to 12:00 noon and 4:00 PM to 8:00 PM daily. Two visitors at a time." },
          { title: "ICU and NICU", text: "11:00 AM to 12:00 noon and 5:00 PM to 6:00 PM. One visitor at a time, immediate family only." },
          { title: "Watchers", text: "One watcher may stay overnight with the patient. Please get a watcher's pass from the nurse station." },
          { title: "Children", text: "Children under 12 are discouraged from visiting to protect them from infection." },
        ] },
    ],
    jobs: [
      { id: "job-01", title: "Staff Nurse, Emergency Room", department: "Nursing Service", type: "Full-time", postedAt: daysAgo(now, 5), open: true, sample: true,
        summary: "Join the emergency team on rotating shifts. Triage, assist the ER physician and care for patients under observation.",
        requirements: ["Registered Nurse with valid PRC licence", "BLS and ACLS certified", "At least one year of hospital experience is an advantage", "Willing to work shifting schedules"] },
      { id: "job-02", title: "Medical Technologist", department: "Laboratory", type: "Full-time", postedAt: daysAgo(now, 9), open: true, sample: true,
        summary: "Perform routine and special laboratory tests and keep our quality checks on schedule.",
        requirements: ["Registered Medical Technologist", "Careful and accurate with records", "Willing to work shifting schedules"] },
      { id: "job-03", title: "Radiologic Technologist", department: "Imaging", type: "Full-time", postedAt: daysAgo(now, 12), open: true, sample: true,
        summary: "Operate X-ray and CT equipment and help patients feel at ease during their scan.",
        requirements: ["Registered Radiologic Technologist", "CT experience is an advantage", "Good with patients of all ages"] },
      { id: "job-04", title: "HMO Coordinator", department: "HMO Department", type: "Full-time", postedAt: daysAgo(now, 16), open: true, sample: true,
        summary: "Process letters of authorization, talk to HMO providers and guide members through their coverage.",
        requirements: ["Graduate of any four-year course", "Experience with HMO or hospital billing preferred", "Clear and friendly communicator"] },
      { id: "job-05", title: "Reliever Pharmacist", department: "Pharmacy", type: "Reliever", postedAt: daysAgo(now, 21), open: true, sample: true,
        summary: "Cover shifts at our 24-hour pharmacy, dispense medicines and counsel patients on proper use.",
        requirements: ["Registered Pharmacist", "Available for night and weekend shifts"] },
    ],
    applications: [
      { id: "app-01", jobId: "job-01", name: "Sample Applicant A", email: "applicant.a@example.com", phone: "0917 000 0201", message: "Two years in a provincial hospital ER. BLS and ACLS current until 2027.", createdAt: daysAgo(now, 1, 14), status: "new", sample: true },
      { id: "app-02", jobId: "job-02", name: "Sample Applicant B", email: "applicant.b@example.com", phone: "0917 000 0202", message: "Newly licensed RMT, internship at a tertiary hospital laboratory.", createdAt: daysAgo(now, 3, 10), status: "shortlisted", sample: true },
      { id: "app-03", jobId: "job-04", name: "Sample Applicant C", email: "applicant.c@example.com", phone: "0917 000 0203", message: "Three years as an HMO liaison for a clinic chain in Batangas.", createdAt: daysAgo(now, 6, 16), status: "interview", sample: true },
    ],
    feedback: feedback(now),
    appointments: [
      { id: "apt-01", name: "Lorna V.", phone: "0917 000 0301", departmentId: "dep-ped", doctorId: "doc-06", preferredDate: daysAgo(now, -1).slice(0, 10), preferredTime: "Morning", reason: "Vaccination for 9-month-old", createdAt: daysAgo(now, 0, 7), status: "new", source: "web", sample: true },
      { id: "apt-02", name: "Edgar C.", phone: "0917 000 0302", departmentId: "dep-im", doctorId: "doc-04", preferredDate: daysAgo(now, -2).slice(0, 10), preferredTime: "Afternoon", reason: "Follow-up for high blood pressure, needs ECG", createdAt: daysAgo(now, 0, 9), status: "new", source: "chat", sample: true },
      { id: "apt-03", name: "Rhea B.", phone: "0917 000 0303", departmentId: "dep-ob", doctorId: "doc-08", preferredDate: daysAgo(now, -3).slice(0, 10), preferredTime: "Afternoon", reason: "First prenatal check-up", createdAt: daysAgo(now, 1, 13), status: "confirmed", source: "web", sample: true },
      { id: "apt-04", name: "Tomas A.", phone: "0917 000 0304", departmentId: "dep-sur", preferredDate: daysAgo(now, -4).slice(0, 10), preferredTime: "Morning", reason: "Knee pain after a fall", createdAt: daysAgo(now, 2, 15), status: "confirmed", source: "web", sample: true },
    ],
    hmo: [
      { id: "hmo-01", name: "Pacific Cross", note: "Listed provider", verified: true },
      { id: "hmo-02", name: "Medocare", note: "Listed provider", verified: true },
      { id: "hmo-03", name: "Sample HMO A", note: "Placeholder for the demo", verified: false, sample: true },
      { id: "hmo-04", name: "Sample HMO B", note: "Placeholder for the demo", verified: false, sample: true },
      { id: "hmo-05", name: "Sample HMO C", note: "Placeholder for the demo", verified: false, sample: true },
      { id: "hmo-06", name: "Sample HMO D", note: "Placeholder for the demo", verified: false, sample: true },
    ],
    packages: [
      { id: "pkg-01", name: "Basic Check-up", forWho: "Adults who want a yearly baseline", icon: "clipboard", sample: true,
        includes: ["Doctor's consultation", "Complete blood count", "Urinalysis", "Fasting blood sugar", "Chest X-ray"] },
      { id: "pkg-02", name: "Heart Check", forWho: "Ages 40 and up, or with a family history", icon: "heart-pulse", sample: true,
        includes: ["Cardiology consultation", "ECG", "2D echocardiogram", "Cholesterol panel", "Fasting blood sugar"] },
      { id: "pkg-03", name: "Buntis Care", forWho: "Expecting mothers", icon: "flower", sample: true,
        includes: ["Prenatal consultation", "Pelvic ultrasound", "Blood typing and CBC", "Urinalysis", "Hepatitis B screening"] },
      { id: "pkg-04", name: "Pre-employment", forWho: "New hires and companies", icon: "badge", sample: true,
        includes: ["Physical examination", "Chest X-ray", "CBC and urinalysis", "Drug test", "Medical certificate"] },
    ],
    stories: [
      { id: "story-01", name: "Anna Liza P.", department: "Maternity", rating: 5, sample: true,
        quote: "From the guard at the door to the nurses on the second floor, everyone made me feel I was in good hands. I delivered my first baby here and would come back." },
      { id: "story-02", name: "Mang Ernesto, 67", department: "Emergency", rating: 5, sample: true,
        quote: "Dinala ako ng anak ko dito ng hatinggabi dahil sa paninikip ng dibdib. Mabilis ang mga doktor at nurse. Buhay ako ngayon dahil sa kanila." },
      { id: "story-03", name: "Grace T.", department: "Pediatrics", rating: 5, sample: true,
        quote: "My son is terrified of needles. The pediatric team turned his vaccination into a game. He left smiling with a sticker." },
      { id: "story-04", name: "Rodel M.", department: "Surgery", rating: 4, sample: true,
        quote: "My gallbladder surgery was explained clearly, including the bill. I was home in two days. The room was spotless." },
    ],
    rooms: rooms(now),
    users: [
      user("usr-admin", "Demo Administrator", "admin@mmcc.demo", "admin", "Hospital Administrator"),
      user("usr-nurse", "Demo Nurse Station", "nurse@mmcc.demo", "nurse", "Nurse Supervisor"),
      user("usr-editor", "Demo Editor", "editor@mmcc.demo", "editor", "Communications Officer"),
    ],
    log: [
      { id: "log-seed", at: now.toISOString(), actor: "System", actorType: "system", action: "Loaded sample data", target: "Presentation build" },
    ],
    agentRuns: [],
  };
}
