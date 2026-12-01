// SAMPLE DATA for the presentation build.
// Contact details at the top are the hospital's real public details.
// Everything flagged `sample: true` is invented for the demo and must be replaced
// with records supplied by MMCC before the site goes public.

import { randomBytes, scryptSync } from "node:crypto";
import { doctorSlug, slugify } from "./doctors";
import { SEED_LANDMARK } from "./landmark";
import type {
  Accreditation,
  Db,
  Day,
  Doctor,
  Feedback,
  HmoPartner,
  Job,
  NewsPost,
  Phone,
  User,
  Role,
  VerifiedFact,
} from "./types";

/** Password for the demo staff accounts. Override with DEMO_PASSWORD in .env.local. */
export const DEMO_PASSWORD = process.env.DEMO_PASSWORD || "mmcc-demo-2026";

export function hashPassword(password: string, salt: string) {
  return scryptSync(password, salt, 32).toString("hex");
}

function user(id: string, name: string, email: string, role: Role, title: string, extra: Partial<User> = {}): User {
  const salt = randomBytes(8).toString("hex");
  return { id, name, email, role, title, salt, passwordHash: hashPassword(DEMO_PASSWORD, salt), sample: true, ...extra };
}

/** Demo accounts for the clinical roles (added to older databases by a migration in db.ts). */
export function seedClinicalStaff(): User[] {
  return [
    // Signs as the sample internist doc-03 (a fictional person on the sample doctor list).
    user("usr-doctor", "Demo Doctor", "doctor@mmcc.demo", "doctor", "Attending Physician", { doctorId: "doc-03" }),
    user("usr-medtech", "Demo Medical Technologist", "medtech@mmcc.demo", "medtech", "Medical Technologist"),
  ];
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
    { name: "Dr. Liza Marie P. Gatdula", specialty: "Cardiology", departmentId: "dep-im", credentials: "MD, FPCP, FPCC", bio: "Heart check-ups, reading ECG and heart ultrasound results, and long-term care for heart patients.", room: "Clinic 203", schedule: sched(["Tue", "Thu"], "13:00", "17:00"), acceptsHmo: true },
    { name: "Dr. Jerome C. Abad", specialty: "Pulmonology", departmentId: "dep-im", credentials: "MD, FPCP, FPCCP", bio: "Asthma, pneumonia and long-standing cough, with breathing tests where needed.", room: "Clinic 204", schedule: sched(["Mon", "Thu", "Sat"], "10:00", "14:00"), acceptsHmo: false },
    { name: "Dr. Maria Corazon B. Leuterio", specialty: "Pediatrics", departmentId: "dep-ped", credentials: "MD, DPPS", bio: "Well-baby visits, vaccines and childhood illness. Known for patient explanations to parents.", room: "Clinic 105", schedule: sched(["Mon", "Tue", "Wed", "Thu", "Fri"], "09:00", "12:00"), acceptsHmo: true },
    { name: "Dr. Paolo Miguel S. Evangelista", specialty: "Pediatrics (Newborn care)", departmentId: "dep-ped", credentials: "MD, DPPS", bio: "Looks after newborns and follows them through their first year.", room: "Clinic 106", schedule: sched(["Tue", "Thu", "Sat"], "13:00", "17:00"), acceptsHmo: true },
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
    const id = `doc-${String(i + 1).padStart(2, "0")}`;
    return {
      ...d,
      id,
      avatar: {
        skin: skins[i % skins.length],
        hair: hairs[(i * 3) % hairs.length],
        hairStyle: female ? (i % 2 ? "bun" : "long") : styles[i % 2 ? 0 : 2],
        coat: coats[i % coats.length],
      },
      sample: true,
      slug: doctorSlug(d),
      photo: `/images/doctors/${id}.webp`,
      languages: ["Filipino", "English"],
      ...PROFILES[i],
    };
  });
}

/** Seed doctors (sample people). Used by buildSeed and by the profile backfill in db.ts. */
export const seedDoctors = doctors;

// ---------------------------------------------------------------------------
// Doctor profile details (SAMPLE). The doctors above are fictional, so schools
// and training hospitals are deliberately generic: no real institution is
// named as their alma mater. No professional society is named for them either
// (memberships stay empty), and bios make no claims about MMCC facilities.
// Profile pages hide education and memberships for sample people and show one
// page-level note that these are sample profiles.
// ---------------------------------------------------------------------------

type Profile = Pick<Doctor, "title" | "titleFil" | "specialtyFil" | "education" | "training" | "expertise" | "expertiseFil" | "memberships" | "conditionSlugs" | "bioLong" | "bioFil">;

const edu = (preMed: string): NonNullable<Doctor["education"]> => [
  { degree: `${preMed} (pre-medicine)`, degreeFil: `${preMed} (pre-medicine)`, school: "Philippine college", schoolFil: "Kolehiyo sa Pilipinas" },
  { degree: "Doctor of Medicine", degreeFil: "Doktor ng Medisina", school: "Philippine medical school", schoolFil: "Paaralang medikal sa Pilipinas" },
];
const HOSPITAL = { place: "Accredited training hospital", placeFil: "Akreditadong training hospital" };
const internship = { program: "Postgraduate internship", programFil: "Postgraduate internship", ...HOSPITAL };
const residency = (field: string) => ({ program: `Residency in ${field}`, programFil: `Residency sa ${field}`, ...HOSPITAL });
const fellowship = (field: string) => ({ program: `Fellowship in ${field}`, programFil: `Fellowship sa ${field}`, ...HOSPITAL });

