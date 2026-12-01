/**
 * Filipino text for the seed services, departments and check-up packages (all sample content).
 * db.services / db.departments / db.packages are stored in English only, so the Services and
 * Departments pages look strings up here by their exact English text. Anything an admin renames
 * or adds is not in the map and shows as stored (English). Translation only: no new facts.
 */
import { keepTimes } from "@/lib/format";

const FIL: Record<string, string> = {
  // ---- Services: names
  Laboratory: "Laboratoryo",
  "Specialist Clinics": "Mga klinika ng espesyalista",
  "Inpatient Care": "Pangangalaga sa naka-admit",
  "HMO and Billing": "HMO at Billing",
  // ---- Services: summaries
  "Walk in or call ahead at any hour. A triage nurse sees you first, so the most urgent cases are treated first.":
    "Pumunta o tumawag muna anumang oras. Una kayong titingnan ng triage nurse, para mauna ang pinakamalalang kaso.",
  "Routine and special tests with results released at the laboratory window or through your doctor.":
    "Mga karaniwan at espesyal na test; makukuha ang resulta sa window ng laboratoryo o sa inyong doktor.",
  "X-ray, ultrasound, 2D echo and CT scan read by our radiologist.": "X-ray, ultrasound, 2D echo at CT scan na binabasa ng aming radiologist.",
  "Consult our specialists by schedule. Check the doctors page for clinic days and hours.":
    "Magpakonsulta sa aming mga espesyalista ayon sa iskedyul. Tingnan ang pahina ng mga doktor para sa araw at oras ng klinika.",
  "Wards, semi-private rooms, private rooms and suites, with nurses on every floor day and night.":
    "Ward, semi-private room, private room at suite, may nurse sa bawat palapag araw at gabi.",
  "A dedicated HMO department helps with approvals, and our billing team explains every charge.":
    "May sariling HMO department na tumutulong sa approval, at ipinapaliwanag ng billing team ang bawat singil.",
  // ---- Services: details
  "Triage on arrival": "Triage pagdating",
  "Ambulance bay beside the entrance": "Ambulance bay sa tabi ng pasukan",
  "Blood, urine and stool tests": "Pagsusuri ng dugo, ihi at dumi",
  "Blood typing and cross-matching": "Blood typing at cross-matching",
  "Drug testing": "Drug test",
  "Pre-employment packages": "Mga pre-employment package",
  "Internal medicine and cardiology": "Internal medicine at cardiology",
  "Surgery and orthopedics": "Surgery at orthopedics",
  "Ward and semi-private rooms": "Ward at semi-private room",
  "Private rooms and suites": "Private room at suite",
  "ICU and NICU": "ICU at NICU",
  "Diet and nutrition service": "Serbisyo sa diyeta at nutrisyon",
  "Letter of authorization assistance": "Tulong sa letter of authorization",
  "Itemised statements": "Itemized na statement",
  "Cash, card and e-wallet payments": "Bayad sa cash, card at e-wallet",
  "Discounts for senior citizens and PWD": "Diskuwento para sa senior citizen at PWD",
  // ---- Services: hours
  "24 hours": "24 oras",
  "24 hours for emergencies": "24 oras para sa emergency",
  "6:00 AM to 8:00 PM; on call overnight": "6:00 AM hanggang 8:00 PM; on call sa gabi",
  "Mon to Sat": "Lunes hanggang Sabado",
  "Mon to Sat, 8:00 AM to 5:00 PM; cashier 24 hours": "Lunes hanggang Sabado, 8:00 AM hanggang 5:00 PM; 24 oras ang cashier",

  // ---- Departments: names
  Surgery: "Operasyon (Surgery)",
  "Laboratory and Imaging": "Laboratoryo at Imaging",
  // ---- Departments: hours
  "Open 24 hours, every day": "Bukas 24 oras, araw-araw",
  "Mon to Sat, 8:00 AM to 5:00 PM": "Lunes hanggang Sabado, 8:00 AM hanggang 5:00 PM",
  "Mon to Sat, 9:00 AM to 5:00 PM": "Lunes hanggang Sabado, 9:00 AM hanggang 5:00 PM",
  "Clinics Mon to Fri; operating suite on call 24 hours": "Klinika Lunes hanggang Biyernes; on call 24 oras ang operating suite",
  "Open 24 hours for emergencies; outpatients 6:00 AM to 8:00 PM": "Bukas 24 oras para sa emergency; outpatient 6:00 AM hanggang 8:00 PM",
  // ---- Departments: locations
  "Ground floor, main entrance": "Ground floor, pangunahing pasukan",
  "2nd floor clinics": "Mga klinika sa 2nd floor",
  "Ground floor clinics": "Mga klinika sa ground floor",
  "2nd floor clinics and operating suite": "Mga klinika sa 2nd floor at operating suite",
  // ---- Departments: summaries
  "Doctors and nurses ready at any hour for accidents, sudden illness and urgent care.":
    "Handa ang mga doktor at nurse anumang oras para sa aksidente, biglaang sakit at agarang lunas.",
  "Care for adults, from yearly check-ups to long-term conditions of the heart, lungs and kidneys.":
    "Pangangalaga sa mga adulto, mula sa taunang check-up hanggang sa pangmatagalang sakit sa puso, baga at bato.",
  "Gentle care for newborns, children and teens, with a nursery and newborn intensive care.":
    "Maingat na pangangalaga sa mga bagong silang, bata at tinedyer, may nursery at newborn intensive care.",
  "Support through pregnancy, delivery and every stage of a woman's health.":
    "Kasama ninyo sa pagbubuntis, panganganak at bawat yugto ng kalusugan ng kababaihan.",
  "General and orthopedic surgery in modern operating rooms, with a recovery team beside you.":
    "General at orthopedic surgery sa modernong operating room, kasama ang recovery team sa inyong tabi.",
  "Fast, accurate tests and scans so your doctor can decide with confidence.":
    "Mabilis at tumpak na test at scan para makapagpasya nang may tiwala ang inyong doktor.",
  // ---- Departments: what each covers
  "Trauma and accidents": "Trauma at aksidente",
  "Chest pain and stroke signs": "Pananakit ng dibdib at senyales ng stroke",
  "High fever and dehydration": "Mataas na lagnat at dehydration",
  "Minor surgery and wound care": "Minor surgery at pag-aalaga ng sugat",
  "Ambulance coordination": "Koordinasyon ng ambulansiya",
  "Hypertension and diabetes": "Altapresyon at diabetes",
  "Heart and lung conditions": "Sakit sa puso at baga",
  Infections: "Mga impeksiyon",
  "Executive check-ups": "Executive check-up",
  "Senior care": "Pangangalaga sa senior citizen",
  "Well-baby check-ups": "Check-up ng malusog na sanggol",
  Vaccination: "Bakuna",
  "Childhood illness": "Mga sakit ng bata",
  "Nursery and NICU": "Nursery at NICU",
  "Prenatal check-ups": "Prenatal check-up",
  "Normal and caesarean delivery": "Normal at caesarean na panganganak",
  "Women's wellness": "Kalusugan ng kababaihan",
  "Orthopedics and fractures": "Orthopedics at bali ng buto",
  "Anesthesia and pain care": "Anesthesia at lunas sa pananakit",
  "Post-operative recovery": "Paggaling pagkatapos ng operasyon",
  "Blood chemistry and CBC": "Blood chemistry at CBC",
  "Urinalysis and stool exam": "Urinalysis at stool exam",
  "Ultrasound and 2D echo": "Ultrasound at 2D echo",

  // ---- Packages
  "Adults who want a yearly baseline": "Mga adultong gustong magpa-check-up taon-taon",
  "Ages 40 and up, or with a family history": "Edad 40 pataas, o may kasaysayan nito sa pamilya",
  "Expecting mothers": "Mga nagdadalang-tao",
  "New hires and companies": "Mga bagong empleyado at kompanya",
  "Doctor's consultation": "Konsultasyon sa doktor",
  "Cardiology consultation": "Konsultasyon sa cardiology",
  "Prenatal consultation": "Prenatal na konsultasyon",
  "Blood typing and CBC": "Blood typing at CBC",
  "CBC and urinalysis": "CBC at urinalysis",
  "Physical examination": "Pisikal na pagsusuri",
  "Medical certificate": "Medical certificate (sertipikong medikal)",
};

/**
 * The Filipino text for a seed string when `fil`, otherwise (or when unknown) the stored text.
 * Times keep their AM/PM on the same line ("5:00 PM" never breaks after "5:00").
 */
export function tr(text: string, fil: boolean): string {
  return keepTimes(fil ? (FIL[text] ?? text) : text);
}
