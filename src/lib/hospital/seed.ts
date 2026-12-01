// SAMPLE hospital data for the presentation build: beds, a price list and 40 fictional patients.
// Every name, number, diagnosis and amount here is invented. All rows carry sample = 1.

import "server-only";
import { sql } from "../sqlite";
import type { Db, RoomType } from "../types";
import { getAccount } from "./queries";
import {
  closeOpenMove, insertBed, insertBedMove, insertCharge, insertEncounter, insertLoa, insertPatient, insertPayment, insertPriceItem,
  insertPromissory, newEncounterNo, newHospitalNo, setBed, updateEncounterRow,
} from "./store";
import type { ChargeCategory, PaymentMethod } from "./types";

const SEED_BY = "Sample data";

/* ---------------- Beds ---------------- */

type WardKey = "icu" | "nicu" | "mat" | "ward" | "semi" | "ped" | "pvt" | "suite";

const BED_PLAN: { key: WardKey; floor: number; ward: string; type: RoomType; rate: number; rooms: string[]; beds: number }[] = [
  { key: "icu", floor: 2, ward: "Intensive Care Unit", type: "ICU", rate: 8500, rooms: ["ICU-1", "ICU-2", "ICU-3", "ICU-4"], beds: 1 },
  { key: "nicu", floor: 2, ward: "Newborn Intensive Care", type: "NICU", rate: 7500, rooms: ["NICU-1", "NICU-2", "NICU-3"], beds: 1 },
  { key: "mat", floor: 2, ward: "Maternity Wing", type: "Semi-private", rate: 2200, rooms: ["201", "202", "203", "204"], beds: 2 },
  { key: "ward", floor: 3, ward: "Medical-Surgical Ward", type: "Ward", rate: 1200, rooms: ["301", "302"], beds: 4 },
  { key: "semi", floor: 3, ward: "Medical-Surgical Wing", type: "Semi-private", rate: 2200, rooms: ["305", "306", "307", "308"], beds: 2 },
  { key: "ped", floor: 3, ward: "Pediatric Wing", type: "Private", rate: 3500, rooms: ["311", "312", "313"], beds: 1 },
  { key: "pvt", floor: 4, ward: "Private Wing", type: "Private", rate: 3500, rooms: ["401", "402", "403", "404", "405", "406", "407", "408", "409", "410"], beds: 1 },
  { key: "suite", floor: 4, ward: "Executive Suites", type: "Suite", rate: 6500, rooms: ["411", "412", "413"], beds: 1 },
];

/* ---------------- Price list (sample prices, pesos) ---------------- */

const PRICES: [string, string, ChargeCategory, number, boolean?][] = [
  ["ER-FEE", "Emergency room fee", "er", 1500],
  ["OPD-CONSULT", "Clinic consultation", "consult", 600],
  ["LAB-CBC", "Complete blood count", "lab", 380],
  ["LAB-UA", "Urinalysis", "lab", 180],
  ["LAB-FECAL", "Fecalysis", "lab", 150],
  ["LAB-FBS", "Fasting blood sugar", "lab", 220],
  ["LAB-RBS", "Random blood sugar (bedside)", "lab", 180],
  ["LAB-HBA1C", "HbA1c", "lab", 1200],
  ["LAB-CREA", "Creatinine", "lab", 280],
  ["LAB-NAK", "Sodium and potassium", "lab", 650],
  ["LAB-LIPID", "Lipid profile", "lab", 950],
  ["LAB-NS1", "Dengue NS1 antigen", "lab", 1450],
  ["LAB-PLT", "Platelet count", "lab", 250],
  ["LAB-BT", "Blood typing", "lab", 260],
  ["LAB-TROP", "Troponin I", "lab", 1800],
  ["LAB-CULT", "Blood culture and sensitivity", "lab", 2200],
  ["IMG-CXR", "Chest X-ray (PA)", "imaging", 650],
  ["IMG-XEXT", "X-ray, extremity", "imaging", 750],
  ["IMG-UTZ-ABD", "Whole abdomen ultrasound", "imaging", 2400],
  ["IMG-UTZ-OB", "Pelvic / OB ultrasound", "imaging", 1200],
  ["IMG-CT-HEAD", "CT scan, head (plain)", "imaging", 6500],
  ["IMG-ECG", "12-lead ECG", "imaging", 480],
  ["IMG-ECHO", "2D echocardiogram", "imaging", 3800],
  ["RX-PCM-IV", "Paracetamol 1 g IV", "pharmacy", 220, true],
  ["RX-PCM-TAB", "Paracetamol 500 mg tablet", "pharmacy", 6, true],
  ["RX-CEF", "Ceftriaxone 1 g IV", "pharmacy", 480, true],
  ["RX-AMP", "Ampicillin 500 mg IV", "pharmacy", 160, true],
  ["RX-MET", "Metronidazole 500 mg IV", "pharmacy", 190, true],
  ["RX-OME", "Omeprazole 40 mg IV", "pharmacy", 380, true],
  ["RX-KET", "Ketorolac 30 mg IV", "pharmacy", 140, true],
  ["RX-SALB", "Salbutamol nebule", "pharmacy", 55, true],
  ["RX-PNSS", "Plain NSS 1 L", "pharmacy", 210, true],
  ["RX-D5LR", "D5LR 1 L", "pharmacy", 230, true],
  ["RX-OXY", "Oxytocin 10 IU", "pharmacy", 165, true],
  ["RX-INS", "Regular insulin (per dose)", "pharmacy", 150, true],
  ["RX-AMLO", "Amlodipine 10 mg tablet", "pharmacy", 18, true],
  ["RX-CLOP", "Clopidogrel 75 mg tablet", "pharmacy", 35, true],
  ["RX-ENOX", "Enoxaparin 40 mg", "pharmacy", 650, true],
  ["RX-ORS", "Oral rehydration salts", "pharmacy", 25, true],
  ["SUP-IVSET", "IV set", "supplies", 185, true],
  ["SUP-CANN", "IV cannula", "supplies", 150, true],
  ["SUP-SYR", "Syringe 3 cc", "supplies", 12, true],
  ["SUP-O2", "Oxygen (per hour)", "supplies", 120, true],
  ["SUP-NEB", "Nebulizer kit", "supplies", 260, true],
  ["SUP-DRESS", "Wound dressing set", "supplies", 320, true],
  ["SUP-FOLEY", "Foley catheter set", "supplies", 650, true],
  ["SUP-CAST", "Cast and splint materials", "supplies", 1800, true],
  ["MISC-KIT", "Admission kit", "misc", 450, true],
  ["MISC-MEDCERT", "Medical certificate", "misc", 150],
  ["PROC-NEB", "Nebulization", "procedure", 250],
  ["PROC-SUTURE", "Wound suturing", "procedure", 1500],
  ["PROC-CLOSED", "Closed reduction", "procedure", 4500],
  ["PROC-DR", "Delivery room fee", "procedure", 6000],
  ["PROC-NSD", "Normal delivery package", "procedure", 18000],
  ["PROC-CS", "Caesarean section, hospital charges", "procedure", 42000],
  ["PROC-OR", "Operating room fee", "procedure", 15000],
  ["PROC-NBS", "Newborn screening", "procedure", 1750],
  ["PF-ER", "ER physician's fee", "pf", 800],
  ["PF-ATT", "Attending physician's daily visit", "pf", 1500],
  ["PF-SURG", "Surgeon's fee", "pf", 35000],
  ["PF-ANES", "Anesthesiologist's fee", "pf", 12000],
  ["PF-OB", "Obstetrician's fee, delivery", "pf", 25000],
  ["PF-PED", "Pediatrician's newborn care fee", "pf", 5000],
  ["PF-READ", "Radiologist's reading fee", "pf", 500],
];

