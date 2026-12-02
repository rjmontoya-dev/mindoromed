// Page text the CMS can edit: the banner (hero) words on each main public page.
// Client-safe: the admin editor imports the defaults to show them as placeholders.
//
// Each field has an English and a Filipino default. Staff edits are stored in db.pageText
// ("<page>.<field>" -> { en?, fil? }); an empty edit falls back to the default here.
// In headlines, words wrapped in *stars* at the end are the highlighted (yellow) words.

export type PageTextField = {
  key: string;
  label: string;
  help?: string;
  /** Long text: shown as a textarea in the editor. */
  long?: boolean;
  /** A headline: *stars* around the last words mark the highlight. */
  headline?: boolean;
  /** Part of the page the field belongs to (the editor shows one card per group). */
  group?: string;
  en: string;
  fil: string;
};

export type PageTextPage = {
  key: string;
  label: string;
  path: string;
  /** Shown on every page (the footer): listed under Shared content, not Pages. */
  shared?: boolean;
  fields: PageTextField[];
};

const BANNER = "Banner (top of the page)";
const kicker = (en: string, fil: string): PageTextField => ({
  key: "kicker",
  label: "Small label above the headline",
  group: BANNER,
  en,
  fil,
});
const title = (en: string, fil: string): PageTextField => ({
  key: "title",
  label: "Headline",
  help: "Put *stars* around the last word or words to highlight them in yellow.",
  headline: true,
  group: BANNER,
  en,
  fil,
});
const lead = (en: string, fil: string, help?: string): PageTextField => ({
  key: "lead",
  label: "Intro paragraph",
  long: true,
  help,
  group: BANNER,
  en,
  fil,
});

type Pair = [en: string, fil: string];
/**
 * A section heading further down a page: fields "<id>.kicker", "<id>.title" and (when the intro is
 * plain text) "<id>.lead". `id` is the section's id in the page code; read them with sectionText().
 */
function section(
  id: string,
  group: string,
  k: Pair,
  t: Pair,
  l?: Pair,
): PageTextField[] {
  const out: PageTextField[] = [
    { key: `${id}.kicker`, label: "Small label", group, en: k[0], fil: k[1] },
    {
      key: `${id}.title`,
      label: "Heading",
      help: "Put *stars* around the last word or words to highlight them in yellow.",
      headline: true,
      group,
      en: t[0],
      fil: t[1],
    },
  ];
  if (l)
    out.push({
      key: `${id}.lead`,
      label: "Intro",
      long: true,
      group,
      en: l[0],
      fil: l[1],
    });
  return out;
}

