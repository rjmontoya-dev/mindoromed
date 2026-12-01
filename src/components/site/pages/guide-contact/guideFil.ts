// Filipino copy for the patient guide (db.guide is English only) and the visiting-hours setting.
// Translation of the existing sample text only: no new facts. Keyed by the exact English text,
// so a section an admin rewrites falls back to its English wording (marked lang="en") instead of
// showing a stale translation.
import type { GuideSection } from "@/lib/types";

const FIL: Record<string, string> = {
  // Titles (same wording as the search index, src/lib/searchIndex.ts GUIDE_FIL)
  "Admission steps": "Paano magpa-admit",
  "What to bring": "Ano ang dadalhin",
  "Billing and payment": "Bayarin at pagbabayad",
  "HMO process": "Proseso ng HMO",
  "Visiting hours": "Oras ng dalaw",

  // Intros
  "Being admitted can feel overwhelming. Here is what happens, step by step.": "Nakakakaba ang ma-admit. Narito ang mangyayari, hakbang-hakbang.",
  "Pack light. These are the things that help most.": "Magdala lang ng kaunti. Ito ang mga pinakamakatutulong.",
  "No surprises. You can ask for your running bill at any time.": "Walang sorpresa. Maaari ninyong hingin ang running bill anumang oras.",
  "Our HMO department works with your provider so you can focus on getting well.":
    "Ang aming HMO department ang makikipag-ugnayan sa inyong provider para makapagpagaling kayo nang panatag.",
  "Rest helps healing, so we keep visits short and calm.": "Nakatutulong ang pahinga sa paggaling, kaya maikli at tahimik ang mga dalaw.",

  // Admission
  "Go to the Admitting desk": "Pumunta sa Admitting desk",
  "It is beside the main lobby. Bring your doctor's admitting order, or come through the emergency room.":
    "Nasa tabi ito ng main lobby. Dalhin ang admitting order ng inyong doktor, o dumaan sa emergency room.",
  "Fill in the patient form": "Sagutan ang patient form",
  "A relative can do this for you. We will ask for a valid ID and your HMO card if you have one.":
    "Maaaring kamag-anak ang sumagot nito para sa inyo. Hihingin namin ang valid ID at ang inyong HMO card kung mayroon.",
  "Choose your room": "Pumili ng kuwarto",
  "Our staff will show which room types are free and their rates.": "Ipapakita ng aming staff kung aling uri ng kuwarto ang bakante at ang mga rate nito.",
  "Settle in": "Mag-ayos sa kuwarto",
  "A nurse brings you to your room, checks your vital signs and explains the call button and meal times.":
    "Dadalhin kayo ng nurse sa inyong kuwarto, susuriin ang inyong vital signs, at ipapaliwanag ang call button at oras ng pagkain.",

  // What to bring
  Documents: "Mga dokumento",
  "Valid ID, HMO card, and senior citizen or PWD ID if you have one.": "Valid ID, HMO card, at senior citizen o PWD ID kung mayroon.",
  "Medical records": "Mga medical record",
  "Recent laboratory results, X-rays, and a list of the medicines you take.": "Mga bagong resulta ng laboratoryo, X-ray, at listahan ng mga gamot na iniinom ninyo.",
  "Personal items": "Mga personal na gamit",
  "Comfortable clothes, slippers, toiletries and a phone charger.": "Komportableng damit, tsinelas, toiletries at charger ng telepono.",
  "Leave at home": "Iwan sa bahay",
  "Jewellery, large amounts of cash and other valuables.": "Alahas, malaking halaga ng pera at iba pang mahahalagang gamit.",

  // Billing
  Deposit: "Deposito",
  "For planned admissions without an HMO, a deposit may be asked. Emergency patients are never asked for a deposit before treatment.":
    "Sa nakaplanong admission na walang HMO, maaaring humingi ng deposito. Hindi kailanman hinihingan ng deposito ang emergency patient bago gamutin.",
  "Running bill": "Running bill",
  "Ask the nurse station or billing office for an updated statement any day of your stay.":
    "Humingi ng updated na statement sa nurse station o billing office sa alinmang araw ng inyong pananatili.",
  "Ways to pay": "Paraan ng pagbabayad",
  "Cash, debit or credit card, and e-wallets are accepted at the cashier, which is open 24 hours.":
    "Tinatanggap sa cashier ang cash, debit o credit card, at e-wallet. Bukas ang cashier nang 24 oras.",
  Discounts: "Mga diskwento",
  "Senior citizen and PWD discounts are applied when you present your ID.": "Ibinabawas ang diskwento ng senior citizen at PWD kapag ipinakita ninyo ang inyong ID.",

  // HMO
  "Show your card": "Ipakita ang inyong card",
  "Present your HMO card and a valid ID at the HMO desk in the main lobby.": "Ipakita ang inyong HMO card at valid ID sa HMO desk sa main lobby.",
  Approval: "Pag-apruba",
  "We request a letter of authorization from your HMO. Simple consults take minutes; procedures may take longer.":
    "Kami ang hihingi ng letter of authorization sa inyong HMO. Ilang minuto lang para sa simpleng konsulta; maaaring mas matagal para sa mga procedure.",
  "During your stay": "Habang naka-confine",
  "We update your HMO on your treatment so your coverage keeps pace.": "Inuupdate namin ang inyong HMO tungkol sa inyong gamutan para tuloy-tuloy ang inyong coverage.",
  "Before you go home": "Bago umuwi",
  "Billing shows you what your HMO covered and what, if anything, is left to pay.":
    "Ipapakita ng billing kung ano ang sinagot ng inyong HMO at kung may natitira pang babayaran.",

  // Visiting hours
  "Regular rooms": "Mga regular na kuwarto",
  "10:00 AM to 12:00 noon and 4:00 PM to 8:00 PM daily. Two visitors at a time.":
    "10:00 AM hanggang 12:00 ng tanghali at 4:00 PM hanggang 8:00 PM araw-araw. Dalawang bisita sa isang pagkakataon.",
  "ICU and NICU": "ICU at NICU",
  "11:00 AM to 12:00 noon and 5:00 PM to 6:00 PM. One visitor at a time, immediate family only.":
    "11:00 AM hanggang 12:00 ng tanghali at 5:00 PM hanggang 6:00 PM. Isang bisita sa isang pagkakataon, malapit na pamilya lamang.",
  Watchers: "Mga bantay",
  "One watcher may stay overnight with the patient. Please get a watcher's pass from the nurse station.":
    "Isang bantay ang maaaring magpalipas ng gabi kasama ang pasyente. Kumuha ng watcher's pass sa nurse station.",
  Children: "Mga bata",
  "Children under 12 are discouraged from visiting to protect them from infection.":
    "Hindi hinihikayat ang pagdalaw ng mga batang wala pang 12 taong gulang para maprotektahan sila sa impeksiyon.",

  // settings.visitingHours (seed text)
  "10:00 AM to 12:00 noon and 4:00 PM to 8:00 PM daily. Two visitors per patient at a time.":
    "10:00 AM hanggang 12:00 ng tanghali at 4:00 PM hanggang 8:00 PM araw-araw. Dalawang bisita bawat pasyente sa isang pagkakataon.",
};