/* ---------------- Patient stories ---------------- */

type Pt = [last: string, first: string, middle: string, sex: "F" | "M", birth: string, address: string, extra?: { senior?: true; pwd?: true; hmo?: string; allergies?: string }];
type Pay = { amount: number | "rest"; method: PaymentMethod; hoursBeforeEnd?: number; hoursAfterStart?: number };

type Story = {
  pt: Pt;
  kind: "inpatient" | "er" | "opd" | "discharged" | "er-closed";
  start: number; // hours ago
  stayHours?: number; // discharged and closed visits
  viaEr?: number; // triage level when the visit began in the ER
  ward?: WardKey;
  thenWard?: WardKey; // transferred halfway
  doctor: string;
  complaint: string;
  diagnosis: string;
  once: string[];
  daily?: string[];
  pf?: [string, string][];
  hmo?: { provider: string; requested: number; approved?: number; denied?: true };
  pay?: Pay[];
  promissory?: true; // the family signs a promissory note for what is left
  disposition?: "home" | "transferred";
  condition?: string;
};

const MEDOCARE = "Medocare";
const PACIFIC = "Pacific Cross";

const STORIES: Story[] = [
  // ----- Admitted now -----
  { pt: ["Dela Cruz", "Rosario", "Manalastas", "F", "1951-03-14", "Lalud, Calapan City", { senior: true }], kind: "inpatient", start: 76, viaEr: 2, ward: "pvt", doctor: "doc-05", complaint: "Cough and fever for 4 days, difficulty breathing", diagnosis: "Community-acquired pneumonia, moderate risk", once: ["LAB-CBC", "IMG-CXR", "LAB-CULT", "SUP-IVSET", "SUP-CANN", "MISC-KIT"], daily: ["RX-CEF*2", "RX-PNSS*2", "RX-PCM-IV*2", "SUP-O2*8", "RX-SALB*3", "PF-ATT"] },
  { pt: ["Villanueva", "Paolo", "Reyes", "M", "1988-07-02", "Camilmil, Calapan City", { hmo: PACIFIC }], kind: "inpatient", start: 50, viaEr: 3, ward: "semi", doctor: "doc-03", complaint: "Fever for 5 days, abdominal pain", diagnosis: "Dengue fever with warning signs", once: ["LAB-CBC", "LAB-NS1", "SUP-IVSET", "SUP-CANN", "MISC-KIT"], daily: ["LAB-PLT", "RX-PNSS*2", "RX-PCM-IV*2", "PF-ATT"], hmo: { provider: PACIFIC, requested: 40000, approved: 40000 } },
  { pt: ["Bautista", "Kristine", "Alcantara", "F", "1996-11-20", "Bayanan I, Calapan City", { hmo: MEDOCARE }], kind: "inpatient", start: 22, ward: "mat", doctor: "doc-08", complaint: "Labor pains, 39 weeks pregnant", diagnosis: "Pregnancy uterine, 39 weeks, delivered by normal spontaneous delivery", once: ["LAB-CBC", "LAB-BT", "LAB-UA", "IMG-UTZ-OB", "PROC-DR", "PROC-NSD", "RX-OXY*2", "RX-D5LR*2", "SUP-IVSET", "SUP-CANN", "MISC-KIT"], daily: ["RX-PCM-TAB*4"], pf: [["PF-OB", "doc-08"]], hmo: { provider: MEDOCARE, requested: 30000 }, pay: [{ amount: 5000, method: "cash", hoursAfterStart: 1 }] },
  { pt: ["Ramos", "Baby Boy", "Lacsamana", "M", "", "Sta. Isabel, Calapan City"], kind: "inpatient", start: 44, ward: "nicu", doctor: "doc-07", complaint: "Born at 34 weeks, fast breathing", diagnosis: "Preterm newborn, 34 weeks; respiratory distress", once: ["LAB-CBC", "LAB-CULT", "PROC-NBS"], daily: ["RX-AMP*2", "SUP-O2*12", "PF-ATT"], pf: [["PF-PED", "doc-07"]] },
  { pt: ["Ramos", "Jennifer", "Lacsamana", "F", "1999-01-08", "Sta. Isabel, Calapan City"], kind: "inpatient", start: 46, viaEr: 2, ward: "mat", doctor: "doc-09", complaint: "Preterm labor, 34 weeks", diagnosis: "Post caesarean section for preterm labor, 34 weeks", once: ["LAB-CBC", "LAB-BT", "LAB-UA", "PROC-CS", "PROC-OR", "SUP-FOLEY", "RX-OXY*2", "RX-CEF", "SUP-IVSET", "SUP-CANN", "MISC-KIT"], daily: ["RX-KET*3", "RX-PNSS*2"], pf: [["PF-OB", "doc-09"], ["PF-ANES", "doc-12"]], pay: [{ amount: 20000, method: "cash", hoursAfterStart: 30 }] },
  { pt: ["Santos", "Miguel", "Torres", "M", "2017-05-30", "Guinobatan, Calapan City", { hmo: PACIFIC }], kind: "inpatient", start: 20, viaEr: 3, ward: "ped", doctor: "doc-06", complaint: "Vomiting and watery stools since yesterday", diagnosis: "Acute gastroenteritis with moderate dehydration", once: ["LAB-CBC", "LAB-FECAL", "LAB-NAK", "SUP-IVSET", "SUP-CANN"], daily: ["RX-D5LR*2", "RX-ORS*3", "RX-PCM-IV", "PF-ATT"], hmo: { provider: PACIFIC, requested: 25000, approved: 25000 } },
  { pt: ["Garcia", "Angelo", "Pascual", "M", "2015-09-12", "Suqui, Calapan City"], kind: "inpatient", start: 40, viaEr: 2, ward: "ped", doctor: "doc-06", complaint: "Wheezing and difficulty breathing", diagnosis: "Bronchial asthma in acute exacerbation", once: ["LAB-CBC", "IMG-CXR", "SUP-NEB"], daily: ["RX-SALB*6", "PROC-NEB*4", "SUP-O2*6", "PF-ATT"] },
  { pt: ["Reyes", "Ernesto", "Dimaano", "M", "1958-02-11", "Canubing I, Calapan City", { senior: true }], kind: "inpatient", start: 70, viaEr: 1, ward: "icu", doctor: "doc-03", complaint: "Sudden weakness of the right arm and leg, slurred speech", diagnosis: "Acute ischemic stroke, left middle cerebral artery", once: ["IMG-CT-HEAD", "LAB-CBC", "LAB-NAK", "IMG-ECG", "LAB-RBS", "LAB-LIPID", "SUP-IVSET", "SUP-CANN", "SUP-FOLEY"], daily: ["RX-CLOP", "RX-ENOX", "RX-PNSS*2", "SUP-O2*24", "PF-ATT"], pf: [["PF-READ", "doc-13"]] },
  { pt: ["Aquino", "Lourdes", "Bernabe", "F", "1955-08-23", "Ibaba East, Calapan City", { senior: true, hmo: MEDOCARE }], kind: "inpatient", start: 52, viaEr: 1, ward: "icu", doctor: "doc-04", complaint: "Crushing chest pain and sweating", diagnosis: "Acute coronary syndrome (NSTEMI)", once: ["LAB-TROP", "IMG-ECG", "LAB-CBC", "LAB-LIPID", "LAB-CREA", "IMG-ECHO", "SUP-IVSET", "SUP-CANN"], daily: ["RX-ENOX*2", "RX-CLOP", "RX-AMLO", "SUP-O2*12", "PF-ATT"], hmo: { provider: MEDOCARE, requested: 80000 } },
  { pt: ["Mendoza", "Ramil", "Santiago", "M", "1979-04-17", "Biga, Calapan City", { hmo: PACIFIC }], kind: "inpatient", start: 30, viaEr: 3, ward: "semi", doctor: "doc-10", complaint: "Right lower abdominal pain since last night", diagnosis: "Acute appendicitis, post appendectomy", once: ["LAB-CBC", "LAB-UA", "IMG-UTZ-ABD", "PROC-OR", "RX-CEF", "RX-MET", "SUP-IVSET", "SUP-CANN", "MISC-KIT"], daily: ["RX-KET*3", "RX-PNSS*2", "RX-OME"], pf: [["PF-SURG", "doc-10"], ["PF-ANES", "doc-12"]], hmo: { provider: PACIFIC, requested: 90000, approved: 90000 } },
  { pt: ["Navarro", "Teodoro", "Fajardo", "M", "1962-12-05", "Parang, Calapan City", { senior: true }], kind: "inpatient", start: 26, viaEr: 3, ward: "ward", doctor: "doc-11", complaint: "Fell from a ladder, left wrist pain and swelling", diagnosis: "Closed fracture, left distal radius, after closed reduction", once: ["IMG-XEXT*2", "LAB-CBC", "PROC-CLOSED", "SUP-CAST"], daily: ["RX-KET*3", "PF-ATT"] },
  { pt: ["Flores", "Marites", "Gamboa", "F", "1971-06-19", "Tawiran, Calapan City"], kind: "inpatient", start: 118, ward: "pvt", doctor: "doc-03", complaint: "Wound on the right foot not healing for 2 weeks", diagnosis: "Type 2 diabetes, uncontrolled; infected diabetic foot", once: ["LAB-CBC", "LAB-HBA1C", "LAB-CREA", "LAB-FBS", "LAB-CULT", "IMG-XEXT", "SUP-IVSET", "SUP-CANN", "MISC-KIT"], daily: ["RX-INS*3", "RX-CEF*2", "RX-MET*3", "SUP-DRESS", "LAB-RBS*3", "PF-ATT"], pay: [{ amount: 15000, method: "cash", hoursAfterStart: 2 }, { amount: 10000, method: "ewallet", hoursAfterStart: 72 }] },
  { pt: ["Torres", "Benjamin", "Cabrera", "M", "1949-10-01", "San Vicente North, Calapan City", { senior: true, hmo: MEDOCARE }], kind: "inpatient", start: 94, ward: "suite", doctor: "doc-04", complaint: "Severe headache, blood pressure 210/120", diagnosis: "Hypertensive urgency; chronic kidney disease stage 3", once: ["IMG-ECG", "IMG-ECHO", "LAB-CREA", "LAB-NAK", "LAB-LIPID", "IMG-CXR", "MISC-KIT"], daily: ["RX-AMLO*2", "PF-ATT"], hmo: { provider: MEDOCARE, requested: 30000, approved: 30000 } },
  { pt: ["Pascual", "Janelle", "Robles", "F", "1993-03-27", "Lumangbayan, Calapan City", { hmo: PACIFIC }], kind: "inpatient", start: 64, viaEr: 3, ward: "pvt", doctor: "doc-03", complaint: "Fever with chills and painful urination", diagnosis: "Urinary tract infection with sepsis, improving", once: ["LAB-UA", "LAB-CBC", "LAB-CULT", "LAB-CREA", "SUP-IVSET", "SUP-CANN"], daily: ["RX-CEF", "RX-PNSS*2", "RX-PCM-IV*2", "PF-ATT"], hmo: { provider: PACIFIC, requested: 35000 } },
  { pt: ["Gonzales", "Rodel", "Villamor", "M", "1985-09-09", "Naujan, Oriental Mindoro", { pwd: true }], kind: "inpatient", start: 92, viaEr: 3, ward: "ward", doctor: "doc-03", complaint: "Fever for 7 days, abdominal discomfort", diagnosis: "Typhoid fever", once: ["LAB-CBC", "LAB-CULT", "LAB-UA", "SUP-IVSET", "SUP-CANN"], daily: ["RX-CEF*2", "RX-PNSS*2", "RX-PCM-IV*2", "PF-ATT"] },
  { pt: ["Lim", "Catherine", "Sy", "F", "1990-12-12", "Sto. Niño, Calapan City", { hmo: MEDOCARE }], kind: "inpatient", start: 18, ward: "pvt", doctor: "doc-09", complaint: "Persistent vomiting, 10 weeks pregnant", diagnosis: "Hyperemesis gravidarum, 10 weeks", once: ["LAB-CBC", "LAB-UA", "LAB-NAK", "IMG-UTZ-OB", "SUP-IVSET", "SUP-CANN"], daily: ["RX-D5LR*3", "RX-OME*2", "PF-ATT"], hmo: { provider: MEDOCARE, requested: 20000, approved: 20000 } },
  { pt: ["Ocampo", "Danilo", "Aguirre", "M", "1968-08-15", "Baco, Oriental Mindoro"], kind: "inpatient", start: 48, viaEr: 2, ward: "semi", doctor: "doc-05", complaint: "Worsening shortness of breath for 3 days", diagnosis: "COPD in acute exacerbation", once: ["LAB-CBC", "IMG-CXR", "IMG-ECG", "SUP-NEB"], daily: ["RX-SALB*6", "SUP-O2*12", "RX-CEF", "PROC-NEB*4", "PF-ATT"] },
  { pt: ["Rivera", "Sophia", "Mercado", "F", "2021-02-03", "Masipit, Calapan City", { hmo: PACIFIC }], kind: "inpatient", start: 21, viaEr: 3, ward: "ped", doctor: "doc-06", complaint: "Fever for 3 days, rashes", diagnosis: "Dengue fever without warning signs", once: ["LAB-CBC", "LAB-NS1", "SUP-IVSET", "SUP-CANN"], daily: ["LAB-PLT", "RX-D5LR*2", "RX-PCM-IV", "PF-ATT"], hmo: { provider: PACIFIC, requested: 20000 } },
  { pt: ["Salazar", "Gregorio", "Peña", "M", "1944-05-21", "Victoria, Oriental Mindoro", { senior: true, allergies: "Penicillin" }], kind: "inpatient", start: 23, viaEr: 2, ward: "icu", doctor: "doc-03", complaint: "Fever, confusion and poor appetite", diagnosis: "Pneumonia, high risk; severe dehydration", once: ["LAB-CBC", "IMG-CXR", "LAB-CULT", "LAB-NAK", "LAB-CREA", "SUP-IVSET", "SUP-CANN", "SUP-FOLEY"], daily: ["RX-CEF*2", "RX-PNSS*3", "SUP-O2*24", "PF-ATT"] },
  { pt: ["De Leon", "Mark Anthony", "Jimenez", "M", "2001-10-30", "Bucayao, Calapan City"], kind: "inpatient", start: 45, viaEr: 3, ward: "ward", doctor: "doc-10", complaint: "Deep cut on the right forearm, now swollen and red", diagnosis: "Infected lacerated wound, right forearm (cellulitis)", once: ["PROC-SUTURE", "SUP-DRESS", "LAB-CBC"], daily: ["RX-CEF", "SUP-DRESS", "PF-ATT"] },
  { pt: ["Fernandez", "Maricel", "Tan", "F", "1983-01-25", "Ibaba West, Calapan City", { hmo: PACIFIC }], kind: "inpatient", start: 20, ward: "suite", doctor: "doc-03", complaint: "Easy fatigue and pallor for 2 months", diagnosis: "Anemia work-up; executive check-up", once: ["LAB-CBC", "LAB-LIPID", "LAB-FBS", "LAB-HBA1C", "LAB-CREA", "LAB-UA", "LAB-FECAL", "IMG-CXR", "IMG-ECG", "IMG-UTZ-ABD", "IMG-ECHO", "MISC-KIT"], daily: ["PF-ATT"], hmo: { provider: PACIFIC, requested: 50000, approved: 50000 } },
  { pt: ["Cruz", "Leonardo", "Bautista", "M", "1957-07-07", "Sapul, Calapan City", { senior: true }], kind: "inpatient", start: 41, viaEr: 2, ward: "pvt", doctor: "doc-03", complaint: "Weakness and very little urine for 2 days", diagnosis: "Acute kidney injury from dehydration", once: ["LAB-CREA", "LAB-NAK", "LAB-CBC", "LAB-UA", "IMG-UTZ-ABD", "SUP-IVSET", "SUP-CANN", "SUP-FOLEY"], daily: ["RX-PNSS*3", "LAB-CREA", "PF-ATT"] },

  // ----- In the ER now -----
  { pt: ["Velasco", "Arnel", "Diaz", "M", "1992-02-14", "Lazareto, Calapan City"], kind: "er", start: 0.7, viaEr: 2, doctor: "doc-01", complaint: "Chest pain for 2 hours", diagnosis: "", once: ["IMG-ECG", "LAB-TROP", "LAB-CBC", "SUP-CANN"] },
  { pt: ["Domingo", "Liza Mae", "Rosales", "F", "2004-06-06", "Silonay, Calapan City"], kind: "er", start: 1.5, viaEr: 4, doctor: "doc-01", complaint: "Fever and vomiting for 1 day", diagnosis: "", once: ["LAB-CBC", "RX-PCM-IV"] },
  { pt: ["Morales", "Pedro", "Salonga", "M", "1973-11-11", "Pola, Oriental Mindoro"], kind: "er", start: 0.4, viaEr: 3, doctor: "doc-01", complaint: "Fell from motorcycle, right leg pain and a cut", diagnosis: "", once: ["IMG-XEXT*2", "PROC-SUTURE", "SUP-DRESS", "RX-KET"] },
  { pt: ["Aguilar", "Baby Jane", "Lorenzo", "F", "2023-09-09", "Bayanan II, Calapan City"], kind: "er", start: 0.25, viaEr: 2, doctor: "doc-01", complaint: "High fever and a seizure at home", diagnosis: "", once: [] },

  // ----- Clinic visits today -----
  { pt: ["Panganiban", "Rhea", "Cortez", "F", "1997-04-04", "Masipit, Calapan City"], kind: "opd", start: 5, stayHours: 1.5, doctor: "doc-08", complaint: "Prenatal check-up, 20 weeks", diagnosis: "Pregnancy uterine, 20 weeks, normal", once: ["IMG-UTZ-OB", "LAB-CBC", "LAB-UA"], pay: [{ amount: "rest", method: "cash" }] },
  { pt: ["Esguerra", "Antonio", "Medina", "M", "1960-09-30", "Calero, Calapan City", { senior: true }], kind: "opd", start: 4, stayHours: 1, doctor: "doc-04", complaint: "Follow-up for high blood pressure", diagnosis: "Essential hypertension, controlled", once: ["IMG-ECG", "LAB-LIPID"], pay: [{ amount: "rest", method: "card" }] },
  { pt: ["Lopez", "Hannah", "Guevarra", "F", "2019-12-01", "Lalud, Calapan City"], kind: "opd", start: 1.2, doctor: "doc-06", complaint: "Well-child check and vaccination", diagnosis: "", once: [] },
  { pt: ["Sison", "Victor", "Herrera", "M", "1987-05-05", "Socorro, Oriental Mindoro"], kind: "opd", start: 0.8, doctor: "doc-05", complaint: "Cough for 3 weeks", diagnosis: "", once: ["IMG-CXR"] },

  // ----- Finished in the last week -----
  { pt: ["Mercado", "Felicidad", "Abad", "F", "1950-04-18", "Sta. Cruz, Calapan City", { senior: true }], kind: "discharged", start: 120, stayHours: 97, viaEr: 2, ward: "pvt", doctor: "doc-03", complaint: "Cough and fever", diagnosis: "Community-acquired pneumonia", once: ["LAB-CBC", "IMG-CXR", "SUP-IVSET", "SUP-CANN"], daily: ["RX-CEF*2", "RX-PNSS*2", "PF-ATT"], pay: [{ amount: "rest", method: "cash", hoursBeforeEnd: 1 }], condition: "Improved" },
  { pt: ["Dizon", "Carlo", "Estrada", "M", "1990-08-08", "Comunal, Calapan City", { hmo: PACIFIC }], kind: "discharged", start: 140, stayHours: 50, ward: "semi", doctor: "doc-10", complaint: "Bulge in the right groin", diagnosis: "Inguinal hernia, right, after repair", once: ["LAB-CBC", "PROC-OR", "RX-CEF", "SUP-IVSET"], daily: ["RX-KET*3", "PF-ATT"], pf: [["PF-SURG", "doc-10"], ["PF-ANES", "doc-12"]], hmo: { provider: PACIFIC, requested: 70000, approved: 70000 }, pay: [{ amount: "rest", method: "card", hoursBeforeEnd: 1 }], condition: "Improved" },
  { pt: ["Valdez", "Ana Marie", "Perez", "F", "1995-02-22", "Gulod, Calapan City", { hmo: MEDOCARE }], kind: "discharged", start: 96, stayHours: 46, ward: "mat", doctor: "doc-08", complaint: "Labor pains, term", diagnosis: "Delivered by normal spontaneous delivery, term", once: ["LAB-CBC", "LAB-BT", "PROC-DR", "PROC-NSD", "RX-OXY*2"], daily: ["RX-PCM-TAB*4"], pf: [["PF-OB", "doc-08"]], hmo: { provider: MEDOCARE, requested: 30000, approved: 30000 }, pay: [{ amount: "rest", method: "ewallet", hoursBeforeEnd: 1 }], condition: "Improved" },
  { pt: ["Robles", "Jesus", "Fernando", "M", "1966-01-15", "Tibag, Calapan City"], kind: "discharged", start: 54, stayHours: 50, viaEr: 2, ward: "pvt", doctor: "doc-04", complaint: "Severe headache, blood pressure 220/130", diagnosis: "Hypertensive emergency", once: ["IMG-ECG", "LAB-CREA", "LAB-NAK", "IMG-CT-HEAD", "SUP-IVSET", "SUP-CANN"], daily: ["RX-AMLO*2", "PF-ATT"], pay: [{ amount: 12000, method: "cash", hoursBeforeEnd: 1 }], promissory: true, condition: "Improved" },
  { pt: ["Hernandez", "Kyla", "Bonifacio", "F", "2016-07-27", "Suqui, Calapan City"], kind: "discharged", start: 165, stayHours: 70, viaEr: 3, ward: "pvt", doctor: "doc-06", complaint: "Vomiting and diarrhea", diagnosis: "Acute gastroenteritis", once: ["LAB-CBC", "LAB-FECAL", "SUP-IVSET"], daily: ["RX-D5LR*2", "RX-ORS*3", "PF-ATT"], pay: [{ amount: "rest", method: "cash", hoursBeforeEnd: 1 }], condition: "Recovered" },
  { pt: ["Tolentino", "Rogelio", "Santos", "M", "1953-11-03", "Wawa, Calapan City", { senior: true }], kind: "discharged", start: 168, stayHours: 118, viaEr: 1, ward: "icu", thenWard: "pvt", doctor: "doc-04", complaint: "Shortness of breath and leg swelling", diagnosis: "Congestive heart failure, decompensated", once: ["IMG-ECG", "IMG-ECHO", "IMG-CXR", "LAB-CREA", "LAB-NAK", "SUP-IVSET", "SUP-CANN", "SUP-FOLEY"], daily: ["RX-ENOX", "SUP-O2*12", "PF-ATT"], pay: [{ amount: "rest", method: "card", hoursBeforeEnd: 1 }], condition: "Improved" },
  { pt: ["Javier", "Noemi", "Castro", "F", "1981-09-17", "Bulusan, Calapan City", { hmo: PACIFIC }], kind: "discharged", start: 115, stayHours: 70, viaEr: 3, ward: "semi", doctor: "doc-03", complaint: "Fever for 4 days", diagnosis: "Dengue fever without warning signs", once: ["LAB-CBC", "LAB-NS1", "SUP-IVSET"], daily: ["LAB-PLT", "RX-PNSS*2", "PF-ATT"], hmo: { provider: PACIFIC, requested: 25000, approved: 20000 }, pay: [{ amount: "rest", method: "ewallet", hoursBeforeEnd: 1 }], condition: "Recovered" },
  { pt: ["Bernardo", "Efren", "Lacson", "M", "1999-03-03", "Ilaya, Calapan City"], kind: "er-closed", start: 50, stayHours: 2, viaEr: 4, doctor: "doc-02", complaint: "Cut on the left hand from a knife", diagnosis: "Lacerated wound, left hand", once: ["PROC-SUTURE", "SUP-DRESS"], pay: [{ amount: "rest", method: "cash", hoursBeforeEnd: 0.2 }], disposition: "home" },
  { pt: ["Macaraeg", "Lilibeth", "Navarro", "F", "1975-05-12", "Puerto Galera, Oriental Mindoro"], kind: "er-closed", start: 74, stayHours: 3, viaEr: 1, doctor: "doc-02", complaint: "Head injury after a vehicle collision, drowsy", diagnosis: "Head injury; for neurosurgery at a tertiary hospital", once: ["IMG-CT-HEAD", "LAB-CBC", "SUP-IVSET", "SUP-CANN"], pf: [["PF-ER", "doc-02"]], disposition: "transferred" },
  { pt: ["Quiambao", "Fernando", "Rivera", "M", "1958-12-24", "Balingayan, Calapan City", { senior: true, hmo: PACIFIC }], kind: "discharged", start: 150, stayHours: 74, ward: "suite", doctor: "doc-10", complaint: "Recurrent right upper abdominal pain", diagnosis: "Gallstones, after cholecystectomy", once: ["LAB-CBC", "IMG-UTZ-ABD", "PROC-OR", "RX-CEF", "SUP-IVSET", "SUP-CANN"], daily: ["RX-KET*3", "RX-OME", "PF-ATT"], pf: [["PF-SURG", "doc-10"], ["PF-ANES", "doc-12"]], hmo: { provider: PACIFIC, requested: 60000, approved: 60000 }, pay: [{ amount: "rest", method: "cash", hoursBeforeEnd: 1 }], condition: "Improved" },
];