export const PAGE_TEXT: PageTextPage[] = [
  {
    key: "home",
    label: "Home",
    path: "/",
    fields: [
      {
        key: "place",
        label: "Place name beside the tagline",
        group: BANNER,
        en: "Calapan City",
        fil: "Lungsod ng Calapan",
      },
      {
        key: "line1",
        label: "Headline, line 1",
        group: BANNER,
        en: "Hospital care,",
        fil: "Alagang ospital,",
      },
      {
        key: "line2",
        label: "Headline, line 2",
        group: BANNER,
        en: "close to home,",
        fil: "malapit sa tahanan,",
      },
      {
        key: "line3",
        label: "Headline, line 3 (yellow)",
        group: BANNER,
        en: "open 24 hours.",
        fil: "bukas 24 oras.",
      },
      {
        key: "line3alt",
        group: BANNER,
        label: "Line 3, alternate words",
        help: "Typed in and out before line 3 settles. Keep it short. Leave empty to turn the typing off.",
        en: "in Masipit.",
        fil: "sa Masipit.",
      },
      ...section(
        "start",
        "Start here (box under the banner)",
        ["Start here", "Magsimula rito"],
        ["How can we help *you?*", "Paano namin kayo *matutulungan?*"],
        ["Choose what you need.", "Piliin ang kailangan ninyo."],
      ),
      ...section(
        "story",
        "Your visit, step by step (navy story)",
        ["Your visit, step by step", "Ang inyong pagbisita, hakbang-hakbang"],
        [
          "What happens when you come to *MMCC*",
          "Ano ang aasahan pagpunta ninyo sa *MMCC*",
        ],
      ),
      ...section(
        "chapter1",
        "Story step 1: Emergency",
        ["Emergency, 24/7", "Emergency, bukas 24/7"],
        ["Come straight in, *any hour.*", "Dumiretso, kahit *anong oras.*"],
      ),
      ...section(
        "chapter2",
        "Story step 2: Doctors",
        ["Doctors and clinics", "Mga doktor at klinika"],
        [
          "See a specialist without *crossing the sea.*",
          "Magpatingin sa espesyalista nang hindi *tumatawid ng dagat.*",
        ],
      ),
      ...section(
        "chapter3",
        "Story step 3: Tests",
        ["Tests and departments", "Mga test at departamento"],
        [
          "Your tests, in *the same building.*",
          "Ang inyong mga test, sa *iisang gusali.*",
        ],
      ),
      ...section(
        "chapter4",
        "Story step 4: HMO",
        ["HMO and PhilHealth", "HMO at PhilHealth"],
        [
          "Bring your card. We *handle the paperwork.*",
          "Dalhin ang inyong card. Kami na ang *bahala sa papeles.*",
        ],
      ),
      ...section(
        "hmo",
        "HMO partners",
        ["HMO partners", "Mga HMO partner"],
        [
          "Use your HMO *or PhilHealth here*",
          "Gamitin dito ang inyong HMO *o PhilHealth*",
        ],
      ),
      ...section(
        "packages",
        "Check-up packages",
        ["Check-up packages", "Mga check-up package"],
        ["Stay ahead of *your health*", "Unahan ang *inyong kalusugan*"],
        [
          "Consultation and tests bundled into one visit. Call us for rates and schedules.",
          "Mga package na pinagsama ang konsulta at mga test. Tumawag para sa presyo at iskedyul.",
        ],
      ),
      ...section(
        "visit",
        "Visit us (map)",
        ["Visit us", "Bisitahin kami"],
        ["Find us in Masipit, Calapan", "Nasa Masipit, Calapan kami"],
      ),
    ],
  },
  {
    key: "about",
    label: "About",
    path: "/about",
    fields: [
      kicker("About MMCC", "Tungkol sa MMCC"),
      title(
        "A hospital that feels like *home*",
        "Ospital na *tahanan ng malasakit*",
      ),
      lead(
        "Mindoro Medical Center-Calapan is a private hospital on the Strong Republic Nautical Highway in Masipit, Calapan City. We are open 24 hours, with an emergency room, specialist clinics, laboratory and imaging, and our own HMO department.",
        "Ang Mindoro Medical Center-Calapan ay isang pribadong ospital sa Strong Republic Nautical Highway, Masipit, Lungsod ng Calapan. Bukas kami 24 oras na may emergency room, mga specialist clinic, laboratoryo at imaging, at sariling HMO department.",
      ),
      ...section(
        "record",
        "On the record",
        ["On the record", "Nakatala"],
        ["Facts you can *check*", "Mga datos na *masusuri ninyo*"],
        [
          "From PhilHealth's lists, news reports and the hospital's own posts, each linked to its source.",
          "Mula sa mga listahan ng PhilHealth, mga balita at sariling mga post ng ospital, may link sa bawat pinagmulan.",
        ],
      ),
      ...section(
        "mission",
        "Mission",
        ["Our mission", "Aming misyon"],
        ["Our mission and *emblem*", "Ang aming misyon at *sagisag*"],
      ),
      ...section(
        "promises",
        "Promises",
        ["What makes us different", "Ang nagpapaiba sa amin"],
        [
          "Four promises to *every patient*",
          "Apat na pangako sa *bawat pasyente*",
        ],
      ),
      ...section(
        "story",
        "Our story",
        ["Our story", "Aming kuwento"],
        [
          "From blessing day *to today*",
          "Mula sa pagbabasbas *hanggang ngayon*",
        ],
        [
          "A young hospital on the Nautical Highway, and what it has done since opening on March 11, 2024.",
          "Bagong ospital sa Nautical Highway, at ang mga nagawa nito mula nang magbukas noong Marso 11, 2024.",
        ],
      ),
      ...section(
        "building",
        "Our building",
        ["Our building", "Ang aming gusali"],
        ["Our home in *Calapan*", "Ang aming tahanan sa *Calapan*"],
        [
          "The hospital on the Strong Republic Nautical Highway in Masipit, beside the rice fields.",
          "Ang ospital sa tabi ng Strong Republic Nautical Highway sa Masipit, katabi ng mga palayan.",
        ],
      ),
    ],
  },
  {
    key: "services",
    label: "Services",
    path: "/services",
    fields: [
      kicker("Services", "Mga serbisyo"),
      title(
        "Everything you need, *under one roof*",
        "Lahat ng kailangan, sa *iisang ospital*",
      ),
      lead(
        "From the emergency room to recovery in your room, we're with you every step. Pick a service below to see its hours and what it includes.",
        "Mula sa emergency room hanggang sa paggaling sa inyong kuwarto, kasama namin kayo. Piliin ang serbisyo sa ibaba para makita ang oras at kung ano ang kasama.",
      ),
      ...section(
        "offer",
        "What we offer",
        ["What we offer", "Ang aming iniaalok"],
        [
          "Care for every step of *your visit*",
          "Alaga sa bawat hakbang ng *inyong pagbisita*",
        ],
        [
          "The emergency room never closes. For everything else, check the hours on each card before you come.",
          "Laging bukas ang emergency room. Para sa ibang serbisyo, tingnan ang oras sa bawat card bago pumunta.",
        ],
      ),
      ...section(
        "conditions",
        "Health conditions",
        ["Health conditions", "Mga kondisyon"],
        [
          "Understand it before *your visit*",
          "Alamin muna, *bago magpatingin*",
        ],
      ),
      ...section(
        "hmo-partners",
        "HMO and PhilHealth",
        ["HMO and PhilHealth", "HMO at PhilHealth"],
        [
          "Use your HMO *or PhilHealth here*",
          "Gamitin dito ang inyong HMO *o PhilHealth*",
        ],
      ),
      ...section(
        "packages",
        "Check-up packages",
        ["Check-up packages", "Mga check-up package"],
        [
          "One visit, a *complete check-up*",
          "Isang bisita, *kumpletong check-up*",
        ],
      ),
    ],
  },
  {
    key: "departments",
    label: "Departments",
    path: "/departments",
    fields: [
      kicker("Departments", "Mga departamento"),
      title(
        "Our departments, one *promise of care*",
        "Ang aming mga departamento, *iisang pangako*",
      ),
      lead(
        "See what each department covers, where to find it, and when it is open. Pick a department below to jump straight to it.",
        "Alamin kung ano ang saklaw ng bawat departamento, saan ito makikita at kailan ito bukas. Piliin ang departamento sa ibaba.",
      ),
    ],
  },
  {
    key: "doctors",
    label: "Doctors",
    path: "/doctors",
    fields: [
      kicker("Find a doctor", "Mga doktor"),
      title("Find the *right doctor*", "Hanapin ang *tamang doktor*"),
      lead(
        "Search by name, department or specialty. See each doctor's profile, clinic days and hours, and whether they accept HMO.",
        "Maghanap ayon sa pangalan, departamento o espesyalidad. Tingnan ang profile, araw at oras ng clinic, at kung tumatanggap ng HMO.",
      ),
      ...section(
        "how-to-see",
        "How it works",
        ["How it works", "Paano magpakonsulta"],
        [
          "From search to *consultation*",
          "Mula paghahanap hanggang *konsulta*",
        ],
        [
          "Send a request online or call, and our staff call you back to confirm the day and time.",
          "Ipadala ang request online o tumawag, at tatawagan kayo ng aming staff para kumpirmahin ang araw at oras.",
        ],
      ),
    ],
  },
  {
    key: "conditions",
    label: "Conditions",
    path: "/conditions",
    fields: [
      kicker("Conditions and treatments", "Mga sakit at gamutan"),
      title(
        "Understand your health, *in plain words*",
        "Unawain ang inyong kalusugan, *sa simpleng salita*",
      ),
      lead(
        "Short guides to common conditions: the signs to watch for, when to go to the ER right away, the tests and treatments involved, and where to get care at MMCC.",
        "Maikling gabay sa mga karaniwang sakit: mga sintomas, kailan dapat pumunta agad sa ER, mga pagsusuri at gamutan, at kung saan magpapatingin sa MMCC.",
      ),
      ...section(
        "about-guides",
        "About these guides",
        ["About these guides", "Tungkol sa mga gabay na ito"],
        ["Information, *not a diagnosis*", "Impormasyon, *hindi diagnosis*"],
        [
          "Each guide is general information only and does not replace a consultation. Talk to a doctor about your situation.",
          "Pangkalahatang impormasyon lamang ang bawat gabay at hindi pamalit sa pagpapatingin. Kausapin ang doktor tungkol sa inyong sitwasyon.",
        ],
      ),
    ],
  },
  {
    key: "guide",
    label: "Patient guide",
    path: "/patient-guide",
    fields: [
      kicker("Patient guide", "Gabay ng pasyente"),
      title(
        "Know what to expect *before you arrive*",
        "Alamin ang aasahan *bago pa dumating*",
      ),
      lead(
        "Admission, what to bring, billing, HMO and visiting hours, step by step.",
        "Admission, mga dadalhin, bayarin, HMO at oras ng dalaw, hakbang-hakbang.",
      ),
    ],
  },
  {
    key: "news",
    label: "News",
    path: "/news",
    fields: [
      kicker("News and advisories", "Balita at abiso"),
      title("News from *MMCC*", "Mga balita mula sa *MMCC*"),
      lead(
        "Announcements, health tips and training updates from MMCC. Real updates are posted on our Facebook page.",
        "Mga anunsiyo, payong pangkalusugan at balita sa training. Nasa aming Facebook page ang mga totoong update.",
      ),
      ...section(
        "more-posts",
        "More posts",
        ["More posts", "Iba pang post"],
        ["Advisories, tips and *stories*", "Mga abiso, payo at *kuwento*"],
        [
          "Open any post to read it in full.",
          "Pindutin ang isang post para mabasa ang kabuuan.",
        ],
      ),
    ],
  },
  {
    key: "careers",
    label: "Careers",
    path: "/careers",
    fields: [
      kicker("Careers at MMCC", "Trabaho sa MMCC"),
      title(
        "Bring your skills, grow your *career*",
        "Dalhin ang inyong galing, palaguin ang *karera*",
      ),
      lead(
        "Join the doctors, nurses and staff of a new private hospital in Calapan City, open 24 hours for the people of Mindoro.",
        "Sumali sa mga doktor, nars at kawani ng isang bagong pribadong ospital sa Calapan City na bukas 24 oras para sa mga taga-Mindoro.",
      ),
      ...section(
        "openings",
        "Open positions",
        ["Open positions", "Bukas na posisyon"],
        ["Find your *next role*", "Hanapin ang susunod ninyong *posisyon*"],
        [
          "Search by name, department or job type, then open a role for the full details.",
          "Hanapin ayon sa pangalan, departamento o uri ng trabaho, at buksan ang posisyon para sa buong detalye.",
        ],
      ),
    ],
  },
  {
    key: "contact",
    label: "Find us",
    path: "/contact",
    fields: [
      kicker("Find us and contact", "Lokasyon at contact"),
      title(
        "On the Nautical Highway, *open 24 hours*",
        "Sa Nautical Highway, *bukas 24 oras*",
      ),
      lead(
        "",
        "",
        "Leave empty to show the hospital address from Site settings.",
      ),
      ...section(
        "contact-ways",
        "Call or message us",
        ["Get in touch", "Makipag-ugnayan"],
        ["Call or *message us*", "Tumawag o *mag-message*"],
        [
          "Tap a number to call. For emergencies, use the ER line: it is open 24 hours.",
          "Pindutin ang numero para tumawag. Para sa emergency, gamitin ang linya ng ER: bukas ito nang 24 oras.",
        ],
      ),
      ...section(
        "directions",
        "How to get here",
        ["Find us", "Paano kami puntahan"],
        ["How to get *here*", "Paano pumunta *rito*"],
      ),
      ...section(
        "hours",
        "Hours",
        ["Hours", "Oras"],
        ["When we *are open*", "Kailan kami *bukas*"],
      ),
      ...section(
        "hmo-partners",
        "HMO and PhilHealth",
        ["HMO · PhilHealth", "HMO · PhilHealth"],
        [
          "Accepted HMOs and *PhilHealth*",
          "Mga tinatanggap na HMO at *PhilHealth*",
        ],
      ),
    ],
  },
  {
    key: "appointment",
    label: "Appointments",
    path: "/appointment",
    fields: [
      kicker("Appointments", "Appointment"),
      title(
        "Request an appointment *in a minute*",
        "Magpa-appointment *sa loob ng isang minuto*",
      ),
      lead(
        "Tell us who and when. Our staff call you to confirm.",
        "Sabihin kung sino at kailan. Tatawagan kayo ng aming staff para kumpirmahin.",
      ),
    ],
  },
  {
    key: "feedback",
    label: "Feedback",
    path: "/feedback",
    fields: [
      kicker("Feedback", "Feedback"),
      title("We want to hear from *you*", "Gusto naming marinig *kayo*"),
      lead(
        "Compliments, concerns or ideas go straight to hospital management. Your message is private and never posted publicly.",
        "Papuri, reklamo o mungkahi, diretso sa aming pamunuan. Pribado ito at hindi ipo-post.",
      ),
    ],
  },
  {
    key: "search",
    label: "Search",
    path: "/search",
    fields: [
      kicker("Search", "Paghahanap"),
      title("Search *MMCC*", "Hanapin sa *MMCC*"),
      lead(
        "Find a doctor, a condition, a service, a department, news or a job opening.",
        "Maghanap ng doktor, sakit, serbisyo, departamento, balita o trabaho.",
      ),
    ],
  },
  {
    key: "footer",
    label: "Footer",
    path: "/",
    shared: true,
    fields: [
      {
        key: "tagline",
        label: "Tagline",
        help: "MMCC's motto, kept in English in both languages. With three words, the middle one shows in italic.",
        group: "Closing band (top of the footer)",
        en: "Delivering Valued Care",
        fil: "Delivering Valued Care",
      },
      { key: "directions", label: "Directions button", group: "Closing band (top of the footer)", en: "Get directions", fil: "Kumuha ng direksyon" },
      { key: "quick", label: "Column 1 heading", group: "Column headings", en: "Quick links", fil: "Mabilisang link" },
      { key: "services", label: "Column 2 heading", group: "Column headings", en: "Our services", fil: "Aming mga serbisyo" },
      { key: "patients", label: "Column 3 heading", group: "Column headings", en: "For patients", fil: "Para sa pasyente" },
      { key: "contact", label: "Column 4 heading", group: "Column headings", en: "Contact us", fil: "Makipag-ugnayan" },
      { key: "search", label: "Search link", help: "Last link under Quick links.", group: "Links", en: "Search the site", fil: "Maghanap sa site" },
      { key: "allServices", label: "All services link", help: "Under Our services, after the list of services.", group: "Links", en: "All services", fil: "Lahat ng serbisyo" },
      { key: "conditions", label: "Conditions link", help: "Under For patients.", group: "Links", en: "Conditions and treatments", fil: "Mga sakit at gamutan" },
    ],
  },
];