/** A string for the page language; `en` is true when a Filipino page shows the English text (mark it lang="en"). */
export type Localized = { text: string; en: boolean };

export function tr(text: string, fil: boolean): Localized {
  if (!fil) return { text, en: false };
  const t = FIL[text.trim()];
  return t ? { text: t, en: false } : { text, en: true };
}

/** lang attribute helper for a Localized string on a Filipino page. */
export const langOf = (l: Localized) => (l.en ? "en" : undefined);

export type LocalGuide = {
  id: string;
  slug: string;
  icon: string;
  title: Localized;
  intro: Localized;
  steps: { title: Localized; text: Localized; en: string }[];
};

/** The guide section in the page language (English fallback per string). `steps[].en` keeps the English title for matching. */
export function localGuide(g: GuideSection, fil: boolean): LocalGuide {
  return {
    id: g.id,
    slug: g.slug,
    icon: g.icon,
    title: tr(g.title, fil),
    intro: tr(g.intro, fil),
    steps: g.steps.map((s) => ({ title: tr(s.title, fil), text: tr(s.text, fil), en: s.title })),
  };
}

/** Icons for the steps of the seeded sections, by position (unknown sections get none). */
export const STEP_ICONS: Record<string, string[]> = {
  "what-to-bring": ["badge", "clipboard", "bag", "x"],
  billing: ["wallet", "receipt", "card", "percent"],
  hmo: ["card", "check", "bed", "receipt"],
  "visiting-hours": ["users", "heart-pulse", "bed", "baby"],
};

/** Splits "First sentence. The rest." so the first sentence can lead (visiting-hours tiles). */
export function firstSentence(text: string): [string, string] {
  const m = /^(.+?[.!?])\s+(.+)$/.exec(text.trim());
  return m ? [m[1], m[2]] : [text, ""];
}