/* ---------------- Seeding ---------------- */

const HOUR = 3_600_000;

function parseCode(code: string): [string, number] {
  const [c, q] = code.split("*");
  return [c, q ? Number(q) : 1];
}

export function seedHospital(site: Db, nowMs = Date.now()) {
  const at = (hoursAgo: number) => new Date(nowMs - hoursAgo * HOUR).toISOString();

  // Beds
  const beds: { id: string; code: string; key: WardKey; type: RoomType }[] = [];
  for (const w of BED_PLAN) {
    for (const room of w.rooms) {
      for (let b = 0; b < w.beds; b++) {
        const code = w.beds > 1 ? `${room}-${String.fromCharCode(65 + b)}` : room;
        const id = `bed-${code.toLowerCase()}`;
        insertBed({ id, code, room, floor: w.floor, ward: w.ward, type: w.type, status: "available", note: "", encounterId: null, dailyRate: w.rate * 100, updatedAt: at(30), updatedBy: SEED_BY, sample: true });
        beds.push({ id, code, key: w.key, type: w.type });
      }
    }
  }

  // Price list
  const items = new Map<string, { id: string; name: string; category: ChargeCategory; price: number; vatable: boolean }>();
  for (const [code, name, category, pesos, vatable] of PRICES) {
    const item = { id: `item-${code.toLowerCase()}`, code, name, category, price: pesos * 100, vatable: !!vatable, active: true, sample: true };
    insertPriceItem(item);
    items.set(code, item);
  }

  // Beds per story: current patients first, then finished stays on beds nobody else uses.
  const taken = new Set<string>();
  const pick = (key: WardKey) => {
    const bed = beds.find((b) => b.key === key && !taken.has(b.id));
    if (!bed) throw new Error(`No free sample bed for ${key}`);
    taken.add(bed.id);
    return bed.id;
  };
  const bedFor = new Map<Story, string[]>();
  for (const s of STORIES.filter((x) => x.kind === "inpatient")) bedFor.set(s, [pick(s.ward!)]);
  for (const s of STORIES.filter((x) => x.kind === "discharged")) bedFor.set(s, [pick(s.ward!), ...(s.thenWard ? [pick(s.thenWard)] : [])]);

  const doctors = new Set(site.doctors.map((d) => d.id));
  const ordered = [...STORIES].sort((a, b) => b.start - a.start);

  for (const s of ordered) {
    const [lastName, firstName, middleName, sex, birthRaw, address, extra = {}] = s.pt;
    const startMs = nowMs - s.start * HOUR;
    const birthDate = birthRaw || new Date(startMs).toISOString().slice(0, 10);
    const year = new Date(startMs).getFullYear();
    const patient = insertPatient({
      hospitalNo: newHospitalNo(year), lastName, firstName, middleName, sex, birthDate, civilStatus: "", phone: `0917 000 ${String(1000 + ordered.indexOf(s) * 37).slice(-4)}`,
      address, emergencyName: `${["Maria", "Jose", "Ana", "Ramon", "Lito", "Cora"][ordered.indexOf(s) % 6]} ${lastName}`, emergencyPhone: `0918 000 ${String(2000 + ordered.indexOf(s) * 41).slice(-4)}`,
      emergencyRelation: ["Spouse", "Son", "Daughter", "Mother", "Father", "Sibling"][ordered.indexOf(s) % 6],
      seniorId: extra.senior ? `SC-CAL-${10000 + ordered.indexOf(s) * 113}` : "", pwdId: extra.pwd ? `PWD-04-${20000 + ordered.indexOf(s) * 71}` : "",
      hmoProvider: extra.hmo ?? "", hmoMemberNo: extra.hmo ? `${extra.hmo === PACIFIC ? "PCX" : "MDC"}-${300000 + ordered.indexOf(s) * 997}` : "",
      allergies: extra.allergies ?? "", createdAt: new Date(startMs).toISOString(), createdBy: SEED_BY, sample: true,
    });

    const isInpatient = s.kind === "inpatient" || s.kind === "discharged";
    const type = isInpatient ? "INPATIENT" : s.kind === "opd" ? "OPD" : "ER";
    const finished = s.kind === "discharged" || s.kind === "er-closed" || (s.kind === "opd" && s.stayHours !== undefined);
    const endMs = finished ? Math.min(nowMs - 5 * 60_000, startMs + (s.stayHours ?? 1) * HOUR) : null;
    const admitMs = isInpatient ? startMs + (s.viaEr ? 2 * HOUR : 0.3 * HOUR) : null;
    if (!doctors.has(s.doctor)) throw new Error(`Unknown sample doctor ${s.doctor}`);

    const enc = insertEncounter({
      encNo: newEncounterNo(s.viaEr ? "ER" : type, year), patientId: patient.id, type, status: "open",
      startedAt: new Date(startMs).toISOString(), admittedAt: admitMs ? new Date(admitMs).toISOString() : null, endedAt: null,
      doctorId: s.doctor, chiefComplaint: s.complaint, triageLevel: s.viaEr ?? null, erDisposition: s.viaEr && isInpatient ? "admitted" : "",
      diagnosis: s.diagnosis, bedId: null, discountType: extra.senior ? "senior" : extra.pwd ? "pwd" : "none",
      discountIdNo: patient.seniorId || patient.pwdId, dischargeCondition: "", dischargeNotes: "", createdBy: SEED_BY, sample: true,
    });

    // Beds and transfers
    const bedIds = bedFor.get(s) ?? [];
    if (isInpatient && bedIds.length) {
      const moves = bedIds.map((bedId, i) => {
        const span = ((endMs ?? nowMs) - admitMs!) / bedIds.length;
        return { bedId, from: admitMs! + i * span, to: i < bedIds.length - 1 ? admitMs! + (i + 1) * span : endMs };
      });
      for (const m of moves) insertBedMove({ encounterId: enc.id, bedId: m.bedId, fromAt: new Date(m.from).toISOString(), toAt: m.to ? new Date(m.to).toISOString() : null, reason: m === moves[0] ? "Admission" : "Transfer" });
      const current = moves[moves.length - 1].bedId;
      if (s.kind === "inpatient") {
        updateEncounterRow(enc.id, { status: "admitted", bedId: current });
        setBed(current, { status: "occupied", encounterId: enc.id, at: new Date(moves[moves.length - 1].from).toISOString(), by: "Admitting" });
      }
    }

    // Charges
    const charge = (code: string, whenMs: number) => {
      const [c, qty] = parseCode(code);
      const item = items.get(c);
      if (!item) throw new Error(`Unknown sample item ${c}`);
      insertCharge({
        encounterId: enc.id, itemId: item.id, description: item.name, category: item.category, qty, unitPrice: item.price, amount: qty * item.price,
        vatable: item.vatable, doctorId: item.category === "pf" ? s.doctor : "", chargedAt: new Date(whenMs).toISOString(), chargedBy: SEED_BY,
      });
    };
    if (s.viaEr || s.kind === "er" || s.kind === "er-closed") charge("ER-FEE", startMs + 5 * 60_000);
    if (s.kind === "opd") charge("OPD-CONSULT", startMs + 10 * 60_000);
    s.once.forEach((code, i) => charge(code, startMs + (20 + i * 7) * 60_000));
    if (s.daily && admitMs) {
      const lastMs = endMs ?? nowMs;
      for (let day = 0; admitMs + day * 24 * HOUR + 6 * HOUR <= lastMs || day === 0; day++) {
        s.daily.forEach((code, i) => charge(code, Math.min(lastMs - 60_000, admitMs + day * 24 * HOUR + (6 + i * 0.25) * HOUR)));
      }
    }
    for (const [code, doctorId] of s.pf ?? []) {
      const item = items.get(code)!;
      insertCharge({ encounterId: enc.id, itemId: item.id, description: item.name, category: "pf", qty: 1, unitPrice: item.price, amount: item.price, vatable: false, doctorId, chargedAt: new Date(startMs + 3 * HOUR).toISOString(), chargedBy: SEED_BY });
    }

    // HMO letter of authorization
    if (s.hmo) {
      insertLoa({
        encounterId: enc.id, provider: s.hmo.provider, memberNo: patient.hmoMemberNo, loaNo: s.hmo.approved ? `LOA-${s.hmo.provider === PACIFIC ? "PC" : "MD"}-${50000 + ordered.indexOf(s) * 311}` : "",
        status: s.hmo.approved ? "approved" : "requested", requestedAmount: s.hmo.requested * 100, approvedAmount: (s.hmo.approved ?? 0) * 100,
        requestedAt: new Date(startMs + 1.5 * HOUR).toISOString(), decidedAt: s.hmo.approved ? new Date(startMs + 4 * HOUR).toISOString() : null, notes: "", createdBy: SEED_BY,
      });
    }

    // Close finished stays before settling, so room and board is counted to the end.
    if (endMs) updateEncounterRow(enc.id, { endedAt: new Date(endMs).toISOString() });

    // Payments
    for (const p of s.pay ?? []) {
      const when = p.hoursAfterStart !== undefined ? startMs + p.hoursAfterStart * HOUR : (endMs ?? nowMs) - (p.hoursBeforeEnd ?? 0.5) * HOUR;
      let amount = p.amount === "rest" ? getAccount(enc.id)!.soa.balance : p.amount * 100;
      if (s.promissory) amount = Math.min(amount, getAccount(enc.id)!.soa.balance);
      if (amount > 0) insertPayment({ encounterId: enc.id, amount, method: p.method, reference: p.method === "cash" ? "" : `REF-${100000 + ordered.indexOf(s) * 53}`, payer: `${firstName} ${lastName}`, receivedAt: new Date(when).toISOString(), receivedBy: "Sample Cashier" });
    }
    if (s.promissory) {
      const balance = getAccount(enc.id)!.soa.balance;
      if (balance > 0) {
        const due = new Date(nowMs + 30 * 24 * HOUR).toISOString().slice(0, 10);
        insertPromissory({ encounterId: enc.id, amount: balance, dueDate: due, guarantorName: `${patient.emergencyName}`, guarantorPhone: patient.emergencyPhone, guarantorRelation: patient.emergencyRelation, createdAt: new Date(endMs! - 0.5 * HOUR).toISOString(), createdBy: "Sample Billing", status: "open" });
      }
    }

    // Final status
    if (s.kind === "discharged") {
      closeOpenMove(enc.id, new Date(endMs!).toISOString());
      updateEncounterRow(enc.id, { status: "discharged", dischargeCondition: s.condition ?? "Improved", dischargeNotes: "Take medicines as prescribed. Follow up at the clinic in one week." });
      const last = bedIds[bedIds.length - 1];
      const recent = nowMs - endMs! < 8 * HOUR;
      setBed(last, { status: recent ? "cleaning" : "available", note: recent ? "Cleaning after discharge" : "", at: new Date(endMs!).toISOString(), by: recent ? "Nurse station" : "Housekeeping" });
    } else if (s.kind === "er-closed") {
      updateEncounterRow(enc.id, { status: "closed", erDisposition: s.disposition ?? "home" });
    } else if (s.kind === "opd" && endMs) {
      updateEncounterRow(enc.id, { status: "closed" });
    }
  }

  // A few empty beds with other statuses so the board shows every state.
  const setIfFree = (id: string, b: Parameters<typeof setBed>[1]) => {
    const row = sql().prepare("SELECT encounter_id FROM beds WHERE id = ?").get(id) as { encounter_id: string | null } | undefined;
    if (row && !row.encounter_id) setBed(id, b);
  };
  setIfFree("bed-408", { status: "maintenance", note: "Aircon servicing", at: at(5), by: "Engineering" });
  setIfFree("bed-409", { status: "reserved", note: "Held for a scheduled caesarean section tomorrow", at: at(3), by: "Admitting" });
  setIfFree("bed-302-c", { status: "reserved", note: "Held for an ER patient awaiting admission", at: at(0.5), by: "Admitting" });
  setIfFree("bed-307-a", { status: "cleaning", note: "Terminal cleaning", at: at(4), by: "Housekeeping" });
}

/** Removes sample patients and everything attached to them, and frees their beds. Beds and prices stay. */
export function wipeSampleHospital() {
  const db = sql();
  const encs = "SELECT id FROM encounters WHERE sample = 1";
  db.exec(`UPDATE beds SET status = 'available', encounter_id = NULL, note = '' WHERE encounter_id IN (${encs})`);
  for (const t of ["claim_drafts", "discharge_packets", "med_given", "clinical_notes", "vitals", "orders", "promissory_notes", "payments", "loas", "charges", "bed_moves"]) db.exec(`DELETE FROM ${t} WHERE encounter_id IN (${encs})`);
  db.exec("DELETE FROM encounters WHERE sample = 1");
  db.exec("DELETE FROM patients WHERE sample = 1 AND id NOT IN (SELECT patient_id FROM encounters)");
}

export const SAMPLE_PATIENT_COUNT = STORIES.length;