export type PageTextOverrides = Record<string, { en?: string; fil?: string }>;

export const pageTextDef = (page: string) =>
  PAGE_TEXT.find((p) => p.key === page);

/**
 * "Find the *right doctor*" -> { text: "Find the right doctor", accent: 2 }.
 * Only a starred run at the end counts (the banner highlights the last words); stars
 * anywhere else are dropped so they never show on the page.
 */
export function parseHeadline(raw: string): { text: string; accent: number } {
  const s = raw.trim().replace(/\s+/g, " ");
  const m = s.match(/^(.*?)\*([^*]+)\*([.!?,]?)$/);
  if (m) {
    const lead = m[1].replace(/\*/g, "").trim();
    const hi = (m[2].trim() + m[3]).trim();
    return {
      text: `${lead} ${hi}`.trim(),
      accent: hi.split(" ").filter(Boolean).length,
    };
  }
  return { text: s.replace(/\*/g, ""), accent: 0 };
}

/**
 * Props for a section heading from getPageText() output: { kicker, title, accent, lead? }.
 * Spread onto <Section> / <SectionTitle>; `lead` is left out when the section's intro
 * is not editable, so the page's own lead prop stays in charge.
 */
export function sectionText(
  pt: Record<string, string>,
  id: string,
): { kicker: string; title: string; accent: number; lead?: string } {
  const { text, accent } = parseHeadline(pt[`${id}.title`] ?? "");
  const out: { kicker: string; title: string; accent: number; lead?: string } =
    { kicker: pt[`${id}.kicker`] ?? "", title: text, accent };
  if (pt[`${id}.lead`] !== undefined) out.lead = pt[`${id}.lead`];
  return out;
}