const PROFILES: Profile[] = [
  // doc-01 Ramon T. Villareal, Emergency Medicine, MD, DPCEM
  {
    title: "Emergency Medicine Physician", titleFil: "Doktor sa Emergency Medicine", specialtyFil: "Emergency Medicine",
    education: edu("BS Biology"),
    training: [internship, residency("Emergency Medicine")],
    expertise: ["Trauma and injury care", "Rapid triage", "Chest pain and stroke assessment", "Resuscitation"],
    expertiseFil: ["Pangangalaga sa trauma at pinsala", "Mabilis na triage", "Pagsusuri sa pananakit ng dibdib at stroke", "Resuscitation"],
    memberships: [],
    conditionSlugs: ["heart-attack", "stroke", "fractures", "anaphylaxis", "heat-stroke", "dengue"],
    bioFil: "Pinangungunahan ang day shift ng emergency team. Interesado sa pangangalaga sa trauma at mabilis na triage.",
    bioLong: {
      en: "Dr. Villareal leads the day shift of the emergency team. His work centres on trauma care and fast, careful triage, so the most urgent patients are seen first. He explains each step to patients and families while care is under way.",
      fil: "Pinangungunahan ni Dr. Villareal ang day shift ng emergency team. Nakatuon ang kanyang trabaho sa pangangalaga sa trauma at sa mabilis pero maingat na triage, para unang matingnan ang pinakaapurahang pasyente. Ipinaliliwanag niya sa pasyente at pamilya ang bawat hakbang habang ginagamot.",
    },
  },
  // doc-02 Katrina Mae D. Soriano, Emergency Medicine, MD
  {
    title: "Emergency Physician", titleFil: "Doktor sa Emergency Room", specialtyFil: "Emergency Medicine",
    education: edu("BS Nursing"),
    training: [internship, { program: "Advanced Cardiac Life Support (ACLS)", programFil: "Advanced Cardiac Life Support (ACLS)", place: "Accredited training centre", placeFil: "Akreditadong training center" }],
    expertise: ["Night and weekend emergency care", "Fever, dehydration and infections", "Asthma and allergy attacks", "Keeping families informed"],
    expertiseFil: ["Emergency care sa gabi at Sabado't Linggo", "Lagnat, dehydration at impeksiyon", "Sumpong ng hika at allergy", "Pagpapaalam sa pamilya"],
    memberships: [],
    conditionSlugs: ["anaphylaxis", "heat-stroke", "asthma", "gastroenteritis", "fever-in-children", "leptospirosis"],
    bioFil: "Doktor sa emergency tuwing gabi at Sabado't Linggo. Kalmado, mabilis, at magaling makipag-usap sa nag-aalalang pamilya.",
    bioLong: {
      en: "Dr. Soriano covers the emergency room on nights and weekends, when many families arrive worried and tired. She is known for staying calm, working quickly and keeping relatives informed. She sees adults and children with fever, breathing problems, allergic reactions and injuries, and refers them to the right specialist when needed.",
      fil: "Si Dr. Soriano ang nakatoka sa emergency room tuwing gabi at Sabado't Linggo, kung kailan maraming pamilya ang dumarating na nag-aalala at pagod. Kilala siya sa pagiging kalmado, mabilis kumilos at sa pagpapaalam sa mga kaanak. Tumitingin siya sa matatanda at bata na may lagnat, problema sa paghinga, allergy at pinsala, at inire-refer sila sa tamang espesyalista kung kailangan.",
    },
  },
  // doc-03 Antonio L. Marasigan, Internal Medicine, MD, FPCP
  {
    title: "Internist", titleFil: "Internist", specialtyFil: "Internal Medicine",
    education: edu("BS Biology"),
    training: [internship, residency("Internal Medicine")],
    expertise: ["High blood pressure", "Diabetes follow-up", "Adult check-ups", "Common adult infections"],
    expertiseFil: ["Altapresyon", "Follow-up sa diabetes", "Check-up ng nasa hustong gulang", "Karaniwang impeksiyon ng nasa hustong gulang"],
    memberships: [],
    conditionSlugs: ["hypertension", "type-2-diabetes", "chronic-kidney-disease", "thyroid-disorders", "dengue", "typhoid-fever", "urinary-tract-infection"],
    bioFil: "Medisina para sa nasa hustong gulang, nakatuon sa altapresyon at follow-up ng diabetes.",
    bioLong: {
      en: "Dr. Marasigan cares for adults, with a focus on high blood pressure and diabetes. He sees patients for regular follow-up, adjusting treatment step by step and checking its effect on the heart, kidneys and eyes. He also treats common adult infections such as dengue and typhoid.",
      fil: "Nangangalaga si Dr. Marasigan sa mga nasa hustong gulang, lalo na sa may altapresyon at diabetes. Regular niyang sinusubaybayan ang mga pasyente, iniaayos ang gamutan nang paunti-unti at tinitingnan ang epekto nito sa puso, bato at mata. Ginagamot din niya ang karaniwang impeksiyon gaya ng dengue at tipus.",
    },
  },
  // doc-04 Liza Marie P. Gatdula, Cardiology, MD, FPCP, FPCC
  {
    title: "Cardiologist", titleFil: "Cardiologist (doktor sa puso)", specialtyFil: "Cardiology (puso)",
    education: edu("BS Medical Technology"),
    training: [internship, residency("Internal Medicine"), fellowship("Cardiology")],
    expertise: ["Heart check-ups", "Reading ECG and heart ultrasound results", "High blood pressure", "Care after a heart attack"],
    expertiseFil: ["Check-up sa puso", "Pagbasa ng resulta ng ECG at ultrasound ng puso", "Altapresyon", "Alaga pagkatapos ng atake sa puso"],
    memberships: [],
    conditionSlugs: ["hypertension", "heart-attack", "heart-failure"],
    bioFil: "Check-up sa puso, pagbasa ng resulta ng ECG at ultrasound ng puso, at pangmatagalang alaga sa mga may sakit sa puso.",
    bioLong: {
      en: "Dr. Gatdula is a cardiologist who looks after people with heart conditions over the long term. She does heart check-ups and reads ECG and heart ultrasound results when available, then explains them in plain words. Her patients include people with high blood pressure, heart failure and those recovering from a heart attack. She trained in internal medicine before her fellowship in cardiology.",
      fil: "Cardiologist si Dr. Gatdula na pangmatagalang nag-aalaga sa mga may sakit sa puso. Gumagawa siya ng check-up sa puso at nagbabasa ng resulta ng ECG at ultrasound ng puso kung mayroon, at ipinaliliwanag ang mga ito sa simpleng salita. Kabilang sa kanyang mga pasyente ang may altapresyon, heart failure at mga nagpapagaling mula sa atake sa puso. Nagsanay siya sa internal medicine bago ang fellowship sa cardiology.",
    },
  },
  // doc-05 Jerome C. Abad, Pulmonology, MD, FPCP, FPCCP
  {
    title: "Pulmonologist", titleFil: "Pulmonologist (doktor sa baga)", specialtyFil: "Pulmonology (baga)",
    education: edu("BS Biology"),
    training: [internship, residency("Internal Medicine"), fellowship("Pulmonary Medicine")],
    expertise: ["Asthma", "Pneumonia", "Long-standing cough", "Breathing tests"],
    expertiseFil: ["Hika", "Pulmonya", "Matagal na ubo", "Mga pagsusuri sa paghinga"],
    memberships: [],
    conditionSlugs: ["asthma", "pneumonia", "copd", "tuberculosis"],
    bioFil: "Hika, pulmonya at matagal na ubo.",
    bioLong: {
      en: "Dr. Abad is a lung specialist who sees adults with asthma, pneumonia, COPD and coughs that will not go away. Where needed, breathing tests help guide treatment. He takes time to show patients how to use their inhalers properly.",
      fil: "Espesyalista sa baga si Dr. Abad na tumitingin sa mga nasa hustong gulang na may hika, pulmonya, COPD at ubong hindi nawawala. Kung kailangan, nakatutulong ang mga pagsusuri sa paghinga sa pagpili ng gamutan. Naglalaan siya ng oras para ituro sa pasyente ang tamang paggamit ng inhaler.",
    },
  },
  // doc-06 Maria Corazon B. Leuterio, Pediatrics, MD, DPPS
  {
    title: "Pediatrician", titleFil: "Pediatrician (doktor ng bata)", specialtyFil: "Pediatrics (bata)",
    education: edu("BS Psychology"),
    training: [internship, residency("Pediatrics")],
    expertise: ["Well-baby visits", "Vaccination", "Common childhood illness", "Growth and development"],
    expertiseFil: ["Check-up ng sanggol", "Bakuna", "Karaniwang sakit ng bata", "Paglaki at paglinang"],
    memberships: [],
    conditionSlugs: ["fever-in-children", "measles", "asthma", "pneumonia", "gastroenteritis", "dengue", "anemia"],
    bioFil: "Check-up ng sanggol, bakuna at sakit ng bata. Kilala sa malinaw at mahinahong paliwanag sa mga magulang.",
    bioLong: {
      en: "Dr. Leuterio is a pediatrician who cares for babies, children and teens from their first check-up onward. Her clinic covers well-baby visits, vaccines and common childhood illness. Parents value her patient, unhurried explanations and her practical advice for care at home.",
      fil: "Pediatrician si Dr. Leuterio na nag-aalaga sa sanggol, bata at tinedyer mula sa kanilang unang check-up. Saklaw ng kanyang klinika ang check-up ng sanggol, bakuna at karaniwang sakit ng bata. Pinahahalagahan ng mga magulang ang kanyang mahinahon at malinaw na paliwanag at ang praktikal niyang payo para sa pag-aalaga sa bahay.",
    },
  },
  // doc-07 Paolo Miguel S. Evangelista, Pediatrics (Newborn care), MD, DPPS
  {
    title: "Pediatrician, newborn care", titleFil: "Pediatrician para sa bagong silang", specialtyFil: "Pediatrics (bagong silang)",
    education: edu("BS Biology"),
    training: [internship, residency("Pediatrics")],
    expertise: ["Newborn check-ups", "Newborn screening follow-up", "Breastfeeding support", "First-year growth and vaccines"],
    expertiseFil: ["Check-up ng bagong silang", "Follow-up ng newborn screening", "Suporta sa pagpapasuso", "Paglaki at bakuna sa unang taon"],
    memberships: [],
    conditionSlugs: ["fever-in-children", "pneumonia", "gastroenteritis", "measles"],
    bioFil: "Nag-aalaga sa mga bagong silang at sinusubaybayan sila sa unang taon.",
    bioLong: {
      en: "Dr. Evangelista looks after newborns from their first hours and follows them through their first year. He checks feeding, weight gain and newborn screening results, and keeps vaccines on schedule. New parents appreciate his clear guidance on what is normal and when to bring the baby back.",
      fil: "Inaalagaan ni Dr. Evangelista ang mga bagong silang mula sa kanilang unang mga oras at sinusubaybayan sila sa buong unang taon. Tinitingnan niya ang pagdede, pagbigat ng timbang at resulta ng newborn screening, at sinisiguradong nasa oras ang bakuna. Pinahahalagahan ng mga bagong magulang ang malinaw niyang gabay kung ano ang normal at kailan dapat ibalik ang sanggol.",
    },
  },
  // doc-08 Angelica R. Manalo, Obstetrics & Gynecology, MD, FPOGS
  {
    title: "Obstetrician-Gynecologist", titleFil: "Obstetrician-Gynecologist", specialtyFil: "Obstetrics at Gynecology",
    education: edu("BS Nursing"),
    training: [internship, residency("Obstetrics and Gynecology")],
    expertise: ["Prenatal care", "Normal and caesarean delivery", "Women's wellness check-ups", "Family planning counselling"],
    expertiseFil: ["Prenatal na check-up", "Normal at caesarean na panganganak", "Check-up para sa kalusugan ng kababaihan", "Payo sa family planning"],
    memberships: [],
    conditionSlugs: ["pregnancy-care", "preeclampsia", "anemia", "urinary-tract-infection"],
    bioFil: "Prenatal care, normal at caesarean na panganganak, at check-up para sa kalusugan ng kababaihan.",
    bioLong: {
      en: "Dr. Manalo is an obstetrician-gynecologist who guides women through pregnancy, delivery and the weeks after. She handles both normal and caesarean deliveries and also sees women for wellness check-ups. She encourages expecting mothers to start prenatal care early and keep every visit.",
      fil: "Obstetrician-gynecologist si Dr. Manalo na gumagabay sa kababaihan sa pagbubuntis, panganganak at sa mga linggo pagkatapos nito. Humahawak siya ng normal at caesarean na panganganak at tumitingin din sa check-up para sa kalusugan ng kababaihan. Hinihikayat niya ang mga buntis na magsimula ng prenatal care nang maaga at huwag lumiban sa anumang check-up.",
    },
  },
  // doc-09 Bernadette Q. Aceron, Obstetrics & Gynecology, MD, DPOGS
  {
    title: "Obstetrician-Gynecologist", titleFil: "Obstetrician-Gynecologist", specialtyFil: "Obstetrics at Gynecology",
    education: edu("BS Biology"),
    training: [internship, residency("Obstetrics and Gynecology"), { program: "Training in obstetric ultrasound", programFil: "Pagsasanay sa obstetric ultrasound", ...HOSPITAL }],
    expertise: ["High-risk pregnancy monitoring", "Pregnancy ultrasound", "High blood pressure in pregnancy", "Consults in Filipino and English"],
    expertiseFil: ["Pagsubaybay sa high-risk na pagbubuntis", "Ultrasound sa pagbubuntis", "Altapresyon habang buntis", "Konsulta sa Filipino at Ingles"],
    memberships: [],
    conditionSlugs: ["preeclampsia", "pregnancy-care", "anemia", "urinary-tract-infection"],
    bioFil: "Pagsubaybay sa high-risk na pagbubuntis at ultrasound. Konsulta sa Filipino at Ingles.",
    bioLong: {
      en: "Dr. Aceron focuses on pregnancies that need closer watching, such as those with high blood pressure, diabetes or a history of complications. She performs pregnancy ultrasounds and explains each scan to the parents. She consults in Filipino and English and makes sure mothers know which warning signs to watch for at home.",
      fil: "Nakatuon si Dr. Aceron sa mga pagbubuntis na kailangang mas bantayan, gaya ng may altapresyon, diabetes o naunang komplikasyon. Siya ang gumagawa ng ultrasound sa pagbubuntis at ipinaliliwanag ang bawat scan sa mga magulang. Kumokonsulta siya sa Filipino at Ingles at sinisigurong alam ng mga ina ang mga babalang dapat bantayan sa bahay.",
    },
  },
  // doc-10 Emmanuel V. Dimaculangan, General Surgery, MD, FPCS
  {
    title: "General Surgeon", titleFil: "General Surgeon (siruhano)", specialtyFil: "General Surgery (operasyon)",
    education: edu("BS Biology"),
    training: [internship, residency("General Surgery"), { program: "Training in laparoscopic surgery", programFil: "Pagsasanay sa laparoscopic surgery", ...HOSPITAL }],
    expertise: ["Hernia repair", "Gallbladder surgery", "Appendix surgery", "Keyhole (laparoscopic) surgery"],
    expertiseFil: ["Operasyon sa luslos (hernia)", "Operasyon sa apdo (gallbladder)", "Operasyon sa apendiks", "Keyhole (laparoscopic) na operasyon"],
    memberships: [],
    conditionSlugs: ["appendicitis", "gallstones", "hernia"],
    bioFil: "Operasyon sa luslos, apdo at apendiks, kasama ang keyhole (laparoscopic) na operasyon.",
    bioLong: {
      en: "Dr. Dimaculangan is a general surgeon who treats hernias, gallbladder disease and appendicitis. Where it suits the patient, he uses keyhole (laparoscopic) surgery, which can mean smaller scars and a quicker return home. He walks patients through the operation, recovery and follow-up well before the day of surgery.",
      fil: "General surgeon si Dr. Dimaculangan na gumagamot ng luslos (hernia), sakit sa apdo at apendisitis. Kung angkop sa pasyente, gumagamit siya ng keyhole (laparoscopic) na operasyon, na maaaring mangahulugan ng mas maliit na peklat at mas maagang pag-uwi. Ipinaliliwanag niya sa pasyente ang operasyon, paggaling at follow-up bago pa ang araw ng operasyon.",
    },
  },
  // doc-11 Carlo Benedict M. Ilagan, Orthopedic Surgery, MD, FPOA
  {
    title: "Orthopedic Surgeon", titleFil: "Orthopedic Surgeon (siruhano sa buto)", specialtyFil: "Orthopedic Surgery (buto)",
    education: edu("BS Physical Therapy"),
    training: [internship, residency("Orthopedic Surgery")],
    expertise: ["Fractures", "Sports injuries", "Joint pain", "Trauma care"],
    expertiseFil: ["Bali sa buto", "Pinsala sa sports", "Pananakit ng kasukasuan", "Pangangalaga sa trauma"],
    memberships: [],
    // Only one condition in src/lib/conditions.ts matches orthopedics.
    conditionSlugs: ["fractures"],
    bioFil: "Bali sa buto, pinsala sa sports at pananakit ng kasukasuan. Naka-on call para sa mga kaso ng trauma.",
    bioLong: {
      en: "Dr. Ilagan is an orthopedic surgeon who treats broken bones, sports injuries and painful joints. He is on call for trauma cases that arrive through the emergency room. He plans treatment with each patient, from casting and therapy to surgery when it is needed.",
      fil: "Orthopedic surgeon si Dr. Ilagan na gumagamot ng bali sa buto, pinsala sa sports at pananakit ng kasukasuan. Naka-on call siya para sa mga kaso ng trauma na dumarating sa emergency room. Pinaplano niya ang gamutan kasama ang bawat pasyente, mula sa cast at therapy hanggang operasyon kung kailangan.",
    },
  },
  // doc-12 Josefina A. Castillo, Anesthesiology, MD, DPBA
  {
    title: "Anesthesiologist", titleFil: "Anesthesiologist", specialtyFil: "Anesthesiology",
    education: edu("BS Pharmacy"),
    training: [internship, residency("Anesthesiology")],
    expertise: ["Anesthesia for surgery", "Pain relief during labour and delivery", "Check-up before an operation", "Pain care after surgery"],
    expertiseFil: ["Anesthesia para sa operasyon", "Pampawala ng sakit sa panganganak", "Pagsusuri bago ang operasyon", "Pag-alaga sa sakit pagkatapos ng operasyon"],
    memberships: [],
    // Conditions that often need an operation or delivery, where anesthesia is part of care.
    conditionSlugs: ["appendicitis", "gallstones", "hernia", "fractures", "pregnancy-care"],
    bioFil: "Sinisigurong ligtas at hangga't maaari ay walang sakit ang operasyon at panganganak.",
    bioLong: {
      en: "Dr. Castillo is an anesthesiologist who keeps patients safe and comfortable during surgery and childbirth. She meets patients before their procedure to review their health and explain the plan for anesthesia. During and after the operation she closely watches breathing, heart rate and pain.",
      fil: "Anesthesiologist si Dr. Castillo na nagpapanatiling ligtas at komportable ang pasyente sa operasyon at panganganak. Kinakausap niya ang pasyente bago ang prosedyur para suriin ang kalusugan nito at ipaliwanag ang plano sa anesthesia. Habang at pagkatapos ng operasyon, mahigpit niyang binabantayan ang paghinga, tibok ng puso at sakit.",
    },
  },
  // doc-13 Rafael G. Punzalan, Radiology, MD, FPCR
  {
    title: "Radiologist", titleFil: "Radiologist", specialtyFil: "Radiology",
    education: edu("BS Biology"),
    training: [internship, residency("Radiology")],
    expertise: ["X-ray reading", "Ultrasound", "CT scan reading", "Reports to your doctor"],
    expertiseFil: ["Pagbasa ng X-ray", "Ultrasound", "Pagbasa ng CT scan", "Ulat para sa iyong doktor"],
    memberships: [],
    conditionSlugs: ["stroke", "appendicitis", "gallstones", "kidney-stones", "fractures", "thyroid-disorders", "pregnancy-care"],
    bioFil: "Nagbabasa ng X-ray, ultrasound at CT scan at iniuulat ang resulta sa iyong doktor.",
    bioLong: {
      en: "Dr. Punzalan is a radiologist who reads X-ray, ultrasound and CT studies. He sends clear written reports to your doctor, who then explains what they mean for your care. For urgent cases he talks with the emergency team directly so decisions are not delayed.",
      fil: "Radiologist si Dr. Punzalan na nagbabasa ng X-ray, ultrasound at CT scan. Nagpapadala siya ng malinaw na nakasulat na ulat sa iyong doktor, na siyang magpapaliwanag kung ano ang kahulugan nito sa iyong gamutan. Sa mga apurahang kaso, direkta siyang nakikipag-usap sa emergency team para hindi maantala ang pagpapasya.",
    },
  },
  // doc-14 Theresa N. Macalintal, Clinical Pathology, MD, FPSP
  {
    title: "Pathologist", titleFil: "Pathologist", specialtyFil: "Clinical Pathology",
    education: edu("BS Medical Technology"),
    training: [internship, residency("Anatomic and Clinical Pathology")],
    expertise: ["Blood and urine tests", "Tissue (biopsy) reports", "Laboratory quality checks", "Blood typing and cross-matching"],
    expertiseFil: ["Pagsusuri ng dugo at ihi", "Ulat sa tissue (biopsy)", "Quality check ng laboratoryo", "Blood typing at cross-matching"],
    memberships: [],
    conditionSlugs: ["anemia", "dengue", "urinary-tract-infection", "chronic-kidney-disease", "type-2-diabetes", "thyroid-disorders"],
    bioFil: "Pinamumunuan ang laboratoryo at pumipirma sa resulta ng pagsusuri ng dugo, ihi at tissue.",
    bioLong: {
      en: "Dr. Macalintal heads the laboratory and signs out blood, urine and tissue results. She oversees the quality checks that keep results accurate and on time. When a result is urgent, her team calls the requesting doctor right away.",
      fil: "Pinamumunuan ni Dr. Macalintal ang laboratoryo at siya ang pumipirma sa resulta ng pagsusuri ng dugo, ihi at tissue. Binabantayan niya ang mga quality check para tumpak at nasa oras ang resulta. Kapag apurahan ang resulta, agad tinatawagan ng kanyang team ang doktor na humiling nito.",
    },
  },
];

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
      ], { author: "Dr. Antonio L. Marasigan" }),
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
      ], { author: "Dr. Maria Corazon B. Leuterio" }),
    p(6, 24, "Announcement", "HMO desk now open on Saturdays",
      "Our HMO department now accepts letters of authorization on Saturdays from 8:00 AM to 12:00 noon.",
      [
        "To serve members who work on weekdays, the HMO desk at the main lobby is now open on Saturdays from 8:00 AM to 12:00 noon.",
        "Please bring your HMO card and one valid ID. For planned procedures, request your letter of authorization at least two working days ahead.",
      ]),
    p(7, 31, "Community", "Free blood pressure screening for our Masipit neighbours",
      "Our nurses checked the blood pressure and blood sugar of more than 150 of our neighbours in Masipit.",
      [
        "As part of our community outreach, MMCC nurses offered free blood pressure and blood sugar checks to residents living near the hospital in Masipit.",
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

// ---------------------------------------------------------------------------
// VERIFIED FACTS. Each one below is backed by a public source URL, retrieved
// 2026-12-01. Do not add anything here without a source.
// ---------------------------------------------------------------------------

const PH_HOSPITALS = "https://www.philhealth.gov.ph/partners/providers/facilities/accredited/HOSP_093026.pdf";

/** The hospital's own brand line on its graphics and reels (#deliveringvaluedcare). */
export const REAL_TAGLINE = "Delivering Valued Care";
export const REAL_TAGLINE_SOURCE = "https://www.facebook.com/mindoromed";
/** The tagline the first seed shipped with (invented); replaced once by a migration. */
export const OLD_SEED_TAGLINE = "Care that feels like home, open 24 hours.";

/** PhilHealth accredited-hospital list, entry 965: "MINDORO MEDICAL CENTER-CALAPAN, INC. 60 LEVEL 2". */
export const VERIFIED_BEDS = 60;
export const OLD_SEED_BEDS = 47;

export function seedPhones(): Phone[] {
  return [
    { label: "Emergency & main line", labelFil: "Emergency at main line", display: "0917 567 8103", tel: "+639175678103", emergency: true,
      sourceUrl: "https://www.facebook.com/mindoromed" },
    // Kept from the first seed; no public source was found for it on 2026-12-01. Confirm with MMCC.
    { label: "Information", labelFil: "Impormasyon", display: "0917 177 7673", tel: "+639171777673" },
    { label: "Landline", labelFil: "Landline", display: "(043) 738-9085", tel: "+63437389085",
      sourceUrl: "https://ceecares.com/wp-content/uploads/2025/02/List-of-Accredited-Hospital-MediCard.pdf" },
    // Hospital's own BLS training banner (28 Sep 2026): "0917-567-8103 / 0917-146-6633"; also in PhilHealth's YAKAP list.
    { label: "Second mobile line", labelFil: "Ikalawang mobile line", display: "0917 146 6633", tel: "+639171466633",
      sourceUrl: "https://www.facebook.com/photo.php?fbid=1601166502023491" },
    // Hospital's own clinic poster (22 Sep 2026): "FOR APPOINTMENT CONTACT US: 09175678412".
    { label: "Clinic appointments", labelFil: "Appointment sa klinika", display: "0917 567 8412", tel: "+639175678412",
      sourceUrl: "https://www.facebook.com/photo.php?fbid=1595063895967085" },
  ];
}

export function seedAccreditations(): Accreditation[] {
  return [
    {
      id: "philhealth-hospital",
      name: { en: "PhilHealth-accredited hospital", fil: "Akreditadong ospital ng PhilHealth" },
      detail: { en: "Level 2 private hospital, 60 beds. Accreditation valid until 31 December 2026.", fil: "Level 2 na pribadong ospital, 60 kama. May bisa ang akreditasyon hanggang 31 Disyembre 2026." },
      evidenceUrl: PH_HOSPITALS, asOf: "2026-09-30", validUntil: "2026-12-31",
    },
    {
      id: "philhealth-yakap",
      name: { en: "PhilHealth YAKAP clinic", fil: "YAKAP clinic ng PhilHealth" },
      detail: { en: "Accredited for PhilHealth YAKAP (formerly Konsulta), PhilHealth's primary care benefit. Valid until 31 December 2027.", fil: "Akreditado para sa PhilHealth YAKAP (dating Konsulta), ang primary care benefit ng PhilHealth. May bisa hanggang 31 Disyembre 2027." },
      evidenceUrl: "https://www.philhealth.gov.ph/partners/providers/facilities/accredited/YAKAP.pdf", asOf: "2026-09-30", validUntil: "2027-12-31",
    },
    {
      id: "philhealth-gamot",
      name: { en: "PhilHealth GAMOT provider", fil: "GAMOT provider ng PhilHealth" },
      detail: { en: "Accredited for the PhilHealth GAMOT package for outpatient medicines. Valid until 31 December 2026.", fil: "Akreditado para sa GAMOT package ng PhilHealth para sa gamot ng outpatient. May bisa hanggang 31 Disyembre 2026." },
      evidenceUrl: "https://www.philhealth.gov.ph/partners/providers/facilities/accredited/GAMOT.pdf", asOf: "2026-09-30", validUntil: "2026-12-31",
    },
  ];
}

export function seedFacts(): VerifiedFact[] {
  return [
    {
      id: "fact-solar",
      text: { en: "MMCC signed a deal with EEI Power Corporation to install a 605 kWp rooftop solar power system.", fil: "Pumirma ang MMCC ng kasunduan sa EEI Power Corporation para maglagay ng 605 kWp na rooftop solar power system." },
      sourceUrl: "https://www.manilatimes.net/2024/12/06/business/corporate-news/eei-unit-mindoro-hospital-ink-solar-project-deal/2016903",
      sourceName: "The Manila Times", date: "2024-12-06",
    },
    {
      id: "fact-cac-scoring",
      text: { en: "Coronary artery calcium scoring test, announced by the hospital as available.", fil: "Coronary artery calcium scoring test, inanunsiyo ng ospital na available na." },
      sourceUrl: "https://www.facebook.com/reel/531844059414632/",
      sourceName: "MindoroMed on Facebook",
    },
    {
      id: "fact-bls-training",
      text: { en: "Basic Life Support training held at the hospital.", fil: "Basic Life Support training na ginanap sa ospital." },
      sourceUrl: "https://www.facebook.com/photo.php?fbid=1601166502023491",
      sourceName: "MindoroMed on Facebook", date: "2026-09-28",
    },
  ];
}

/**
 * Payers that publicly list MMCC as an accredited provider (checked 2026-12-01).
 * Evidence and logo sources: public/images/hmo/sources.json. HMO logos are trademarks
 * of their owners and are shown only to identify the payer; confirm use with MMCC.
 */
export function seedHmo(): HmoPartner[] {
  const listed = (who: string) => ({ note: `Listed in ${who}'s accredited provider list`, noteFil: `Nakalista sa listahan ng accredited provider ng ${who}` });
  return [
    { id: "hmo-philhealth", name: "PhilHealth", kind: "government", verified: true, logo: "/images/hmo/philhealth.svg", evidenceUrl: PH_HOSPITALS,
      note: "PhilHealth-accredited hospital (Level 2)", noteFil: "Akreditadong ospital ng PhilHealth (Level 2)" },
    // NOT confirmed: Avega shares Intellicare's Agora portal and no Avega-only source names MMCC
    // (sources.json). verified: false keeps it off the public site until the MMCC HMO desk confirms.
    { id: "hmo-avega", name: "Avega Managed Care", kind: "hmo", verified: false, logo: "/images/hmo/avega.png", evidenceUrl: "https://www.avega.com.ph/agora/agoramap",
      note: "To confirm with the MMCC HMO desk", noteFil: "Kukumpirmahin sa HMO desk ng MMCC" },
    { id: "hmo-cocolife", name: "Cocolife Healthcare", kind: "hmo", verified: true, logo: "/images/hmo/cocolife.png",
      evidenceUrl: "https://www.cocolife.com/wp-content/uploads/2026/10/Hospital-List-as-of-Oct-26_Ruth-Alladoas-of-Sep26.csv", ...listed("Cocolife") },
    { id: "hmo-icare", name: "Insular Health Care (iCare)", kind: "hmo", verified: true, logo: "/images/hmo/icare.png",
      evidenceUrl: "https://icare.com.ph/accredited-hospitals-and-clinics/", ...listed("iCare") },
    { id: "hmo-intellicare", name: "Intellicare", kind: "hmo", verified: true, logo: "/images/hmo/intellicare.png",
      evidenceUrl: "https://www.intellicare.com.ph/agora/agoramap", ...listed("Intellicare") },
    { id: "hmo-medicard", name: "MediCard Philippines", kind: "hmo", verified: true, logo: "/images/hmo/medicard.png",
      evidenceUrl: "https://www.medicardphils.com/accredited-providers/", ...listed("MediCard") },
    { id: "hmo-02", name: "Medocare", kind: "hmo", verified: true, logo: "/images/hmo/medocare.png", logoMaxWidth: 120,
      evidenceUrl: "https://www.medocare.ph/providers?field_city_tid=All&field_hospital_tid=8903", ...listed("Medocare") },
    { id: "hmo-01", name: "Pacific Cross", kind: "hmo", verified: true, logo: "/images/hmo/pacific-cross.png",
      evidenceUrl: "https://cdn.prod.website-files.com/685ac8e11e786ddc90278247/6a276aa6f639fc1cda20bfb7_Hospitals%20as%20of%2005%20June%202026_.pdf", ...listed("Pacific Cross") },
    { id: "hmo-wellcare", name: "Wellcare", kind: "hmo", verified: true, logo: "/images/hmo/wellcare.png",
      evidenceUrl: "https://wellcare.ph/Hospital.php", ...listed("Wellcare") },
    { id: "hmo-allianz-pnb-life", name: "Allianz PNB Life", kind: "insurer", verified: true, logo: "/images/hmo/allianz-pnb-life.svg",
      evidenceUrl: "https://www.allianzpnblife.ph/solutions/health/allianz-well/ihp-list.html",
      note: "Health insurance: Allianz Well! International Health Plan network", noteFil: "Health insurance: network ng Allianz Well! International Health Plan" },
  ];
}

/** Placeholder HMO ids from the first seed, removed once by a migration. */
export const OLD_SAMPLE_HMO_IDS = ["hmo-03", "hmo-04", "hmo-05", "hmo-06"];

/**
 * Job openings. No current MMCC posting was found on JobStreet, Indeed, Joblum or
 * Facebook (checked 2026-12-01), so all of these stay SAMPLE (sample: true).
 */
export function seedJobs(now: Date): Job[] {
  const location = "Calapan City, Oriental Mindoro";
  const howToApply = {
    en: "Send your application with the form on this page and attach your CV. Shortlisted applicants are contacted by phone or email.",
    fil: "Ipadala ang inyong aplikasyon gamit ang form sa pahinang ito at ilakip ang inyong CV. Tatawagan o ie-email ang mga mapipili.",
  };
  const job = (j: Omit<Job, "slug" | "location" | "howToApply" | "sample" | "open">): Job => ({
    ...j, slug: slugify(j.title), location, howToApply, open: true, sample: true,
  });
  return [
    job({ id: "job-01", title: "Staff Nurse, Emergency Room", titleFil: "Staff Nurse, Emergency Room", department: "Nursing Service", type: "Full-time", postedAt: daysAgo(now, 5),
      summary: "Join the emergency team on rotating shifts. Triage, assist the ER physician and care for patients under observation.",
      summaryFil: "Sumali sa emergency team sa rotating shift. Mag-triage, tumulong sa ER physician at mag-alaga sa mga pasyenteng inoobserbahan.",
      requirements: ["Registered Nurse with valid PRC licence", "BLS and ACLS certified", "At least one year of hospital experience is an advantage", "Willing to work shifting schedules"],
      requirementsFil: ["Registered Nurse na may balidong PRC license", "May BLS at ACLS certification", "Bentahe ang hindi bababa sa isang taong karanasan sa ospital", "Handang magtrabaho sa shifting na iskedyul"],
      responsibilities: ["Triage patients on arrival and record vital signs", "Assist the ER physician with procedures and resuscitation", "Give medicines and treatments as ordered", "Keep patients and families informed while they wait"],
      responsibilitiesFil: ["Mag-triage ng pasyente pagdating at itala ang vital signs", "Tumulong sa ER physician sa mga prosedyur at resuscitation", "Magbigay ng gamot at gamutan ayon sa utos ng doktor", "Ipaalam sa pasyente at pamilya ang kalagayan habang naghihintay"] }),
    job({ id: "job-02", title: "Medical Technologist", titleFil: "Medical Technologist", department: "Laboratory", type: "Full-time", postedAt: daysAgo(now, 9),
      summary: "Perform routine and special laboratory tests and keep our quality checks on schedule.",
      summaryFil: "Magsagawa ng routine at special na pagsusuri sa laboratoryo at panatilihing nasa iskedyul ang mga quality check.",
      requirements: ["Registered Medical Technologist", "Careful and accurate with records", "Willing to work shifting schedules"],
      requirementsFil: ["Registered Medical Technologist", "Maingat at tumpak sa mga rekord", "Handang magtrabaho sa shifting na iskedyul"],
      responsibilities: ["Collect and process blood, urine and stool samples", "Run and check routine and special tests", "Record and release results accurately", "Follow quality control and safety procedures"],
      responsibilitiesFil: ["Kumuha at magproseso ng sample ng dugo, ihi at dumi", "Magsagawa at magsuri ng routine at special na test", "Itala at ilabas nang tama ang mga resulta", "Sundin ang quality control at mga patakaran sa kaligtasan"] }),
    job({ id: "job-03", title: "Radiologic Technologist", titleFil: "Radiologic Technologist", department: "Imaging", type: "Full-time", postedAt: daysAgo(now, 12),
      summary: "Operate X-ray and CT equipment and help patients feel at ease during their scan.",
      summaryFil: "Mag-operate ng X-ray at CT equipment at tulungang maging panatag ang pasyente habang ini-scan.",
      requirements: ["Registered Radiologic Technologist", "CT experience is an advantage", "Good with patients of all ages"],
      requirementsFil: ["Registered Radiologic Technologist", "Bentahe ang karanasan sa CT", "Mahusay makitungo sa pasyente ng lahat ng edad"],
      responsibilities: ["Position patients and take X-ray and CT images", "Explain each scan and keep patients comfortable", "Follow radiation safety rules", "Prepare images for the radiologist's report"],
      responsibilitiesFil: ["Iposisyon ang pasyente at kumuha ng X-ray at CT image", "Ipaliwanag ang bawat scan at panatilihing komportable ang pasyente", "Sundin ang mga patakaran sa radiation safety", "Ihanda ang mga image para sa ulat ng radiologist"] }),
    job({ id: "job-04", title: "HMO Coordinator", titleFil: "HMO Coordinator", department: "HMO Department", type: "Full-time", postedAt: daysAgo(now, 16),
      summary: "Process letters of authorization, talk to HMO providers and guide members through their coverage.",
      summaryFil: "Magproseso ng letter of authorization, makipag-ugnayan sa mga HMO at gabayan ang mga miyembro tungkol sa kanilang coverage.",
      requirements: ["Graduate of any four-year course", "Experience with HMO or hospital billing preferred", "Clear and friendly communicator"],
      requirementsFil: ["Nagtapos ng anumang apat na taong kurso", "Mas mainam kung may karanasan sa HMO o hospital billing", "Malinaw at magiliw makipag-usap"],
      responsibilities: ["Request and follow up letters of authorization", "Check members' coverage and explain it in plain words", "Coordinate with billing before discharge", "Keep HMO records complete and up to date"],
      responsibilitiesFil: ["Humiling at mag-follow up ng letter of authorization", "Suriin ang coverage ng miyembro at ipaliwanag ito sa simpleng salita", "Makipag-ugnayan sa billing bago ang discharge", "Panatilihing kumpleto at updated ang mga rekord ng HMO"] }),
    job({ id: "job-05", title: "Reliever Pharmacist", titleFil: "Reliever Pharmacist", department: "Pharmacy", type: "Reliever", postedAt: daysAgo(now, 21),
      summary: "Cover shifts at our 24-hour pharmacy, dispense medicines and counsel patients on proper use.",
      summaryFil: "Pumalit sa mga shift sa aming 24 oras na botika, magbigay ng gamot at magpayo sa pasyente sa tamang paggamit nito.",
      requirements: ["Registered Pharmacist", "Available for night and weekend shifts"],
      requirementsFil: ["Registered Pharmacist", "Available sa shift sa gabi at Sabado't Linggo"],
      responsibilities: ["Check and dispense prescriptions", "Counsel patients on how to take their medicines", "Keep stock and records in order"],
      responsibilitiesFil: ["Suriin at ibigay ang mga reseta", "Payuhan ang pasyente kung paano iinumin ang gamot", "Panatilihing maayos ang stock at mga rekord"] }),
  ];
}

export function buildSeed(now = new Date()): Db {
  const docs = doctors();
  return {
    version: 1,
    settings: {
      name: "Mindoro Medical Center-Calapan",
      shortName: "MindoroMed",
      tagline: REAL_TAGLINE,
      taglineSourceUrl: REAL_TAGLINE_SOURCE,
      address: "Strong Republic Nautical Highway, Masipit, Calapan City, Oriental Mindoro",
      landmark: SEED_LANDMARK.en,
      phones: seedPhones(),
      accreditations: seedAccreditations(),
      facts: seedFacts(),
      email: "mindoromedoffice@gmail.com",
      facebook: "https://www.facebook.com/mindoromed",
      mapQuery: "Mindoro Medical Center-Calapan, Masipit, Calapan City",
      visitingHours: "10:00 AM to 12:00 noon and 4:00 PM to 8:00 PM daily. Two visitors per patient at a time.",
      advisory: {
        active: false,
        level: "info",
        text: "Our emergency room, laboratory and pharmacy are open 24 hours through the holidays.",
      },
      stats: [
        { label: "Hours open, every day", value: 24 },
        // 60 beds: PhilHealth list of accredited hospitals, as of 30 Sep 2026 (see seedAccreditations).
        { label: "Patient beds", value: VERIFIED_BEDS },
        // No doctor count: the roster is still sample people. The figures band adds the
        // number of confirmed HMO and insurer partners instead.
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
          { title: "Deposit", text: "For planned admissions without an HMO, a deposit may be asked. Emergency patients are never asked for a deposit before treatment." },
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
    jobs: seedJobs(now),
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
    hmo: seedHmo(),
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
      { id: "story-01", name: "Anna Liza P.", department: "Maternity", rating: 5, sample: true, lang: "en",
        quote: "From the guard at the door to the nurses on the second floor, everyone made me feel I was in good hands. I delivered my first baby here and would come back." },
      { id: "story-02", name: "Mang Ernesto, 67", department: "Emergency", rating: 5, sample: true, lang: "fil",
        quote: "Dinala ako ng anak ko dito ng hatinggabi dahil sa paninikip ng dibdib. Mabilis ang mga doktor at nurse. Buhay ako ngayon dahil sa kanila." },
      { id: "story-03", name: "Grace T.", department: "Pediatrics", rating: 5, sample: true, lang: "en",
        quote: "My son is terrified of needles. The pediatric team turned his vaccination into a game. He left smiling with a sticker." },
      { id: "story-04", name: "Rodel M.", department: "Surgery", rating: 4, sample: true, lang: "en",
        quote: "My gallbladder surgery was explained clearly, including the bill. I was home in two days. The room was spotless." },
    ],
    rooms: [], // beds live in the hospital tables (src/lib/hospital/seed.ts)
    users: [
      user("usr-admin", "Demo Administrator", "admin@mmcc.demo", "admin", "Hospital Administrator"),
      user("usr-nurse", "Demo Nurse Station", "nurse@mmcc.demo", "nurse", "Nurse Supervisor"),
      user("usr-editor", "Demo Editor", "editor@mmcc.demo", "editor", "Communications Officer"),
      user("usr-admitting", "Demo Admitting Clerk", "admitting@mmcc.demo", "admitting", "Admitting and ER Desk"),
      user("usr-billing", "Demo Billing Officer", "billing@mmcc.demo", "billing", "Billing and HMO Officer"),
      user("usr-cashier", "Demo Cashier", "cashier@mmcc.demo", "cashier", "Cashier"),
      ...seedClinicalStaff(),
    ],
    log: [
      { id: "log-seed", at: now.toISOString(), actor: "System", actorType: "system", action: "Loaded sample data", target: "Presentation build" },
    ],
    agentRuns: [],
  };
}
