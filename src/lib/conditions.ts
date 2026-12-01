// Conditions and Treatments library for the public site. Client-safe, no DB access.
//
// IMPORTANT: This is general health information for the public, NOT medical
// advice, diagnosis or treatment. Every entry is written in plain language from
// the public sources listed in its `sources` field (WHO, MedlinePlus, CDC, NHS).
// It describes common, well-established tests and treatments in general terms
// only: no drug doses, no brand names, and no claim that Mindoro Medical
// Center-Calapan offers any specific procedure, machine or programme. Anyone
// with symptoms should see a doctor; anyone with emergency signs should go to
// the nearest emergency room or call 911 (Philippine national emergency hotline).

import { CONDITION_CATEGORIES, type ConditionCategory } from "./conditionCategories";

export { CONDITION_CATEGORIES, toConditionSummary, type ConditionCategory, type ConditionSummary } from "./conditionCategories";

type Text = { en: string; fil: string };
type List = { en: string[]; fil: string[] };

export type Condition = {
  slug: string;
  name: Text;
  /** Common and local names people search for (e.g. "high blood", "pulmonya"). */
  aka?: List;
  category: ConditionCategory;
  /** Two plain-language sentences. */
  summary: Text;
  symptoms: List;
  causes: Text;
  /** When to go to the ER now: true red-flag triggers only. */
  emergencySigns: List;
  /** Shown under the ER list: what to do while getting help, and timing notes. Not triggers. */
  erNotes?: List;
  /** Reasons to see a doctor soon (not an ER trip). */
  seeDoctor?: List;
  /** Common tests, worded generally. */
  diagnosis: List;
  /** General, well-established options. No doses, no brands. */
  treatments: List;
  prevention?: List;
  /** Only dep-er, dep-im, dep-ped, dep-ob, dep-sur, dep-lab. */
  departmentIds: string[];
  /** Exact specialty strings used by the doctor profiles. */
  specialties: string[];
  sources: { title: string; url: string }[];
};

/** Filipino label for each category. */
export const CONDITION_CATEGORY_FIL: Record<ConditionCategory, string> = Object.fromEntries(
  CONDITION_CATEGORIES.map((c) => [c.id, c.fil]),
) as Record<ConditionCategory, string>;

const S = {
  medline: (topic: string, file: string) => ({ title: `MedlinePlus: ${topic}`, url: `https://medlineplus.gov/${file}` }),
  who: (topic: string, slug: string) => ({ title: `WHO fact sheet: ${topic}`, url: `https://www.who.int/news-room/fact-sheets/detail/${slug}` }),
  nhs: (topic: string, path: string) => ({ title: `NHS: ${topic}`, url: `https://www.nhs.uk/conditions/${path}/` }),
};

/** WHO IMCI: general danger signs in children (unable to drink, vomits everything, convulsions, lethargy) and stridor. */
const IMCI = {
  title: "WHO: Integrated Management of Childhood Illness (IMCI)",
  url: "https://www.who.int/teams/maternal-newborn-child-adolescent-health-and-ageing/child-health/integrated-management-of-childhood-illness",
};

const list: Condition[] = [
  // ---------------------------------------------------------------- Heart
  {
    slug: "hypertension",
    name: { en: "High blood pressure (hypertension)", fil: "Altapresyon (high blood)" },
    aka: { en: ["Hypertension", "High blood", "HBP"], fil: ["High blood", "Altapresyon", "Mataas na presyon"] },
    category: "Heart and blood vessels",
    summary: {
      en: "High blood pressure means the force of blood against your artery walls stays too high. Most people feel nothing, so the only way to know is to have your blood pressure checked.",
      fil: "Ang altapresyon ay kapag laging mataas ang presyon ng dugo sa loob ng mga ugat. Kadalasan walang nararamdaman, kaya ang tanging paraan para malaman ay ang pagpapakuha ng BP.",
    },
    symptoms: {
      en: ["Often no symptoms at all", "With very high readings: severe headache, dizziness, blurred vision, nosebleed or chest pain"],
      fil: ["Kadalasan walang sintomas", "Kapag napakataas: matinding sakit ng ulo, pagkahilo, panlalabo ng paningin, pagdurugo ng ilong o pananakit ng dibdib"],
    },
    causes: {
      en: "Most high blood pressure builds up slowly with age. Salty and fatty food, too little exercise, smoking, too much alcohol, extra weight and a family history all raise the risk. Diabetes, kidney disease and some medicines can also cause it.",
      fil: "Kadalasan dahan-dahang tumataas ang BP habang tumatanda. Nakadaragdag sa panganib ang maaalat at mamantikang pagkain, kulang na ehersisyo, paninigarilyo, sobrang alak, sobrang timbang at lahi ng may altapresyon. Puwede ring sanhi ang diabetes, sakit sa bato at ilang gamot.",
    },
    emergencySigns: {
      en: ["Reading of 180/120 or higher with chest pain, shortness of breath or confusion", "Sudden weakness, numbness or trouble speaking", "Sudden severe headache or vision changes"],
      fil: ["BP na 180/120 pataas na may pananakit ng dibdib, hirap huminga o pagkalito", "Biglang panghihina, pamamanhid o hirap magsalita", "Biglang matinding sakit ng ulo o pagbabago sa paningin"],
    },
    diagnosis: {
      en: ["Blood pressure checks on two or more different days", "Home blood pressure monitoring", "Blood and urine tests", "ECG to check the heart"],
      fil: ["Pagkuha ng BP sa dalawa o higit pang magkaibang araw", "Pagkuha ng BP sa bahay", "Pagsusuri ng dugo at ihi", "ECG para tingnan ang puso"],
    },
    treatments: {
      en: ["Less salt, more vegetables and fruit", "Regular exercise and a healthy weight", "Quitting smoking and limiting alcohol", "Daily blood pressure medicines when lifestyle changes are not enough"],
      fil: ["Bawasan ang asin, damihan ang gulay at prutas", "Regular na ehersisyo at tamang timbang", "Pagtigil sa paninigarilyo at pagbawas ng alak", "Araw-araw na gamot sa BP kung hindi sapat ang pagbabago ng pamumuhay"],
    },
    prevention: {
      en: ["Have your blood pressure checked regularly", "Eat less salt and processed food", "Stay active most days of the week", "Take prescribed medicines and keep your check-ups"],
      fil: ["Regular na magpakuha ng BP", "Bawasan ang asin at mga processed na pagkain", "Maging aktibo halos araw-araw", "Inumin ang resetang gamot at huwag lumiban sa check-up"],
    },
    departmentIds: ["dep-im", "dep-er"],
    specialties: ["Internal Medicine", "Cardiology"],
    sources: [S.who("Hypertension", "hypertension"), S.medline("High Blood Pressure", "highbloodpressure.html")],
  },
  {
    slug: "heart-attack",
    name: { en: "Heart attack", fil: "Atake sa puso (heart attack)" },
    aka: { en: ["Myocardial infarction", "MI"], fil: ["Atake sa puso", "Heart attack", "Inatake"] },
    category: "Heart and blood vessels",
    summary: {
      en: "A heart attack happens when blood flow to part of the heart muscle is suddenly blocked. It is an emergency: the sooner treatment starts, the less heart muscle is damaged.",
      fil: "Nangyayari ang atake sa puso kapag biglang nabarahan ang daloy ng dugo sa bahagi ng puso. Emergency ito: mas maagang magamot, mas kaunti ang masisirang bahagi ng puso.",
    },
    symptoms: {
      en: ["Chest pain, pressure, squeezing or fullness lasting more than a few minutes, or that comes and goes", "Pain in the arm, shoulder, back, neck, jaw or upper stomach", "Shortness of breath", "Cold sweat, nausea, light-headedness", "Unusual tiredness, more common in women"],
      fil: ["Pananakit, paninikip o pagbigat ng dibdib nang higit sa ilang minuto, o pabalik-balik", "Pananakit ng braso, balikat, likod, leeg, panga o itaas ng sikmura", "Hirap huminga", "Malamig na pawis, pagduduwal, pagkahilo", "Kakaibang pagod, mas karaniwan sa kababaihan"],
    },
    causes: {
      en: "Most heart attacks happen when fatty build-up in a heart artery breaks open and a clot blocks the flow. Smoking, high blood pressure, high cholesterol, diabetes, inactivity, extra weight, age and family history raise the risk.",
      fil: "Kadalasan nangyayari ito kapag pumutok ang naipong taba sa ugat ng puso at nagkaroon ng bara (clot). Nakadaragdag sa panganib ang paninigarilyo, altapresyon, mataas na kolesterol, diabetes, kulang sa galaw, sobrang timbang, edad at lahi.",
    },
    emergencySigns: {
      en: ["Any of the symptoms above: call 911 or go to the nearest ER right away, even if you are not sure"],
      fil: ["Alinman sa mga sintomas sa itaas: tumawag sa 911 o pumunta agad sa pinakamalapit na ER, kahit hindi sigurado"],
    },
    erNotes: {
      en: ["Do not drive yourself to the hospital; have someone take you or call 911"],
      fil: ["Huwag ikaw mismo ang magmaneho papunta sa ospital; magpahatid o tumawag sa 911"],
    },
    diagnosis: {
      en: ["ECG (heart tracing)", "Blood tests for heart muscle damage", "Chest X-ray", "Heart ultrasound (echocardiogram)"],
      fil: ["ECG", "Pagsusuri ng dugo para sa pinsala sa puso", "Chest X-ray", "Ultrasound ng puso (2D echo)"],
    },
    treatments: {
      en: ["Emergency medicines that thin the blood or dissolve clots", "Oxygen if needed", "Procedures to open or bypass blocked arteries, done at specialised heart centres", "Cardiac rehabilitation and long-term medicines afterwards"],
      fil: ["Mga gamot pang-emergency na nagpapalabnaw ng dugo o tumutunaw ng bara", "Oxygen kung kailangan", "Mga prosedyur para buksan o lampasan ang baradong ugat, sa mga espesyal na heart center", "Cardiac rehabilitation at pangmatagalang gamot pagkatapos"],
    },
    prevention: {
      en: ["Do not smoke", "Control blood pressure, cholesterol and blood sugar", "Stay active and keep a healthy weight", "Manage stress"],
      fil: ["Huwag manigarilyo", "Kontrolin ang BP, kolesterol at asukal sa dugo", "Maging aktibo at panatilihin ang tamang timbang", "Pamahalaan ang stress"],
    },
    departmentIds: ["dep-er", "dep-im", "dep-lab"],
    specialties: ["Emergency Medicine", "Cardiology", "Internal Medicine"],
    sources: [S.medline("Heart Attack", "heartattack.html"), { title: "CDC: About Heart Attack Symptoms, Risk, and Recovery", url: "https://www.cdc.gov/heart-disease/about/heart-attack.html" }],
  },
  {
    slug: "heart-failure",
    name: { en: "Heart failure", fil: "Paghina ng puso (heart failure)" },
    aka: { en: ["Congestive heart failure", "CHF", "Weak heart"], fil: ["Mahinang puso", "Heart failure"] },
    category: "Heart and blood vessels",
    summary: {
      en: "Heart failure means the heart cannot pump enough blood for the body's needs. It does not mean the heart has stopped, and treatment can ease symptoms and help people live longer.",
      fil: "Ang heart failure ay kapag hindi sapat ang nabobomba ng puso para sa pangangailangan ng katawan. Hindi ito nangangahulugang tumigil ang puso, at nakatutulong ang gamutan para gumaan ang sintomas at humaba ang buhay.",
    },
    symptoms: {
      en: ["Shortness of breath with activity or when lying flat", "Tiredness and weakness", "Swelling of the feet, ankles, legs or belly", "Sudden weight gain", "Cough, especially at night"],
      fil: ["Hirap huminga kapag kumikilos o nakahiga nang patag", "Pagod at panghihina", "Pamamaga (manas) ng paa, bukung-bukong, binti o tiyan", "Biglang pagbigat ng timbang", "Ubo, lalo na sa gabi"],
    },
    causes: {
      en: "It usually develops slowly after years of strain on the heart, most often from coronary artery disease, a past heart attack or high blood pressure. Heart valve disease, heart muscle disease, irregular heartbeat, diabetes, kidney disease and thyroid problems can also lead to it.",
      fil: "Kadalasan dahan-dahan itong nabubuo matapos ang ilang taong pagod ng puso, madalas dahil sa baradong ugat ng puso, naunang atake o altapresyon. Puwede ring sanhi ang sakit sa balbula o kalamnan ng puso, iregular na tibok, diabetes, sakit sa bato at problema sa thyroid.",
    },
    emergencySigns: {
      en: ["Severe trouble breathing", "Coughing up frothy pink phlegm", "Blue, grey or very pale lips or skin", "Fainting or chest pain"],
      fil: ["Matinding hirap sa paghinga", "Pag-ubo ng mabula at kulay-rosas na plema", "Kulay-asul, abo o napakaputlang labi o balat", "Pagkahimatay o pananakit ng dibdib"],
    },
    diagnosis: {
      en: ["Physical exam and medical history", "Blood and urine tests", "ECG", "Chest X-ray", "Heart ultrasound (echocardiogram)"],
      fil: ["Pagsusuri ng doktor at kasaysayang medikal", "Pagsusuri ng dugo at ihi", "ECG", "Chest X-ray", "Ultrasound ng puso (2D echo)"],
    },
    treatments: {
      en: ["Long-term medicines to ease the heart's workload and remove extra fluid", "Less salt and, if advised, less fluid", "Treating the cause, such as high blood pressure", "Cardiac rehabilitation", "Devices or surgery for some people"],
      fil: ["Pangmatagalang gamot para gumaan ang trabaho ng puso at mailabas ang sobrang tubig", "Bawas na asin at, kung ipinayo, bawas na inumin", "Paggamot sa sanhi, gaya ng altapresyon", "Cardiac rehabilitation", "Device o operasyon para sa ilang pasyente"],
    },
    prevention: {
      en: ["Weigh yourself regularly and report sudden gain", "Take medicines as prescribed", "Quit smoking and limit alcohol", "Stay as active as your doctor advises"],
      fil: ["Regular na magtimbang at iulat ang biglang pagbigat", "Inumin ang gamot ayon sa reseta", "Itigil ang paninigarilyo at bawasan ang alak", "Maging aktibo ayon sa payo ng doktor"],
    },
    departmentIds: ["dep-im", "dep-er", "dep-lab"],
    specialties: ["Cardiology", "Internal Medicine"],
    sources: [S.medline("Heart Failure", "heartfailure.html"), S.nhs("Heart failure", "heart-failure")],
  },
  {
    slug: "anemia",
    name: { en: "Anemia", fil: "Anemya (kulang sa dugo)" },
    aka: { en: ["Anaemia", "Low hemoglobin", "Iron deficiency"], fil: ["Kulang sa dugo", "Anemic", "Mababang hemoglobin"] },
    category: "Heart and blood vessels",
    summary: {
      en: "Anemia means your blood does not carry enough oxygen because you have too few red blood cells or too little hemoglobin. It is common, especially in young children, pregnant women and women with heavy periods, and it is usually treatable.",
      fil: "Ang anemya ay kapag kulang ang oxygen na dala ng dugo dahil kaunti ang red blood cells o hemoglobin. Karaniwan ito, lalo na sa maliliit na bata, buntis at babaeng malakas mag-regla, at kadalasang nagagamot.",
    },
    symptoms: {
      en: ["Tiredness and weakness", "Dizziness or light-headedness", "Pale skin, lips or nail beds", "Shortness of breath with activity", "Cold hands and feet, headache"],
      fil: ["Pagod at panghihina", "Pagkahilo", "Maputlang balat, labi o kuko", "Hirap huminga kapag kumikilos", "Malamig na kamay at paa, sakit ng ulo"],
    },
    causes: {
      en: "The most common cause is not enough iron, often from diet. Blood loss (heavy periods, childbirth, ulcers), worms and other infections, lack of folate or vitamin B12, and inherited blood conditions such as thalassemia can also cause anemia.",
      fil: "Pinakakaraniwang sanhi ang kakulangan sa iron, kadalasan mula sa pagkain. Puwede ring sanhi ang pagkawala ng dugo (malakas na regla, panganganak, ulcer), bulate at ibang impeksiyon, kulang na folate o vitamin B12, at mga namamanang sakit sa dugo gaya ng thalassemia.",
    },
    emergencySigns: {
      en: ["Fainting, or severe dizziness when standing up", "Fast breathing or a racing heartbeat at rest", "Severe shortness of breath", "Very heavy bleeding, such as after childbirth"],
      fil: ["Pagkahimatay, o matinding pagkahilo kapag tumatayo", "Mabilis na paghinga o napakabilis na tibok ng puso kahit nagpapahinga", "Matinding hirap huminga", "Napakalakas na pagdurugo, gaya ng pagkapanganak"],
    },
    diagnosis: {
      en: ["Complete blood count (CBC)", "Iron and ferritin blood tests", "Vitamin B12 and folate tests", "Tests to find a source of bleeding if needed"],
      fil: ["Complete blood count (CBC)", "Pagsusuri ng iron at ferritin sa dugo", "Pagsusuri ng vitamin B12 at folate", "Mga pagsusuri para hanapin ang pinagmumulan ng pagdurugo kung kailangan"],
    },
    treatments: {
      en: ["Treating the cause, such as heavy bleeding or worms", "Iron, folate or vitamin B12 supplements when a doctor advises", "Iron-rich foods with vitamin C to help absorption", "Blood transfusion for severe cases"],
      fil: ["Paggamot sa sanhi, gaya ng malakas na pagdurugo o bulate", "Iron, folate o vitamin B12 kung ipinayo ng doktor", "Pagkaing mayaman sa iron kasama ang vitamin C para mas masipsip", "Pagsasalin ng dugo sa malalang kaso"],
    },
    prevention: {
      en: ["Eat a varied diet with iron-rich foods", "Avoid tea or coffee with iron-rich meals", "Deworming and good hygiene", "Spacing pregnancies at least 2 years apart"],
      fil: ["Kumain ng iba't ibang pagkain na mayaman sa iron", "Iwasan ang tsaa o kape kasabay ng pagkaing mayaman sa iron", "Pagpupurga at malinis na pangangatawan", "Pag-aagwat ng pagbubuntis nang hindi bababa sa 2 taon"],
    },
    departmentIds: ["dep-im", "dep-ped", "dep-ob", "dep-lab"],
    specialties: ["Internal Medicine", "Pediatrics", "Obstetrics & Gynecology"],
    sources: [S.who("Anaemia", "anaemia"), S.medline("Anemia", "anemia.html")],
  },

  // ---------------------------------------------------------------- Brain
  {
    slug: "stroke",
    name: { en: "Stroke", fil: "Stroke (atake sa utak)" },
    aka: { en: ["Brain attack", "CVA", "Mini-stroke (TIA)"], fil: ["Na-stroke", "Atake sa utak", "Pagputok ng ugat sa utak"] },
    category: "Brain and nerves",
    summary: {
      en: "A stroke happens when blood flow to part of the brain is blocked by a clot or a blood vessel bursts. Every minute counts: call 911 or go to the ER at once if you see the warning signs.",
      fil: "Nangyayari ang stroke kapag nabarahan ang daloy ng dugo sa bahagi ng utak o pumutok ang ugat dito. Mahalaga ang bawat minuto: tumawag sa 911 o pumunta agad sa ER kapag nakita ang mga babala.",
    },
    symptoms: {
      en: ["Sudden face drooping on one side", "Sudden weakness or numbness of an arm or leg, often on one side", "Slurred speech or trouble understanding", "Sudden trouble seeing, dizziness or loss of balance", "Sudden severe headache with no known cause"],
      fil: ["Biglang pagngiwi o paglaylay ng isang bahagi ng mukha", "Biglang panghihina o pamamanhid ng braso o binti, kadalasan sa isang panig", "Bulol na pagsasalita o hirap umintindi", "Biglang problema sa paningin, pagkahilo o pagkawala ng balanse", "Biglang matinding sakit ng ulo na walang malinaw na dahilan"],
    },
    causes: {
      en: "Most strokes are caused by a clot blocking a brain artery; others are caused by bleeding in the brain. High blood pressure is the biggest risk factor. Diabetes, smoking, heart disease such as irregular heartbeat, high cholesterol, age and a past stroke also raise the risk.",
      fil: "Kadalasan sanhi ito ng bara sa ugat ng utak; ang iba ay dahil sa pagdurugo sa utak. Altapresyon ang pinakamalaking panganib. Nakadaragdag din ang diabetes, paninigarilyo, sakit sa puso gaya ng iregular na tibok, mataas na kolesterol, edad at naunang stroke.",
    },
    emergencySigns: {
      en: ["Any BE FAST sign: Balance, Eyes, Face, Arms, Speech, Time to call 911", "Stroke signs that went away within minutes (they still need emergency care)"],
      fil: ["Alinmang senyales ng BE FAST: Balanse, Mata, Mukha, Braso, Salita, Oras na para tumawag sa 911", "Senyales ng stroke na nawala sa loob ng ilang minuto (kailangan pa rin ng emergency care)"],
    },
    erNotes: {
      en: ["Note the time the symptoms started and tell the ER team"],
      fil: ["Tandaan kung anong oras nagsimula ang sintomas at sabihin sa ER team"],
    },
    diagnosis: {
      en: ["Brain imaging such as a CT scan or MRI", "Physical and nerve exam", "ECG and heart ultrasound", "Blood tests"],
      fil: ["Imaging ng utak gaya ng CT scan o MRI", "Pagsusuri ng katawan at nerbiyos", "ECG at ultrasound ng puso", "Pagsusuri ng dugo"],
    },
    treatments: {
      en: ["For clot strokes, clot-dissolving medicine or clot removal when given early at a stroke-ready hospital", "For bleeding strokes, blood pressure control and sometimes surgery", "Rehabilitation: physical, occupational and speech therapy", "Medicines and lifestyle changes to prevent another stroke"],
      fil: ["Sa stroke na dahil sa bara, gamot na tumutunaw ng bara o pagtanggal nito kung maagang naibigay sa ospital na handa sa stroke", "Sa stroke na dahil sa pagdurugo, pagkontrol ng BP at minsan operasyon", "Rehabilitation: physical, occupational at speech therapy", "Gamot at pagbabago ng pamumuhay para maiwasan ang muling stroke"],
    },
    prevention: {
      en: ["Control blood pressure, blood sugar and cholesterol", "Quit smoking", "Eat a heart-healthy diet and stay active", "Limit alcohol"],
      fil: ["Kontrolin ang BP, asukal sa dugo at kolesterol", "Itigil ang paninigarilyo", "Kumain nang masustansiya at maging aktibo", "Bawasan ang alak"],
    },
    departmentIds: ["dep-er", "dep-im", "dep-lab"],
    specialties: ["Emergency Medicine", "Internal Medicine"],
    sources: [S.who("Stroke", "stroke"), S.medline("Stroke", "stroke.html"), { title: "CDC: Signs and Symptoms of Stroke", url: "https://www.cdc.gov/stroke/signs-symptoms/index.html" }],
  },

  // ---------------------------------------------------------------- Lungs
  {
    slug: "asthma",
    name: { en: "Asthma", fil: "Hika (asthma)" },
    aka: { en: ["Wheezing", "Asthma attack"], fil: ["Hika", "Hapo", "Sumpong ng hika"] },
    category: "Lungs and breathing",
    summary: {
      en: "Asthma is a long-term condition where the airways swell and narrow, making it hard to breathe. It cannot be cured, but with the right inhalers and by avoiding triggers most people live normal, active lives.",
      fil: "Ang hika ay pangmatagalang kondisyon kung saan namamaga at kumikitid ang daanan ng hangin kaya nahihirapang huminga. Hindi ito nagagamot nang tuluyan, pero sa tamang inhaler at pag-iwas sa mga nagpapasumpong, normal na nakapamumuhay ang karamihan.",
    },
    symptoms: {
      en: ["Wheezing (a whistling sound when breathing out)", "Cough, often at night or early morning", "Shortness of breath", "Chest tightness"],
      fil: ["Paghuni (wheezing) kapag humihinga palabas", "Ubo, madalas sa gabi o madaling-araw", "Hirap huminga", "Paninikip ng dibdib"],
    },
    causes: {
      en: "The exact cause is not known; genes and environment both play a part. Common triggers include colds, dust and dust mites, smoke, air pollution, mould, pets, pollen, cold air, strong smells and exercise.",
      fil: "Hindi pa alam ang eksaktong sanhi; parehong may papel ang lahi at kapaligiran. Karaniwang nagpapasumpong ang sipon, alikabok at dust mites, usok, polusyon, amag, alagang hayop, pollen, malamig na hangin, matatapang na amoy at ehersisyo.",
    },
    emergencySigns: {
      en: ["Quick-relief inhaler is not helping", "Too breathless to talk", "Breathing getting worse quickly", "Blue or grey lips"],
      fil: ["Hindi umeepekto ang quick-relief inhaler", "Sobrang hingal at hindi makapagsalita", "Mabilis na lumalala ang paghinga", "Kulay-asul o abong labi"],
    },
    diagnosis: {
      en: ["Medical history and physical exam", "Lung function tests such as spirometry", "Peak flow measurement", "Allergy tests in some cases"],
      fil: ["Kasaysayang medikal at pagsusuri ng doktor", "Lung function test gaya ng spirometry", "Pagsukat ng peak flow", "Allergy test sa ilang kaso"],
    },
    treatments: {
      en: ["Quick-relief inhalers that open the airways", "Daily controller inhalers that calm airway swelling", "A spacer to make inhalers work better, especially for children", "A written asthma action plan", "Emergency treatment for severe attacks"],
      fil: ["Quick-relief inhaler na nagbubukas ng daanan ng hangin", "Araw-araw na controller inhaler na nagpapahupa ng pamamaga", "Spacer para mas gumana ang inhaler, lalo na sa bata", "Nakasulat na asthma action plan", "Emergency na gamutan sa matinding sumpong"],
    },
    prevention: {
      en: ["Know and avoid your triggers", "Keep the home free of smoke", "Use controller inhalers as prescribed", "Keep a reliever inhaler with you"],
      fil: ["Alamin at iwasan ang nagpapasumpong", "Iwasan ang usok sa bahay", "Gamitin ang controller inhaler ayon sa reseta", "Laging magdala ng reliever inhaler"],
    },
    departmentIds: ["dep-im", "dep-ped", "dep-er"],
    specialties: ["Pulmonology", "Pediatrics", "Internal Medicine", "Emergency Medicine"],
    sources: [S.who("Asthma", "asthma"), S.medline("Asthma", "asthma.html")],
  },
  {
    slug: "pneumonia",
    name: { en: "Pneumonia", fil: "Pulmonya (pneumonia)" },
    aka: { en: ["Lung infection", "Bronchopneumonia"], fil: ["Pulmonya", "Impeksiyon sa baga"] },
    category: "Lungs and breathing",
    summary: {
      en: "Pneumonia is an infection that inflames the air sacs in one or both lungs. It can be mild or life-threatening, and it is most serious in babies, young children, older adults and people with other illnesses.",
      fil: "Ang pulmonya ay impeksiyon na nagpapamaga sa maliliit na supot ng hangin sa isa o dalawang baga. Puwedeng magaan o mapanganib, at pinakadelikado sa sanggol, maliliit na bata, matatanda at may ibang sakit.",
    },
    symptoms: {
      en: ["Cough, often with phlegm", "Fever and chills", "Shortness of breath or fast breathing", "Chest pain when breathing or coughing", "In older adults: weakness or sudden confusion"],
      fil: ["Ubo, madalas may plema", "Lagnat at panginginig", "Hirap huminga o mabilis na paghinga", "Pananakit ng dibdib kapag humihinga o umuubo", "Sa matatanda: panghihina o biglang pagkalito"],
    },
    causes: {
      en: "Bacteria, viruses and, less often, fungi cause pneumonia. Risk is higher in children under 2, adults 65 and older, smokers, and people with lung disease, diabetes, heart disease or a weak immune system. Smoke from cooking fires and crowded homes raise the risk in children.",
      fil: "Bakterya, virus at, mas bihira, fungi ang sanhi ng pulmonya. Mas mataas ang panganib sa batang wala pang 2 taon, matatandang 65 pataas, naninigarilyo, at may sakit sa baga, diabetes, sakit sa puso o mahinang resistensiya. Sa mga bata, nakadaragdag ang usok mula sa pagluluto at siksikang bahay.",
    },
    emergencySigns: {
      en: ["Struggling to breathe, or the chest pulling in with each breath (in children)", "A harsh, noisy sound when a calm child breathes in (stridor)", "Bluish lips or face", "A child who cannot drink or breastfeed, vomits everything, is very sleepy or has a seizure", "Confusion in an older adult"],
      fil: ["Hirap na hirap huminga, o lumulubog ang dibdib sa bawat hinga (sa bata)", "Maingay o matinis na tunog sa paghinga papasok kahit kalmado ang bata (stridor)", "Nangangasul na labi o mukha", "Batang hindi makainom o makadede, isinusuka ang lahat ng kinakain o iniinom, antok na antok o nangingisay", "Pagkalito sa matatanda"],
    },
    diagnosis: {
      en: ["Listening to the lungs", "Chest X-ray", "Blood tests", "Oxygen level check", "Sputum (phlegm) test in some cases"],
      fil: ["Pakikinig sa baga", "Chest X-ray", "Pagsusuri ng dugo", "Pagsukat ng oxygen", "Pagsusuri ng plema sa ilang kaso"],
    },
    treatments: {
      en: ["Antibiotics for bacterial pneumonia", "Rest and plenty of fluids", "Oxygen and hospital care for severe cases"],
      fil: ["Antibiotic para sa pulmonyang dulot ng bakterya", "Pahinga at maraming inumin", "Oxygen at pagpapaospital sa malalang kaso"],
    },
    prevention: {
      en: ["Pneumococcal, flu, Hib, measles and whooping cough vaccines", "Exclusive breastfeeding for the first 6 months", "Handwashing and not smoking", "Cleaner cooking fuel and less indoor smoke"],
      fil: ["Bakuna laban sa pneumococcus, flu, Hib, tigdas at whooping cough", "Purong pagpapasuso sa unang 6 na buwan", "Paghuhugas ng kamay at hindi paninigarilyo", "Mas malinis na panggatong at mas kaunting usok sa loob ng bahay"],
    },
    departmentIds: ["dep-im", "dep-ped", "dep-er", "dep-lab"],
    specialties: ["Pulmonology", "Internal Medicine", "Pediatrics", "Emergency Medicine"],
    sources: [S.medline("Pneumonia", "pneumonia.html"), S.who("Pneumonia in children", "pneumonia"), IMCI],
  },
  {
    slug: "copd",
    name: { en: "COPD (chronic obstructive pulmonary disease)", fil: "COPD (pangmatagalang sakit sa baga)" },
    aka: { en: ["Emphysema", "Chronic bronchitis", "Smoker's lung"], fil: ["Emphysema", "Chronic bronchitis", "Sakit sa baga ng naninigarilyo"] },
    category: "Lungs and breathing",
    summary: {
      en: "COPD is a long-term lung disease that makes it harder to breathe and usually gets worse over time. It cannot be cured, but treatment and quitting smoking can ease symptoms and slow it down.",
      fil: "Ang COPD ay pangmatagalang sakit sa baga na nagpapahirap sa paghinga at kadalasang lumalala sa paglipas ng panahon. Hindi ito nagagamot nang tuluyan, pero nakatutulong ang gamutan at pagtigil sa paninigarilyo para gumaan at bumagal ito.",
    },
    symptoms: {
      en: ["Shortness of breath, especially with activity", "Long-lasting cough, often with phlegm", "Wheezing and chest tightness", "Tiredness", "Frequent chest infections"],
      fil: ["Hirap huminga, lalo na kapag kumikilos", "Matagal na ubo, madalas may plema", "Paghuni at paninikip ng dibdib", "Pagod", "Madalas na impeksiyon sa dibdib"],
    },
    causes: {
      en: "Long-term breathing of things that damage the lungs causes COPD. The main cause is tobacco smoke, including second-hand smoke. Smoke from cooking with wood or charcoal, workplace dust and fumes, air pollution and childhood lung problems also raise the risk.",
      fil: "Sanhi ng COPD ang matagal na paglanghap ng mga bagay na sumisira sa baga. Pangunahing sanhi ang usok ng sigarilyo, kasama ang usok ng iba. Nakadaragdag din ang usok mula sa pagluluto gamit ang kahoy o uling, alikabok at usok sa trabaho, polusyon at mga problema sa baga noong bata.",
    },
    emergencySigns: {
      en: ["Severe breathlessness, too breathless to talk", "Bluish lips or fingertips", "Confusion or extreme drowsiness", "Chest pain"],
      fil: ["Matinding hingal, hindi makapagsalita", "Nangangasul na labi o dulo ng daliri", "Pagkalito o sobrang antok", "Pananakit ng dibdib"],
    },
    diagnosis: {
      en: ["Spirometry (breathing test)", "Chest X-ray or CT scan", "Blood oxygen tests"],
      fil: ["Spirometry (pagsusuri ng paghinga)", "Chest X-ray o CT scan", "Pagsusuri ng oxygen sa dugo"],
    },
    treatments: {
      en: ["Quitting smoking, the most important step", "Inhalers that open the airways, sometimes with steroid inhalers", "Pulmonary rehabilitation (breathing and exercise programme)", "Oxygen for severe cases", "Flu and pneumonia vaccines"],
      fil: ["Pagtigil sa paninigarilyo, ang pinakamahalagang hakbang", "Inhaler na nagbubukas ng daanan ng hangin, minsan kasama ang steroid inhaler", "Pulmonary rehabilitation (programa sa paghinga at ehersisyo)", "Oxygen para sa malalang kaso", "Bakuna laban sa flu at pulmonya"],
    },
    prevention: {
      en: ["Do not smoke, and avoid second-hand smoke", "Avoid smoke from indoor cooking fires", "Stay active", "Get yearly flu and pneumonia vaccines"],
      fil: ["Huwag manigarilyo at iwasan ang usok ng iba", "Iwasan ang usok mula sa pagluluto sa loob ng bahay", "Maging aktibo", "Magpabakuna laban sa flu at pulmonya"],
    },
    departmentIds: ["dep-im", "dep-er", "dep-lab"],
    specialties: ["Pulmonology", "Internal Medicine"],
    sources: [S.who("Chronic obstructive pulmonary disease (COPD)", "chronic-obstructive-pulmonary-disease-(copd)"), S.medline("COPD", "copd.html")],
  },

  // ---------------------------------------------------------------- Infections
  {
    slug: "tuberculosis",
    name: { en: "Tuberculosis (TB)", fil: "Tuberculosis (TB o tisis)" },
    aka: { en: ["TB", "PTB", "Pulmonary tuberculosis"], fil: ["TB", "Tisis", "Primary complex"] },
    category: "Infections",
    summary: {
      en: "TB is a bacterial infection that most often affects the lungs and spreads through the air when a person with TB coughs or sneezes. It is curable when the full course of medicine is taken, and the Philippines is one of the countries with the most TB cases in the world.",
      fil: "Ang TB ay impeksiyon ng bakterya na kadalasang tumatama sa baga at kumakalat sa hangin kapag umuubo o bumabahing ang may TB. Nagagamot ito kapag natapos ang buong gamutan, at isa ang Pilipinas sa mga bansang may pinakamaraming kaso ng TB sa mundo.",
    },
    symptoms: {
      en: ["Cough lasting 2 weeks or more, sometimes with blood", "Fever and night sweats", "Weight loss and poor appetite", "Tiredness and chest pain"],
      fil: ["Ubo nang 2 linggo o higit pa, minsan may dugo", "Lagnat at pagpapawis sa gabi", "Pagbaba ng timbang at kawalan ng gana", "Pagod at pananakit ng dibdib"],
    },
    causes: {
      en: "TB is caused by a germ that spreads through the air. It does not spread by sharing food, plates or by touch. People living closely with someone with TB, and people with diabetes, HIV, poor nutrition or a weak immune system, are at higher risk.",
      fil: "Sanhi ng TB ang mikrobyong kumakalat sa hangin. Hindi ito nakukuha sa pakikisalo sa pagkain, plato o paghawak. Mas mataas ang panganib sa mga kasama sa bahay ng may TB, at sa may diabetes, HIV, malnutrisyon o mahinang resistensiya.",
    },
    emergencySigns: {
      en: ["Coughing up a lot of blood", "Severe shortness of breath", "High fever with confusion or severe weakness"],
      fil: ["Pag-ubo ng maraming dugo", "Matinding hirap huminga", "Mataas na lagnat na may pagkalito o matinding panghihina"],
    },
    diagnosis: {
      en: ["Sputum (phlegm) tests, including rapid molecular tests", "Chest X-ray", "TB skin or blood test to check for infection"],
      fil: ["Pagsusuri ng plema, kasama ang mabilisang molecular test", "Chest X-ray", "TB skin o blood test para malaman kung may impeksiyon"],
    },
    treatments: {
      en: ["A combination of TB antibiotics taken daily for several months", "Finishing the whole course, even after feeling better, to prevent drug-resistant TB", "Different medicines for drug-resistant TB"],
      fil: ["Kombinasyon ng gamot sa TB na iniinom araw-araw nang ilang buwan", "Pagtatapos ng buong gamutan, kahit gumaan na ang pakiramdam, para hindi magkaroon ng drug-resistant TB", "Ibang gamot para sa drug-resistant TB"],
    },
    prevention: {
      en: ["BCG vaccine for babies", "Get checked early if you have a long cough", "Cover coughs and wear a mask if you have TB", "Finish preventive treatment if prescribed"],
      fil: ["Bakunang BCG para sa sanggol", "Magpatingin agad kung matagal na ang ubo", "Takpan ang ubo at magsuot ng mask kung may TB", "Tapusin ang preventive treatment kung inireseta"],
    },
    departmentIds: ["dep-im", "dep-ped", "dep-lab"],
    specialties: ["Pulmonology", "Internal Medicine", "Pediatrics"],
    sources: [S.who("Tuberculosis", "tuberculosis"), S.medline("Tuberculosis", "tuberculosis.html")],
  },
  {
    slug: "dengue",
    name: { en: "Dengue", fil: "Dengue" },
    aka: { en: ["Dengue fever", "Severe dengue", "Dengue hemorrhagic fever"], fil: ["Dengue", "Lagnat na dengue"] },
    category: "Infections",
    summary: {
      en: "Dengue is a viral infection spread by the bite of infected day-biting Aedes mosquitoes. Most people recover in 1 to 2 weeks, but some develop severe dengue, which needs hospital care.",
      fil: "Ang dengue ay impeksiyon ng virus na kumakalat sa kagat ng lamok na Aedes na nangangagat sa araw. Karamihan ay gumagaling sa loob ng 1 hanggang 2 linggo, pero ang ilan ay nagkakaroon ng malalang dengue na kailangang ipaospital.",
    },
    symptoms: {
      en: ["High fever", "Severe headache and pain behind the eyes", "Muscle, joint and bone pain", "Nausea or vomiting", "Rash"],
      fil: ["Mataas na lagnat", "Matinding sakit ng ulo at pananakit sa likod ng mata", "Pananakit ng kalamnan, kasukasuan at buto", "Pagduduwal o pagsusuka", "Pantal"],
    },
    causes: {
      en: "The dengue virus spreads through bites of infected Aedes mosquitoes, which breed in clean standing water in containers, tyres and drums. A second dengue infection raises the risk of severe dengue.",
      fil: "Kumakalat ang dengue virus sa kagat ng lamok na Aedes na nangingitlog sa malinis na tubig na nakaimbak sa lalagyan, gulong at drum. Mas mataas ang panganib ng malalang dengue sa ikalawang pagkakataon na magka-dengue.",
    },
    emergencySigns: {
      en: ["Severe belly pain", "Vomiting 3 or more times in a day", "Bleeding from the nose or gums, or blood in vomit or stool", "Fast breathing or trouble breathing", "Very thirsty, with pale, cold or clammy skin, or feeling weak", "Extreme tiredness or restlessness"],
      fil: ["Matinding pananakit ng tiyan", "Pagsusuka nang 3 beses o higit pa sa isang araw", "Pagdurugo ng ilong o gilagid, o dugo sa suka o dumi", "Mabilis o hirap na paghinga", "Uhaw na uhaw, maputla, malamig o malagkit ang balat, o nanghihina", "Sobrang pagod o pagkabalisa"],
    },
    erNotes: {
      en: ["These warning signs often start 1 to 2 days after the fever goes down, so keep watching even when the fever is gone"],
      fil: ["Kadalasang lumalabas ang mga babalang ito 1 hanggang 2 araw matapos bumaba ang lagnat, kaya patuloy na magbantay kahit wala nang lagnat"],
    },
    diagnosis: {
      en: ["Complete blood count, including platelet count", "Dengue blood tests (antigen or antibody tests)"],
      fil: ["Complete blood count, kasama ang platelet count", "Dengue blood test (antigen o antibody)"],
    },
    treatments: {
      en: ["No specific antiviral medicine", "Rest and plenty of fluids", "Paracetamol for fever and pain; avoid aspirin and ibuprofen because they can increase bleeding", "Close monitoring and IV fluids in hospital for severe dengue"],
      fil: ["Walang tiyak na gamot laban sa virus", "Pahinga at maraming inumin", "Paracetamol para sa lagnat at sakit; iwasan ang aspirin at ibuprofen dahil puwedeng magpalala ng pagdurugo", "Masusing pagbabantay at suwero sa ospital para sa malalang dengue"],
    },
    prevention: {
      en: ["Remove, cover or clean water containers every week", "Wear long sleeves and use mosquito repellent", "Use window screens and mosquito nets, even during the day", "See a doctor early for a high fever"],
      fil: ["Itapon, takpan o linisin ang mga lalagyan ng tubig linggo-linggo", "Magsuot ng mahabang manggas at gumamit ng mosquito repellent", "Gumamit ng screen sa bintana at kulambo, kahit araw", "Magpatingin agad kapag mataas ang lagnat"],
    },
    departmentIds: ["dep-er", "dep-im", "dep-ped", "dep-lab"],
    specialties: ["Internal Medicine", "Pediatrics", "Emergency Medicine"],
    sources: [S.who("Dengue and severe dengue", "dengue-and-severe-dengue"), { title: "CDC: Symptoms of Dengue and Testing", url: "https://www.cdc.gov/dengue/signs-symptoms/index.html" }, S.nhs("Dengue", "dengue")],
  },
  {
    slug: "leptospirosis",
    name: { en: "Leptospirosis", fil: "Leptospirosis" },
    aka: { en: ["Lepto", "Weil's disease", "Rat fever"], fil: ["Lepto", "Sakit mula sa ihi ng daga"] },
    category: "Infections",
    summary: {
      en: "Leptospirosis is a bacterial infection people catch from water or soil contaminated with the urine of infected animals, especially rats. Cases rise after floods and heavy rain, and early treatment with antibiotics is important.",
      fil: "Ang leptospirosis ay impeksiyon ng bakterya na nakukuha sa tubig o lupang kontaminado ng ihi ng hayop na may sakit, lalo na ng daga. Dumarami ang kaso pagkatapos ng baha at malakas na ulan, kaya mahalaga ang maagang paggamot gamit ang antibiotic.",
    },
    symptoms: {
      en: ["Fever and chills", "Headache and muscle aches", "Red eyes", "Nausea, vomiting, diarrhea or belly pain", "Yellow skin or eyes (jaundice)"],
      fil: ["Lagnat at panginginig", "Sakit ng ulo at pananakit ng kalamnan", "Pamumula ng mata", "Pagduduwal, pagsusuka, pagtatae o pananakit ng tiyan", "Paninilaw ng balat o mata"],
    },
    causes: {
      en: "The bacteria live in the urine of infected animals and can stay in water or soil for weeks to months. They enter through cuts, the eyes, nose or mouth, for example when wading in floodwater. Symptoms usually start 2 to 30 days after exposure.",
      fil: "Nabubuhay ang bakterya sa ihi ng hayop na may sakit at puwedeng manatili sa tubig o lupa nang ilang linggo hanggang buwan. Pumapasok ito sa sugat, mata, ilong o bibig, halimbawa kapag lumusong sa baha. Kadalasang lumalabas ang sintomas 2 hanggang 30 araw matapos ma-expose.",
    },
    emergencySigns: {
      en: ["Yellowing of the skin or eyes", "Passing little or no urine", "Shortness of breath or coughing up blood", "Chest pain, swelling of the legs or a stiff neck"],
      fil: ["Paninilaw ng balat o mata", "Kaunti o walang ihi", "Hirap huminga o pag-ubo ng dugo", "Pananakit ng dibdib, pamamaga ng binti o paninigas ng leeg"],
    },
    diagnosis: {
      en: ["Telling the doctor about flood or animal exposure", "Blood tests", "Urine tests", "Kidney and liver function tests"],
      fil: ["Pagsabi sa doktor kung lumusong sa baha o na-expose sa hayop", "Pagsusuri ng dugo", "Pagsusuri ng ihi", "Pagsusuri ng bato at atay"],
    },
    treatments: {
      en: ["Antibiotics, started early and taken for the full course", "IV antibiotics and hospital care for severe illness"],
      fil: ["Antibiotic, sinimulan nang maaga at tinapos ang buong gamutan", "Antibiotic sa suwero at pagpapaospital sa malalang kaso"],
    },
    prevention: {
      en: ["Avoid wading or swimming in floodwater", "Wear boots and cover cuts with waterproof bandages", "Shower as soon as possible after contact with floodwater", "Tell a doctor promptly if you get sick after floodwater exposure"],
      fil: ["Iwasang lumusong o lumangoy sa baha", "Magsuot ng bota at takpan ang sugat ng waterproof na benda", "Maligo agad matapos madikit sa baha", "Magpatingin agad kapag nagkasakit matapos lumusong sa baha"],
    },
    departmentIds: ["dep-er", "dep-im", "dep-lab"],
    specialties: ["Internal Medicine", "Emergency Medicine"],
    sources: [{ title: "CDC: About Leptospirosis", url: "https://www.cdc.gov/leptospirosis/about/index.html" }, S.nhs("Leptospirosis", "leptospirosis")],
  },
  {
    slug: "typhoid-fever",
    name: { en: "Typhoid fever", fil: "Tipus (typhoid fever)" },
    aka: { en: ["Typhoid", "Enteric fever"], fil: ["Tipus", "Typhoid"] },
    category: "Infections",
    summary: {
      en: "Typhoid fever is a bacterial infection spread through food or water contaminated with faeces. It causes a long-lasting high fever and needs treatment with antibiotics.",
      fil: "Ang tipus ay impeksiyon ng bakterya na kumakalat sa pagkain o tubig na nakontamina ng dumi ng tao. Nagdudulot ito ng matagal na mataas na lagnat at kailangang gamutin ng antibiotic.",
    },
    symptoms: {
      en: ["High fever lasting more than 3 days", "Weakness and tiredness", "Headache", "Stomach pain", "Constipation or diarrhea, poor appetite, sometimes a rash"],
      fil: ["Mataas na lagnat nang higit sa 3 araw", "Panghihina at pagod", "Sakit ng ulo", "Pananakit ng tiyan", "Pagtitibi o pagtatae, kawalan ng gana, minsan pantal"],
    },
    causes: {
      en: "Typhoid is caused by Salmonella Typhi bacteria, which live only in people. It spreads through unsafe drinking water, food handled by someone who did not wash their hands, and poor sanitation. Some people carry the bacteria even after they feel well.",
      fil: "Sanhi ng tipus ang bakteryang Salmonella Typhi na sa tao lang nabubuhay. Kumakalat ito sa maruming inuming tubig, pagkaing hinawakan ng taong hindi naghugas ng kamay, at maruming kapaligiran. May mga taong nagdadala pa rin ng bakterya kahit magaling na.",
    },
    emergencySigns: {
      en: ["Severe belly pain", "Confusion or extreme weakness"],
      fil: ["Matinding pananakit ng tiyan", "Pagkalito o matinding panghihina"],
    },
    seeDoctor: {
      en: ["High fever and feeling very ill"],
      fil: ["Mataas na lagnat at sobrang masama ang pakiramdam"],
    },
    diagnosis: {
      en: ["Blood tests, including blood culture", "Stool tests in some cases"],
      fil: ["Pagsusuri ng dugo, kasama ang blood culture", "Pagsusuri ng dumi sa ilang kaso"],
    },
    treatments: {
      en: ["Antibiotics, taking the full course", "Fluids and rest", "Hospital care for severe illness or complications"],
      fil: ["Antibiotic, tapusin ang buong gamutan", "Inumin at pahinga", "Pagpapaospital sa malalang kaso o komplikasyon"],
    },
    prevention: {
      en: ["Drink safe, boiled or treated water", "Eat food that is well cooked and still hot", "Wash hands with soap after using the toilet and before eating", "Typhoid vaccination"],
      fil: ["Uminom ng malinis, pinakuluang o ginamot na tubig", "Kumain ng lutong-luto at mainit pang pagkain", "Maghugas ng kamay gamit ang sabon pagkatapos mag-CR at bago kumain", "Bakuna laban sa tipus"],
    },
    departmentIds: ["dep-im", "dep-ped", "dep-lab"],
    specialties: ["Internal Medicine", "Pediatrics"],
    sources: [S.who("Typhoid", "typhoid"), { title: "CDC: Symptoms of Typhoid Fever and Paratyphoid Fever", url: "https://www.cdc.gov/typhoid-fever/signs-symptoms/index.html" }],
  },

  // ---------------------------------------------------------------- Stomach
  {
    slug: "gastroenteritis",
    name: { en: "Diarrhea and vomiting (acute gastroenteritis)", fil: "Pagtatae at pagsusuka (gastroenteritis)" },
    aka: { en: ["Diarrhea", "Stomach flu", "LBM", "AGE", "Food poisoning"], fil: ["Pagtatae", "LBM", "Bulos", "Pagsusuka", "Nalason sa pagkain"] },
    category: "Stomach and digestion",
    summary: {
      en: "Diarrhea and vomiting are usually caused by a stomach infection and often get better in a few days. The main danger is dehydration, especially in babies, young children and older adults.",
      fil: "Kadalasang sanhi ng pagtatae at pagsusuka ang impeksiyon sa sikmura at madalas gumagaling sa loob ng ilang araw. Ang pangunahing panganib ay dehydration, lalo na sa sanggol, maliliit na bata at matatanda.",
    },
    symptoms: {
      en: ["Three or more loose or watery stools a day", "Vomiting", "Belly cramps", "Sometimes fever"],
      fil: ["Tatlo o higit pang malabnaw o matubig na dumi sa isang araw", "Pagsusuka", "Paghilab ng tiyan", "Minsan lagnat"],
    },
    causes: {
      en: "Viruses, bacteria and parasites spread through contaminated food or water and unwashed hands. Unsafe water storage and poor food hygiene raise the risk.",
      fil: "Mga virus, bakterya at parasito na kumakalat sa kontaminadong pagkain o tubig at hindi nahugasang kamay. Nakadaragdag sa panganib ang maruming imbakan ng tubig at maruming paghahanda ng pagkain.",
    },
    emergencySigns: {
      en: ["Signs of severe dehydration: very sleepy, sunken eyes, unable to drink, skin pinch goes back slowly", "Blood in stool or vomit, or green vomit", "Cannot keep any fluids down", "Severe belly pain"],
      fil: ["Senyales ng matinding dehydration: antok na antok, lubog na mata, hindi makainom, mabagal bumalik ang kinurot na balat", "Dugo sa dumi o suka, o kulay-berdeng suka", "Hindi makapagpanatili ng kahit anong inumin", "Matinding pananakit ng tiyan"],
    },
    seeDoctor: {
      en: ["Diarrhea lasting more than 7 days or vomiting more than 2 days"],
      fil: ["Pagtatae nang higit sa 7 araw o pagsusuka nang higit sa 2 araw"],
    },
    diagnosis: {
      en: ["Checking for dehydration", "Stool test in some cases", "Blood tests if severe"],
      fil: ["Pagsuri kung dehydrated", "Pagsusuri ng dumi sa ilang kaso", "Pagsusuri ng dugo kung malala"],
    },
    treatments: {
      en: ["Oral rehydration solution (ORS) to replace lost water and salts", "Zinc for children, as advised by a health worker", "Keep eating and keep breastfeeding", "IV fluids for severe dehydration"],
      fil: ["Oral rehydration solution (ORS) para mapalitan ang nawalang tubig at asin", "Zinc para sa bata, ayon sa payo ng health worker", "Patuloy na kumain at magpasuso", "Suwero para sa matinding dehydration"],
    },
    prevention: {
      en: ["Wash hands with soap", "Drink safe water", "Prepare and store food safely", "Rotavirus vaccine for babies", "Exclusive breastfeeding for the first 6 months"],
      fil: ["Maghugas ng kamay gamit ang sabon", "Uminom ng malinis na tubig", "Maghanda at mag-imbak ng pagkain nang malinis", "Bakuna laban sa rotavirus para sa sanggol", "Purong pagpapasuso sa unang 6 na buwan"],
    },
    departmentIds: ["dep-er", "dep-im", "dep-ped"],
    specialties: ["Pediatrics", "Internal Medicine", "Emergency Medicine"],
    sources: [S.who("Diarrhoeal disease", "diarrhoeal-disease"), S.nhs("Diarrhoea and vomiting", "diarrhoea-and-vomiting")],
  },
  {
    slug: "appendicitis",
    name: { en: "Appendicitis", fil: "Apendisitis (appendicitis)" },
    aka: { en: ["Inflamed appendix", "Burst appendix"], fil: ["Apendisitis", "Appendix", "Pumutok na appendix"] },
    category: "Stomach and digestion",
    summary: {
      en: "Appendicitis is a painful swelling and infection of the appendix, a small pouch attached to the bowel. It is a medical emergency that usually needs surgery.",
      fil: "Ang apendisitis ay masakit na pamamaga at impeksiyon ng appendix, isang maliit na bahagi na nakadugtong sa bituka. Emergency ito na kadalasang kailangang operahan.",
    },
    symptoms: {
      en: ["Pain that starts around the belly button and moves to the lower right belly", "Pain that gets worse when moving or coughing", "Nausea, vomiting and loss of appetite", "Fever", "Constipation or diarrhea"],
      fil: ["Pananakit na nagsisimula sa paligid ng pusod at lumilipat sa ibabang kanang bahagi ng tiyan", "Lumalalang sakit kapag gumagalaw o umuubo", "Pagduduwal, pagsusuka at kawalan ng gana", "Lagnat", "Pagtitibi o pagtatae"],
    },
    causes: {
      en: "A blockage inside the appendix raises pressure, cuts blood flow and causes infection. If it is not treated, the appendix can burst and spread infection through the belly.",
      fil: "Ang bara sa loob ng appendix ay nagpapataas ng presyon, humaharang sa daloy ng dugo at nagdudulot ng impeksiyon. Kapag hindi nagamot, puwedeng pumutok ang appendix at kumalat ang impeksiyon sa tiyan.",
    },
    emergencySigns: {
      en: ["Severe or worsening belly pain, especially in the lower right", "Pain that spreads across the whole belly", "Fever with a hard, tender belly", "Confusion, pale or blotchy skin, or fast breathing"],
      fil: ["Matindi o lumalalang pananakit ng tiyan, lalo na sa ibabang kanan", "Sakit na kumakalat sa buong tiyan", "Lagnat na may matigas at masakit na tiyan", "Pagkalito, maputla o batik-batik na balat, o mabilis na paghinga"],
    },
    diagnosis: {
      en: ["Physical exam of the belly", "Blood and urine tests", "Ultrasound or CT scan", "Pregnancy test when relevant"],
      fil: ["Pagsusuri ng tiyan", "Pagsusuri ng dugo at ihi", "Ultrasound o CT scan", "Pregnancy test kung kailangan"],
    },
    treatments: {
      en: ["Surgery to remove the appendix (appendectomy), keyhole or open", "Antibiotics", "In selected cases, antibiotics alone"],
      fil: ["Operasyon para tanggalin ang appendix (appendectomy), keyhole o bukas", "Antibiotic", "Sa piling kaso, antibiotic lamang"],
    },
    departmentIds: ["dep-er", "dep-sur", "dep-lab"],
    specialties: ["General Surgery", "Emergency Medicine"],
    sources: [S.medline("Appendicitis", "appendicitis.html"), S.nhs("Appendicitis", "appendicitis")],
  },
  {
    slug: "gallstones",
    name: { en: "Gallstones", fil: "Bato sa apdo (gallstones)" },
    aka: { en: ["Gallbladder stones", "Cholelithiasis", "Biliary colic"], fil: ["Bato sa apdo", "Gallstone", "Sakit sa apdo"] },
    category: "Stomach and digestion",
    summary: {
      en: "Gallstones are hard lumps that form in the gallbladder, the small organ under the liver that stores bile. Many people have no symptoms, but a stone that blocks the flow of bile can cause sudden, severe pain.",
      fil: "Ang gallstones ay matitigas na bukol na nabubuo sa apdo, ang maliit na organ sa ilalim ng atay na nag-iimbak ng bile. Marami ang walang sintomas, pero kapag nabarahan ng bato ang daloy ng bile, puwedeng biglang sumakit nang matindi.",
    },
    symptoms: {
      en: ["Sudden pain in the upper middle or upper right belly, often after a meal", "Pain that may spread to the back or right shoulder", "Nausea or vomiting", "Many people have no symptoms"],
      fil: ["Biglang pananakit sa itaas na gitna o itaas na kanang bahagi ng tiyan, madalas pagkatapos kumain", "Sakit na puwedeng umabot sa likod o kanang balikat", "Pagduduwal o pagsusuka", "Marami ang walang sintomas"],
    },
    causes: {
      en: "Gallstones form when substances in bile harden. They are more common in women, people over 40, people with extra weight, and after rapid weight loss.",
      fil: "Nabubuo ang gallstones kapag tumigas ang mga sangkap sa bile. Mas karaniwan ito sa kababaihan, edad 40 pataas, may sobrang timbang, at matapos ang mabilis na pagpayat.",
    },
    emergencySigns: {
      en: ["Sudden, severe belly pain", "Pain with high fever or chills", "Yellow skin or yellow eyes", "Pain spreading to the back with vomiting"],
      fil: ["Biglang matinding pananakit ng tiyan", "Sakit na may mataas na lagnat o panginginig", "Paninilaw ng balat o mata", "Sakit na umaabot sa likod na may pagsusuka"],
    },
    diagnosis: {
      en: ["Abdominal ultrasound", "Blood tests", "Other scans of the bile ducts if needed"],
      fil: ["Ultrasound ng tiyan", "Pagsusuri ng dugo", "Ibang scan ng daanan ng bile kung kailangan"],
    },
    treatments: {
      en: ["No treatment if there are no symptoms", "Surgery to remove the gallbladder (cholecystectomy), often keyhole", "A scope procedure to clear stones stuck in the bile duct", "Pain relief and a lower-fat diet while waiting"],
      fil: ["Walang gamutan kung walang sintomas", "Operasyon para tanggalin ang apdo (cholecystectomy), madalas keyhole", "Prosedyur gamit ang scope para alisin ang batong nakabara sa daanan ng bile", "Gamot sa sakit at mas kaunting matatabang pagkain habang naghihintay"],
    },
    departmentIds: ["dep-sur", "dep-er", "dep-lab"],
    specialties: ["General Surgery"],
    sources: [S.medline("Gallstones", "gallstones.html"), S.nhs("Gallstones", "gallstones")],
  },
  {
    slug: "hernia",
    name: { en: "Hernia", fil: "Luslos (hernia)" },
    aka: { en: ["Inguinal hernia", "Umbilical hernia", "Groin lump"], fil: ["Luslos", "Bukol sa singit", "Usli sa pusod"] },
    category: "Stomach and digestion",
    summary: {
      en: "A hernia is a bulge that forms when tissue or part of the bowel pushes through a weak spot in the muscle wall, most often in the groin or near the belly button. Many hernias need surgery to fix.",
      fil: "Ang luslos ay umbok na nabubuo kapag tumulak ang laman o bahagi ng bituka sa mahinang bahagi ng kalamnan, kadalasan sa singit o malapit sa pusod. Maraming luslos ang kailangang operahan para maayos.",
    },
    symptoms: {
      en: ["A lump in the groin, belly or near the belly button", "The lump gets bigger when coughing or straining and smaller when lying down", "Aching, heavy or dragging feeling"],
      fil: ["Bukol sa singit, tiyan o malapit sa pusod", "Lumalaki ang bukol kapag umuubo o umiire at lumiliit kapag nakahiga", "Pananakit, pagbigat o parang may humihila"],
    },
    causes: {
      en: "A weak spot in the muscle wall, sometimes present from birth, together with straining such as heavy lifting or a long-lasting cough. Extra weight and smoking raise the risk.",
      fil: "Mahinang bahagi ng kalamnan, minsan mula pagkapanganak, kasabay ng pag-ire gaya ng pagbubuhat ng mabigat o matagal na ubo. Nakadaragdag sa panganib ang sobrang timbang at paninigarilyo.",
    },
    emergencySigns: {
      en: ["The lump becomes hard, tender, red or dark, or can no longer be pushed back in", "Sudden pain in or around the lump", "A bloated belly, nausea or vomiting", "Not able to pass stool or wind", "Fever with any of these signs"],
      fil: ["Tumigas, sumakit, namula o umitim ang bukol, o hindi na maibalik", "Biglang pananakit sa bukol o sa paligid nito", "Paglaki ng tiyan, pagduduwal o pagsusuka", "Hindi makadumi o makautot", "Lagnat na may alinman sa mga senyales na ito"],
    },
    diagnosis: {
      en: ["Physical exam", "Ultrasound if the diagnosis is unclear"],
      fil: ["Pagsusuri ng doktor", "Ultrasound kung hindi malinaw"],
    },
    treatments: {
      en: ["Watchful waiting for some small hernias without symptoms", "Surgery to push the bulge back and strengthen the wall, often with a mesh, by keyhole or open repair"],
      fil: ["Pagbabantay muna para sa ilang maliit na luslos na walang sintomas", "Operasyon para ibalik ang umbok at patibayin ang kalamnan, madalas gamit ang mesh, keyhole o bukas"],
    },
    prevention: {
      en: ["Keep a healthy weight", "Lift heavy things carefully", "Treat a long-lasting cough and do not smoke"],
      fil: ["Panatilihin ang tamang timbang", "Mag-ingat sa pagbubuhat ng mabigat", "Ipagamot ang matagal na ubo at huwag manigarilyo"],
    },
    departmentIds: ["dep-sur"],
    specialties: ["General Surgery"],
    sources: [S.nhs("Hernia", "hernia"), S.medline("Hernia", "hernia.html")],
  },

  // ---------------------------------------------------------------- Kidneys
  {
    slug: "urinary-tract-infection",
    name: { en: "Urinary tract infection (UTI)", fil: "UTI (impeksiyon sa daanan ng ihi)" },
    aka: { en: ["UTI", "Bladder infection", "Cystitis", "Kidney infection"], fil: ["UTI", "Balisawsaw", "Impeksiyon sa ihi"] },
    category: "Kidneys and urinary",
    summary: {
      en: "A UTI is an infection of the bladder or other parts of the urinary tract. It is very common, especially in women, and is usually treated with antibiotics.",
      fil: "Ang UTI ay impeksiyon sa pantog o iba pang bahagi ng daanan ng ihi. Napakakaraniwan nito, lalo na sa kababaihan, at kadalasang ginagamot ng antibiotic.",
    },
    symptoms: {
      en: ["Pain or burning when urinating", "Needing to urinate often or urgently", "Cloudy, smelly or bloody urine", "Lower belly pain", "In children: fever, poor feeding, vomiting or bedwetting"],
      fil: ["Mahapdi o masakit na pag-ihi", "Madalas o biglaang pangangailangang umihi", "Malabo, mabaho o may dugong ihi", "Pananakit ng puson", "Sa bata: lagnat, ayaw dumede, pagsusuka o pag-ihi sa kama"],
    },
    causes: {
      en: "Most UTIs are caused by bacteria entering the urinary tract. Women get UTIs about four times as often as men. Diabetes, pregnancy, a urinary catheter and holding in urine raise the risk.",
      fil: "Kadalasang sanhi ng UTI ang bakteryang pumapasok sa daanan ng ihi. Halos apat na beses na mas madalas magka-UTI ang babae kaysa lalaki. Nakadaragdag sa panganib ang diabetes, pagbubuntis, catheter at pagpipigil ng ihi.",
    },
    emergencySigns: {
      en: ["High fever with chills and shaking", "Pain in the back or side below the ribs (possible kidney infection)", "Vomiting and unable to keep fluids down", "Confusion or drowsiness, especially in older adults"],
      fil: ["Mataas na lagnat na may panginginig", "Pananakit sa likod o tagiliran sa ilalim ng tadyang (posibleng impeksiyon sa bato)", "Pagsusuka at hindi makapagpanatili ng inumin", "Pagkalito o sobrang antok, lalo na sa matatanda"],
    },
    diagnosis: {
      en: ["Urinalysis (urine test)", "Urine culture", "Ultrasound for repeated or complicated infections"],
      fil: ["Urinalysis", "Urine culture", "Ultrasound kung paulit-ulit o komplikado ang impeksiyon"],
    },
    treatments: {
      en: ["Antibiotics, finishing the full course", "Drinking plenty of fluids", "Pain relief", "See a doctor promptly if pregnant, diabetic, a man or a child"],
      fil: ["Antibiotic, tapusin ang buong gamutan", "Uminom ng maraming tubig", "Gamot sa sakit", "Magpatingin agad kung buntis, may diabetes, lalaki o bata"],
    },
    prevention: {
      en: ["Drink enough water and do not hold in urine", "Wipe from front to back", "Urinate after sex", "Wear cotton underwear"],
      fil: ["Uminom ng sapat na tubig at huwag pigilan ang ihi", "Magpunas mula harap papunta likod", "Umihi pagkatapos makipagtalik", "Magsuot ng cotton na panloob"],
    },
    departmentIds: ["dep-im", "dep-ob", "dep-ped", "dep-lab"],
    specialties: ["Internal Medicine", "Obstetrics & Gynecology", "Pediatrics"],
    sources: [S.medline("Urinary Tract Infections", "urinarytractinfections.html"), S.nhs("Urinary tract infections (UTIs)", "urinary-tract-infections-utis")],
  },
  {
    slug: "kidney-stones",
    name: { en: "Kidney stones", fil: "Bato sa bato (kidney stones)" },
    aka: { en: ["Renal stones", "Nephrolithiasis", "Renal colic"], fil: ["Bato sa kidney", "Kidney stone", "Bato sa bato"] },
    category: "Kidneys and urinary",
    summary: {
      en: "Kidney stones are hard lumps that form from substances in urine. Small stones often pass on their own, but larger ones can block urine and cause severe pain.",
      fil: "Ang kidney stones ay matitigas na bukol na nabubuo mula sa mga sangkap sa ihi. Kadalasang kusang lumalabas ang maliliit, pero ang malalaki ay puwedeng bumara sa ihi at magdulot ng matinding sakit.",
    },
    symptoms: {
      en: ["Severe pain in the side or lower back that may spread to the groin, often coming in waves", "Blood in the urine", "Nausea or vomiting", "Needing to urinate often, or cloudy urine"],
      fil: ["Matinding pananakit sa tagiliran o ibabang likod na puwedeng umabot sa singit, madalas pabalik-balik", "Dugo sa ihi", "Pagduduwal o pagsusuka", "Madalas na pag-ihi o malabong ihi"],
    },
    causes: {
      en: "Stones form when chemicals in urine build up into crystals. Not drinking enough water is a major risk, along with a salty or high-protein diet, some medical conditions, certain medicines and a family history.",
      fil: "Nabubuo ang bato kapag naipon ang mga kemikal sa ihi at naging kristal. Malaking panganib ang kulang na pag-inom ng tubig, kasama ang maalat o mataas sa protina na pagkain, ilang kondisyong medikal, ilang gamot at lahi.",
    },
    emergencySigns: {
      en: ["Severe pain that does not go away", "Fever, chills or shivering with the pain", "Vomiting with the pain"],
      fil: ["Matinding sakit na hindi nawawala", "Lagnat, panginginig kasabay ng sakit", "Pagsusuka kasabay ng sakit"],
    },
    diagnosis: {
      en: ["Urine and blood tests", "Ultrasound", "CT scan", "Analysis of a passed stone"],
      fil: ["Pagsusuri ng ihi at dugo", "Ultrasound", "CT scan", "Pagsusuri ng batong lumabas"],
    },
    treatments: {
      en: ["Plenty of water and pain relief while a small stone passes", "Medicines that help the stone pass", "For larger stones: shock wave treatment, a thin scope to remove or break the stone, or surgery, done at centres that offer them"],
      fil: ["Maraming tubig at gamot sa sakit habang lumalabas ang maliit na bato", "Gamot na tumutulong palabasin ang bato", "Para sa malalaking bato: shock wave, manipis na scope para alisin o durugin ang bato, o operasyon, sa mga center na may ganitong serbisyo"],
    },
    prevention: {
      en: ["Drink enough water so your urine is pale", "Eat less salt", "Limit sugary and fizzy drinks", "Ask your doctor before major diet changes"],
      fil: ["Uminom ng sapat na tubig para maputla ang kulay ng ihi", "Bawasan ang asin", "Bawasan ang matatamis at softdrinks", "Kumonsulta sa doktor bago baguhin nang malaki ang pagkain"],
    },
    departmentIds: ["dep-er", "dep-im", "dep-lab"],
    specialties: ["Internal Medicine", "Emergency Medicine"],
    sources: [S.medline("Kidney Stones", "kidneystones.html"), S.nhs("Kidney stones", "kidney-stones")],
  },
  {
    slug: "chronic-kidney-disease",
    name: { en: "Chronic kidney disease (CKD)", fil: "Pangmatagalang sakit sa bato (CKD)" },
    aka: { en: ["CKD", "Kidney failure", "Renal failure"], fil: ["Sakit sa bato", "Mahinang kidney", "Nagda-dialysis"] },
    category: "Kidneys and urinary",
    summary: {
      en: "Chronic kidney disease means the kidneys are slowly losing their ability to filter waste from the blood. Diabetes and high blood pressure are the most common causes, and early tests and treatment can slow it down.",
      fil: "Ang CKD ay kapag dahan-dahang humihina ang kakayahan ng bato na salain ang dumi sa dugo. Diabetes at altapresyon ang pinakakaraniwang sanhi, at nakatutulong ang maagang pagsusuri at gamutan para bumagal ito.",
    },
    symptoms: {
      en: ["Usually no symptoms in the early stages", "Later: tiredness, swelling of the feet, ankles or hands", "Shortness of breath", "Nausea", "Blood in the urine"],
      fil: ["Kadalasang walang sintomas sa simula", "Sa kalaunan: pagod, pamamaga ng paa, bukung-bukong o kamay", "Hirap huminga", "Pagduduwal", "Dugo sa ihi"],
    },
    causes: {
      en: "Diabetes and high blood pressure cause most CKD. Kidney infections and inflammation, inherited kidney disease, repeated kidney stones and long-term use of some painkillers can also damage the kidneys.",
      fil: "Diabetes at altapresyon ang sanhi ng karamihan ng CKD. Puwede ring makasira sa bato ang impeksiyon at pamamaga nito, namamanang sakit sa bato, paulit-ulit na kidney stones at matagal na paggamit ng ilang painkiller.",
    },
    emergencySigns: {
      en: ["Severe shortness of breath", "Passing very little or no urine", "Chest pain or a very irregular heartbeat", "Confusion, extreme drowsiness or seizures"],
      fil: ["Matinding hirap huminga", "Napakaunti o walang ihi", "Pananakit ng dibdib o napaka-iregular na tibok ng puso", "Pagkalito, sobrang antok o pangingisay"],
    },
    diagnosis: {
      en: ["Blood tests such as creatinine to check kidney filtering", "Urine tests for protein", "Kidney ultrasound", "Regular testing for people with diabetes or high blood pressure"],
      fil: ["Pagsusuri ng dugo gaya ng creatinine para malaman ang pagsala ng bato", "Pagsusuri ng ihi para sa protina", "Ultrasound ng bato", "Regular na pagsusuri para sa may diabetes o altapresyon"],
    },
    treatments: {
      en: ["Controlling blood pressure and blood sugar", "Medicines that help protect the kidneys", "Diet changes, such as less salt", "Dialysis or a kidney transplant for kidney failure"],
      fil: ["Pagkontrol ng BP at asukal sa dugo", "Gamot na tumutulong protektahan ang bato", "Pagbabago sa pagkain, gaya ng bawas na asin", "Dialysis o kidney transplant kapag bumigay na ang bato"],
    },
    prevention: {
      en: ["Keep blood pressure and blood sugar on target", "Eat less salt", "Do not smoke and limit alcohol", "Ask your doctor before taking painkillers long term"],
      fil: ["Panatilihin sa tamang antas ang BP at asukal sa dugo", "Bawasan ang asin", "Huwag manigarilyo at bawasan ang alak", "Kumonsulta sa doktor bago uminom ng painkiller nang matagal"],
    },
    departmentIds: ["dep-im", "dep-lab"],
    specialties: ["Internal Medicine"],
    sources: [S.medline("Chronic Kidney Disease", "chronickidneydisease.html"), S.nhs("Chronic kidney disease", "kidney-disease")],
  },

  // ---------------------------------------------------------------- Hormones
  {
    slug: "type-2-diabetes",
    name: { en: "Type 2 diabetes", fil: "Type 2 diabetes" },
    aka: { en: ["Diabetes", "High blood sugar", "Diabetes mellitus"], fil: ["Diyabetis", "Mataas ang asukal", "May sugar"] },
    category: "Hormones and metabolism",
    summary: {
      en: "Type 2 diabetes is a long-term condition where the body does not use insulin well, so sugar builds up in the blood. With healthy habits, regular check-ups and medicines when needed, it can be well controlled.",
      fil: "Ang type 2 diabetes ay pangmatagalang kondisyon kung saan hindi nagagamit nang maayos ng katawan ang insulin kaya naiipon ang asukal sa dugo. Sa malusog na pamumuhay, regular na check-up at gamot kung kailangan, nakokontrol ito nang maayos.",
    },
    symptoms: {
      en: ["Often no symptoms for years", "Feeling very thirsty and urinating often", "Feeling hungry and tired", "Blurred vision", "Slow-healing wounds, numbness or tingling in the feet"],
      fil: ["Kadalasang walang sintomas nang ilang taon", "Laging nauuhaw at madalas umihi", "Laging gutom at pagod", "Panlalabo ng paningin", "Mabagal gumaling na sugat, pamamanhid o pangingilig ng paa"],
    },
    causes: {
      en: "It starts when the body's cells stop responding well to insulin. Extra weight, little physical activity, family history and age raise the risk.",
      fil: "Nagsisimula ito kapag hindi na tumutugon nang maayos ang mga selula ng katawan sa insulin. Nakadaragdag sa panganib ang sobrang timbang, kulang na galaw, lahi at edad.",
    },
    emergencySigns: {
      en: ["Very high sugar with vomiting, belly pain, deep or fast breathing, fruity-smelling breath, drowsiness or confusion", "Very low sugar with confusion, a seizure or loss of consciousness", "Low sugar that does not get better after taking something sweet"],
      fil: ["Napakataas na asukal na may pagsusuka, pananakit ng tiyan, malalim o mabilis na paghinga, amoy-prutas na hininga, antok o pagkalito", "Napakababang asukal na may pagkalito, pangingisay o pagkawala ng malay", "Mababang asukal na hindi bumubuti matapos kumain o uminom ng matamis"],
    },
    diagnosis: {
      en: ["HbA1c blood test (average sugar over about 3 months)", "Fasting blood sugar", "Random blood sugar", "Regular kidney, eye and foot checks"],
      fil: ["HbA1c (average na asukal sa nakaraang mga 3 buwan)", "Fasting blood sugar", "Random blood sugar", "Regular na pagsusuri ng bato, mata at paa"],
    },
    treatments: {
      en: ["Healthy eating and regular physical activity", "Losing weight if overweight", "Diabetes tablets, insulin or other injectable medicines when needed", "Controlling blood pressure and cholesterol", "Checking blood sugar at home"],
      fil: ["Masustansiyang pagkain at regular na ehersisyo", "Pagbabawas ng timbang kung sobra", "Tableta, insulin o ibang iniksiyon para sa diabetes kung kailangan", "Pagkontrol ng BP at kolesterol", "Pagsusuri ng blood sugar sa bahay gamit ang glucometer"],
    },
    prevention: {
      en: ["Keep a healthy weight", "Be active at least 150 minutes a week", "Limit sugar and sugary drinks", "Avoid tobacco", "Get your blood sugar checked if you are at risk"],
      fil: ["Panatilihin ang tamang timbang", "Maging aktibo nang hindi bababa sa 150 minuto kada linggo", "Bawasan ang asukal at matatamis na inumin", "Iwasan ang sigarilyo", "Magpasuri ng asukal kung may panganib"],
    },
    departmentIds: ["dep-im", "dep-lab"],
    specialties: ["Internal Medicine"],
    sources: [
      S.who("Diabetes", "diabetes"),
      S.medline("Diabetes Type 2", "diabetestype2.html"),
      S.nhs("Diabetic ketoacidosis", "diabetic-ketoacidosis"),
      S.nhs("Low blood sugar (hypoglycaemia)", "low-blood-sugar-hypoglycaemia"),
    ],
  },
  {
    slug: "thyroid-disorders",
    name: { en: "Thyroid disorders", fil: "Sakit sa thyroid" },
    aka: { en: ["Goiter", "Hypothyroidism", "Hyperthyroidism", "Thyroid nodule"], fil: ["Goiter", "Bosyo", "Hypothyroid", "Hyperthyroid"] },
    category: "Hormones and metabolism",
    summary: {
      en: "The thyroid is a gland in the neck that makes hormones controlling your energy, heart rate and weight. It can make too little hormone (hypothyroidism), too much (hyperthyroidism), or become enlarged (goiter) or lumpy (nodules).",
      fil: "Ang thyroid ay glandula sa leeg na gumagawa ng hormone na kumokontrol sa lakas, tibok ng puso at timbang. Puwede itong kulang gumawa ng hormone (hypothyroidism), sobra (hyperthyroidism), lumaki (goiter o bosyo) o magkabukol (nodule).",
    },
    symptoms: {
      en: ["Underactive: tiredness, feeling cold, weight gain, constipation, dry skin, low mood", "Overactive: weight loss, fast or irregular heartbeat, feeling hot, shaking, anxiety, poor sleep", "Swelling at the front of the neck"],
      fil: ["Kulang (hypo): pagod, laging nilalamig, pagbigat ng timbang, pagtitibi, tuyong balat, lungkot", "Sobra (hyper): pagpayat, mabilis o iregular na tibok ng puso, laging naiinitan, panginginig, pagkabalisa, hirap matulog", "Pamamaga sa harap ng leeg"],
    },
    causes: {
      en: "Autoimmune conditions, where the immune system attacks the thyroid, are common causes of both underactive and overactive thyroid. Nodules, inflammation, some medicines, past thyroid treatment and lack of iodine can also play a part. These conditions are more common in women.",
      fil: "Karaniwang sanhi ng kulang o sobrang thyroid ang autoimmune na kondisyon, kung saan inaatake ng resistensiya ang thyroid. Puwede ring sanhi ang nodule, pamamaga, ilang gamot, naunang gamutan sa thyroid at kakulangan sa iodine. Mas karaniwan ito sa kababaihan.",
    },
    emergencySigns: {
      en: ["A sudden, severe flare-up of overactive thyroid symptoms (thyroid storm), such as a very fast heartbeat with agitation or confusion"],
      fil: ["Biglang matinding paglala ng sintomas ng sobrang thyroid (thyroid storm), gaya ng napakabilis na tibok ng puso na may pagkabalisa o pagkalito"],
    },
    diagnosis: {
      en: ["Thyroid blood tests (TSH and thyroid hormones)", "Thyroid ultrasound", "Needle biopsy of a nodule if needed"],
      fil: ["Pagsusuri ng thyroid sa dugo (TSH at thyroid hormones)", "Ultrasound ng thyroid", "Needle biopsy ng nodule kung kailangan"],
    },
    treatments: {
      en: ["Underactive: daily thyroid hormone replacement with regular blood tests", "Overactive: medicines that lower hormone production, radioactive iodine or surgery", "Surgery for some large goiters or suspicious nodules"],
      fil: ["Kulang: araw-araw na pamalit na thyroid hormone at regular na pagsusuri ng dugo", "Sobra: gamot na nagpapababa ng paggawa ng hormone, radioactive iodine o operasyon", "Operasyon para sa ilang malaking goiter o kahina-hinalang nodule"],
    },
    prevention: {
      en: ["Use iodised salt", "Get checked if you have a family history or symptoms"],
      fil: ["Gumamit ng iodized na asin", "Magpasuri kung may lahi o sintomas"],
    },
    departmentIds: ["dep-im", "dep-lab"],
    specialties: ["Internal Medicine"],
    sources: [
      S.medline("Thyroid Diseases", "thyroiddiseases.html"),
      S.nhs("Underactive thyroid (hypothyroidism)", "underactive-thyroid-hypothyroidism"),
      S.nhs("Overactive thyroid (hyperthyroidism)", "overactive-thyroid-hyperthyroidism"),
    ],
  },

  // ---------------------------------------------------------------- Women
  {
    slug: "pregnancy-care",
    name: { en: "Pregnancy care (prenatal check-ups)", fil: "Pangangalaga sa pagbubuntis (prenatal)" },
    aka: { en: ["Prenatal care", "Antenatal care", "Pregnancy check-up"], fil: ["Prenatal", "Pagpapa-check-up ng buntis", "Buntis"] },
    category: "Women's health and pregnancy",
    summary: {
      en: "Prenatal care is the regular health care you get while pregnant, to keep you and your baby healthy and to catch problems early. WHO recommends at least eight prenatal contacts, with the first in the first 12 weeks.",
      fil: "Ang prenatal care ay regular na pagpapatingin habang buntis para manatiling malusog ka at ang sanggol at maagapan ang anumang problema. Inirerekomenda ng WHO ang hindi bababa sa walong prenatal na pagpapatingin, at ang una ay sa unang 12 linggo.",
    },
    // For this entry, `symptoms` lists what is checked at visits and `causes`
    // explains why prenatal care matters (it is not an illness).
    symptoms: {
      en: ["Blood pressure and weight checks", "Measuring the belly to follow the baby's growth", "Checking the baby's heartbeat", "Checking for swelling of the hands and feet"],
      fil: ["Pagkuha ng BP at timbang", "Pagsukat ng tiyan para masundan ang paglaki ng sanggol", "Pakikinig sa tibok ng puso ng sanggol", "Pagtingin kung may pamamaga ng kamay at paa"],
    },
    causes: {
      en: "Regular visits let your doctor or midwife catch problems early, when they are easier to treat. Severe bleeding, infection and high blood pressure in pregnancy are among the leading causes of maternal deaths worldwide, and good care during pregnancy and birth helps prevent them. Visits become more frequent toward the end of pregnancy and for higher-risk pregnancies.",
      fil: "Sa regular na pagpapatingin, naaagapan ng doktor o midwife ang problema habang mas madali pa itong gamutin. Kabilang ang matinding pagdurugo, impeksiyon at altapresyon sa pagbubuntis sa mga pangunahing sanhi ng pagkamatay ng mga ina sa buong mundo, at nakatutulong ang maayos na pangangalaga habang buntis at sa panganganak para maiwasan ang mga ito. Mas dumadalas ang pagpapatingin habang papalapit ang panganganak at kung mas maselan ang pagbubuntis.",
    },
    emergencySigns: {
      en: ["Vaginal bleeding or leaking fluid", "Baby moving less or not at all", "Severe headache, blurred vision or swelling of the face and hands", "Fever of 38°C or higher", "Severe belly pain, trouble breathing, chest pain or a fast-beating heart", "Dizziness or fainting", "Severe swelling, redness or pain in a leg or arm", "Severe nausea and vomiting", "Overwhelming tiredness", "Thoughts of harming yourself or your baby", "After birth: heavy bleeding (soaking a pad within an hour)"],
      fil: ["Pagdurugo o pagtagas ng tubig sa ari", "Humina o tumigil ang galaw ng sanggol", "Matinding sakit ng ulo, panlalabo ng paningin o pamamaga ng mukha at kamay", "Lagnat na 38°C pataas", "Matinding pananakit ng tiyan, hirap huminga, pananakit ng dibdib o napakabilis na tibok ng puso", "Pagkahilo o pagkahimatay", "Matinding pamamaga, pamumula o pananakit ng binti o braso", "Matinding pagduduwal at pagsusuka", "Sobra-sobrang pagod", "Pag-iisip na saktan ang sarili o ang sanggol", "Pagkapanganak: malakas na pagdurugo (napupuno ang napkin sa loob ng isang oras)"],
    },
    erNotes: {
      en: ["These signs still count during pregnancy and in the year after giving birth. Tell the ER team you are pregnant or recently gave birth."],
      fil: ["Mahalaga ang mga senyales na ito habang buntis at hanggang isang taon matapos manganak. Sabihin sa ER team na buntis ka o kapapanganak mo lang."],
    },
    diagnosis: {
      en: ["Pregnancy test", "Blood tests and urine tests", "Blood pressure and weight checks at every visit", "Ultrasound, including one early scan before 24 weeks"],
      fil: ["Pregnancy test", "Pagsusuri ng dugo at ihi", "Pagkuha ng BP at timbang sa bawat check-up", "Ultrasound, kasama ang isang maagang scan bago ang 24 na linggo"],
    },
    treatments: {
      en: ["Daily iron and folic acid supplements as advised", "Tetanus vaccination based on your vaccine history", "Advice on healthy eating and staying active", "Avoiding tobacco, alcohol and unprescribed medicines", "Planning for a facility birth with a skilled attendant"],
      fil: ["Araw-araw na iron at folic acid ayon sa payo", "Bakuna laban sa tetano batay sa naunang bakuna", "Payo sa masustansiyang pagkain at pagiging aktibo", "Pag-iwas sa sigarilyo, alak at gamot na hindi inireseta", "Pagplano ng panganganak sa pasilidad na may sanay na doktor o midwife"],
    },
    prevention: {
      en: ["Start check-ups early, within the first 12 weeks", "Attend all scheduled visits", "Talk to your doctor before starting or stopping any medicine"],
      fil: ["Magpa-check-up nang maaga, sa unang 12 linggo", "Pumunta sa lahat ng nakatakdang check-up", "Kumonsulta sa doktor bago magsimula o tumigil sa anumang gamot"],
    },
    departmentIds: ["dep-ob", "dep-lab"],
    specialties: ["Obstetrics & Gynecology"],
    sources: [
      S.medline("Prenatal Care", "prenatalcare.html"),
      { title: "WHO: New guidelines on antenatal care for a positive pregnancy experience", url: "https://www.who.int/news/item/07-11-2016-new-guidelines-on-antenatal-care-for-a-positive-pregnancy-experience" },
      { title: "CDC: Urgent Maternal Warning Signs", url: "https://www.cdc.gov/hearher/maternal-warning-signs/index.html" },
      S.who("Maternal mortality", "maternal-mortality"),
    ],
  },
  {
    slug: "preeclampsia",
    name: { en: "Preeclampsia (high blood pressure in pregnancy)", fil: "Preeclampsia (altapresyon sa pagbubuntis)" },
    aka: { en: ["Pre-eclampsia", "Pregnancy hypertension", "Eclampsia", "Toxemia"], fil: ["High blood sa buntis", "Eclampsia", "Pre-eclampsia"] },
    category: "Women's health and pregnancy",
    summary: {
      en: "Preeclampsia is high blood pressure that starts after 20 weeks of pregnancy or in the weeks after birth, often with protein in the urine. It can be dangerous for both mother and baby, so blood pressure and urine are checked at every prenatal visit.",
      fil: "Ang preeclampsia ay altapresyon na nagsisimula pagkalipas ng 20 linggo ng pagbubuntis o sa mga linggo matapos manganak, madalas na may protina sa ihi. Puwede itong mapanganib sa ina at sanggol, kaya sinusuri ang BP at ihi sa bawat prenatal check-up.",
    },
    symptoms: {
      en: ["Often no symptoms at first", "Severe headache that does not go away", "Blurred vision or seeing flashing lights", "Pain below the ribs", "Sudden swelling of the face, hands or feet"],
      fil: ["Kadalasang walang sintomas sa simula", "Matinding sakit ng ulo na hindi nawawala", "Panlalabo ng paningin o may nakikitang kislap", "Pananakit sa ilalim ng tadyang", "Biglang pamamaga ng mukha, kamay o paa"],
    },
    causes: {
      en: "The exact cause is not known. Risk is higher with a first pregnancy, high blood pressure, diabetes or kidney disease before pregnancy, preeclampsia in a past pregnancy, twins, age 40 or over, obesity, and a family history.",
      fil: "Hindi pa alam ang eksaktong sanhi. Mas mataas ang panganib sa unang pagbubuntis, may altapresyon, diabetes o sakit sa bato bago magbuntis, nagka-preeclampsia dati, kambal, edad 40 pataas, sobrang timbang at may lahi nito.",
    },
    emergencySigns: {
      en: ["Seizure (fit)", "Severe headache that does not ease with simple painkillers", "Blurred vision or seeing flashing lights", "Sudden swelling of the face or hands", "Severe pain below the ribs or vomiting", "Trouble breathing", "Feeling very unwell", "Baby moving less"],
      fil: ["Pangingisay", "Matinding sakit ng ulo na hindi gumagaan sa karaniwang pain reliever", "Panlalabo ng paningin o may nakikitang kislap", "Biglang pamamaga ng mukha o kamay", "Matinding sakit sa ilalim ng tadyang o pagsusuka", "Hirap huminga", "Sobrang masama ang pakiramdam", "Humina ang galaw ng sanggol"],
    },
    erNotes: {
      en: ["These signs also count in the first weeks after giving birth"],
      fil: ["Mahalaga rin ang mga senyales na ito sa mga unang linggo matapos manganak"],
    },
    diagnosis: {
      en: ["Blood pressure checks", "Urine test for protein", "Blood tests for the liver, kidneys and platelets", "Ultrasound to check the baby's growth"],
      fil: ["Pagkuha ng BP", "Pagsusuri ng ihi para sa protina", "Pagsusuri ng dugo para sa atay, bato at platelets", "Ultrasound para tingnan ang paglaki ng sanggol"],
    },
    treatments: {
      en: ["Closer monitoring with more frequent visits and scans", "Blood pressure medicines that are safe in pregnancy", "Hospital care and medicine to prevent seizures in severe cases", "Early delivery when it is safer for mother and baby"],
      fil: ["Mas malapit na pagbabantay at mas madalas na check-up at scan", "Gamot sa BP na ligtas sa buntis", "Pagpapaospital at gamot laban sa pangingisay sa malalang kaso", "Maagang pagpapaanak kung mas ligtas ito para sa ina at sanggol"],
    },
    prevention: {
      en: ["Go to all prenatal check-ups", "If you are at high risk, your doctor may advise low-dose aspirin; take it only if prescribed", "Keep a healthy weight before and during pregnancy"],
      fil: ["Pumunta sa lahat ng prenatal check-up", "Kung mataas ang panganib, puwedeng ipayo ng doktor ang mababang dose ng aspirin; inumin lang kung inireseta", "Panatilihin ang tamang timbang bago at habang buntis"],
    },
    departmentIds: ["dep-ob", "dep-er", "dep-lab"],
    specialties: ["Obstetrics & Gynecology", "Emergency Medicine"],
    sources: [S.nhs("Pre-eclampsia", "pre-eclampsia"), S.medline("High Blood Pressure in Pregnancy", "preeclampsia.html")],
  },

  // ---------------------------------------------------------------- Children
  {
    slug: "fever-in-children",
    name: { en: "Fever in children", fil: "Lagnat ng bata" },
    aka: { en: ["High temperature", "Febrile child", "Febrile seizure"], fil: ["Lagnat", "Sinat", "Kombulsiyon dahil sa lagnat"] },
    category: "Children's health",
    summary: {
      en: "A fever is a temperature of 38°C or higher and is usually the body fighting an infection. Most fevers in children get better on their own, but some signs mean your child needs a doctor or the ER right away.",
      fil: "Ang lagnat ay temperaturang 38°C pataas at kadalasang tanda na nilalabanan ng katawan ang impeksiyon. Karamihan ng lagnat ng bata ay kusang gumagaling, pero may mga senyales na kailangang dalhin agad sa doktor o ER.",
    },
    symptoms: {
      en: ["Temperature of 38°C or higher", "Feeling hot, sweaty or shivery", "Fussiness, tiredness or poor appetite"],
      fil: ["Temperaturang 38°C pataas", "Mainit, pinagpapawisan o nanginginig", "Iritable, matamlay o walang gana"],
    },
    causes: {
      en: "Most fevers are the body fighting an infection caused by viruses or bacteria. Infections such as dengue, pneumonia and urinary tract infections can also start with fever, so a doctor may run tests. Some childhood vaccines can cause a mild fever.",
      fil: "Kadalasang tanda ang lagnat na nilalabanan ng katawan ang impeksiyon mula sa virus o bakterya. Puwede ring magsimula sa lagnat ang dengue, pulmonya at UTI, kaya puwedeng magpasuri ang doktor. Puwedeng magdulot ang ilang bakuna ng bata ng mahinang lagnat.",
    },
    emergencySigns: {
      en: ["Baby under 3 months with 38°C or higher", "Seizure, especially a first one", "Stiff neck, or a rash that does not fade when pressed with a glass", "Very sleepy, hard to wake or confused", "Fast or difficult breathing, or blue, grey or blotchy skin or lips", "Not drinking, or signs of dehydration", "Vomits everything and cannot keep anything down"],
      fil: ["Sanggol na wala pang 3 buwan na may 38°C pataas", "Pangingisay, lalo na kung unang beses", "Paninigas ng leeg, o pantal na hindi nawawala kapag diniinan ng baso", "Antok na antok, mahirap gisingin o nalilito", "Mabilis o hirap na paghinga, o kulay-asul, abo o batik-batik na balat o labi", "Ayaw uminom, o may senyales ng dehydration", "Isinusuka ang lahat ng kinakain o iniinom"],
    },
    seeDoctor: {
      en: ["Fever lasting 5 days or more"],
      fil: ["Lagnat nang 5 araw o higit pa"],
    },
    diagnosis: {
      en: ["Physical exam to find the cause", "Blood tests such as CBC or dengue tests", "Urine test", "Chest X-ray if pneumonia is suspected"],
      fil: ["Pagsusuri ng doktor para hanapin ang sanhi", "Pagsusuri ng dugo gaya ng CBC o dengue test", "Pagsusuri ng ihi", "Chest X-ray kung may hinalang pulmonya"],
    },
    treatments: {
      en: ["Plenty of fluids; keep breastfeeding", "Fever medicine only if the child is distressed, in the right dose for age and weight", "Never give aspirin to children", "Treating the cause, for example antibiotics for bacterial infections"],
      fil: ["Maraming inumin; ituloy ang pagpapasuso", "Gamot sa lagnat kung nahihirapan lang ang bata, sa tamang dose ayon sa edad at timbang", "Huwag kailanman bigyan ng aspirin ang bata", "Paggamot sa sanhi, halimbawa antibiotic para sa impeksiyon ng bakterya"],
    },
    prevention: {
      en: ["Keep your child's vaccines up to date", "Handwashing", "Protect children from mosquito bites"],
      fil: ["Kumpletuhin ang bakuna ng bata", "Paghuhugas ng kamay", "Protektahan ang bata sa kagat ng lamok"],
    },
    departmentIds: ["dep-ped", "dep-er", "dep-lab"],
    specialties: ["Pediatrics", "Pediatrics (Newborn care)", "Emergency Medicine"],
    sources: [S.nhs("High temperature (fever) in children", "fever-in-children"), S.medline("Fever", "fever.html"), IMCI],
  },
  {
    slug: "measles",
    name: { en: "Measles", fil: "Tigdas (measles)" },
    aka: { en: ["Rubeola"], fil: ["Tigdas"] },
    category: "Children's health",
    summary: {
      en: "Measles is a very contagious viral illness that causes fever and a rash and can lead to pneumonia, brain swelling and death, especially in young children. Two doses of measles vaccine give strong protection.",
      fil: "Ang tigdas ay napakadaling makahawang sakit na dulot ng virus na nagdudulot ng lagnat at pantal, at puwedeng humantong sa pulmonya, pamamaga ng utak at kamatayan, lalo na sa maliliit na bata. Malakas na proteksiyon ang dalawang dose ng bakuna laban sa tigdas.",
    },
    symptoms: {
      en: ["High fever, cough, runny nose and red, watery eyes", "Tiny white spots inside the mouth", "A red rash 3 to 5 days later, starting on the face and spreading down the body"],
      fil: ["Mataas na lagnat, ubo, sipon at mapula at maluhang mata", "Maliliit na puting batik sa loob ng bibig", "Pulang pantal makalipas ang 3 hanggang 5 araw, nagsisimula sa mukha pababa sa katawan"],
    },
    causes: {
      en: "The measles virus spreads through the air when an infected person coughs or sneezes, and can stay in the air for up to two hours. People are contagious from four days before to four days after the rash appears. Unvaccinated and malnourished children are at highest risk.",
      fil: "Kumakalat ang virus ng tigdas sa hangin kapag umubo o bumahing ang may sakit, at puwedeng manatili sa hangin nang hanggang dalawang oras. Nakahahawa ang tao mula apat na araw bago hanggang apat na araw matapos lumabas ang pantal. Pinakananganganib ang mga batang hindi bakunado at malnourished.",
    },
    emergencySigns: {
      en: ["Fast or difficult breathing", "Seizure, extreme sleepiness or confusion", "Unable to drink, or signs of dehydration", "Severe diarrhea"],
      fil: ["Mabilis o hirap na paghinga", "Pangingisay, sobrang antok o pagkalito", "Hindi makainom, o may senyales ng dehydration", "Matinding pagtatae"],
    },
    diagnosis: {
      en: ["Exam of the rash and symptoms", "Blood or swab tests to confirm the virus"],
      fil: ["Pagsusuri ng pantal at sintomas", "Pagsusuri ng dugo o swab para kumpirmahin ang virus"],
    },
    treatments: {
      en: ["No specific antiviral cure; care focuses on rest, fluids and fever relief", "Vitamin A for children, as advised by a health worker", "Antibiotics for complications such as pneumonia or ear infection", "Keeping the child away from others while contagious"],
      fil: ["Walang tiyak na gamot laban sa virus; pahinga, inumin at pampababa ng lagnat ang gamutan", "Vitamin A para sa bata, ayon sa payo ng health worker", "Antibiotic para sa komplikasyon gaya ng pulmonya o impeksiyon sa tainga", "Ilayo ang bata sa iba habang nakahahawa"],
    },
    prevention: {
      en: ["Two doses of measles-containing vaccine for every child", "Check that older children and adults are vaccinated"],
      fil: ["Dalawang dose ng bakuna laban sa tigdas para sa bawat bata", "Tiyaking bakunado rin ang mas malalaking bata at matatanda"],
    },
    departmentIds: ["dep-ped", "dep-er"],
    specialties: ["Pediatrics"],
    sources: [S.who("Measles", "measles"), { title: "CDC: Measles Symptoms and Complications", url: "https://www.cdc.gov/measles/signs-symptoms/index.html" }],
  },

  // ---------------------------------------------------------------- Bones
  {
    slug: "fractures",
    name: { en: "Broken bones (fractures)", fil: "Bali ng buto (fracture)" },
    aka: { en: ["Fracture", "Broken arm", "Broken leg"], fil: ["Bali", "Nabalian", "Lamat sa buto"] },
    category: "Bones, joints and injuries",
    summary: {
      en: "A fracture is a break or crack in a bone, usually from a fall, road accident or sports injury. Most fractures heal well with the bone held still in a cast or splint, and some need surgery.",
      fil: "Ang fracture ay bali o lamat sa buto, kadalasan dahil sa pagkahulog, aksidente sa daan o pinsala sa sports. Karamihan ay gumagaling nang maayos kapag hindi ginagalaw ang buto gamit ang cast o splint, at ang ilan ay kailangang operahan.",
    },
    symptoms: {
      en: ["Severe pain after an injury", "Swelling and bruising", "A limb that looks bent or out of shape", "Trouble moving or putting weight on the area"],
      fil: ["Matinding sakit matapos ang pinsala", "Pamamaga at pasa", "Mukhang baluktot o wala sa hugis ang braso o binti", "Hirap igalaw o tapakan"],
    },
    causes: {
      en: "Falls, road accidents and sports injuries cause most fractures. Repeated stress can cause small cracks. Weak bones from osteoporosis break more easily, especially in older adults.",
      fil: "Karamihan ng bali ay dahil sa pagkahulog, aksidente sa daan at pinsala sa sports. Puwedeng magdulot ng maliliit na lamat ang paulit-ulit na stress. Mas madaling mabali ang mahinang buto dahil sa osteoporosis, lalo na sa matatanda.",
    },
    emergencySigns: {
      en: ["Bone poking through the skin", "Heavy bleeding from a deep cut", "The limb is numb, tingling or changing colour", "The limb has changed shape or angle"],
      fil: ["Lumalabas ang buto sa balat", "Malakas na pagdurugo mula sa malalim na sugat", "Namamanhid, nangingilig o nag-iiba ng kulay ang braso o binti", "Nag-iba ang hugis o anggulo ng braso o binti"],
    },
    diagnosis: {
      en: ["Physical exam", "X-ray", "CT scan or other imaging for some injuries"],
      fil: ["Pagsusuri ng doktor", "X-ray", "CT scan o ibang imaging para sa ilang pinsala"],
    },
    treatments: {
      en: ["A splint or cast to hold the bone still, usually for several weeks", "Putting the bone back in line (reduction) with pain relief", "Surgery with plates, pins or screws for some breaks", "Physiotherapy after healing"],
      fil: ["Splint o cast para hindi gumalaw ang buto, kadalasan nang ilang linggo", "Pag-aayos ng posisyon ng buto (reduction) na may gamot sa sakit", "Operasyon gamit ang plate, pin o turnilyo para sa ilang bali", "Physiotherapy pagkatapos gumaling"],
    },
    prevention: {
      en: ["Wear seatbelts and helmets", "Remove tripping hazards at home", "Get enough calcium, vitamin D and exercise", "Use protective gear in sports"],
      fil: ["Magsuot ng seatbelt at helmet", "Alisin ang mga puwedeng katisuran sa bahay", "Kumuha ng sapat na calcium, vitamin D at ehersisyo", "Gumamit ng proteksiyon sa sports"],
    },
    departmentIds: ["dep-er", "dep-sur", "dep-lab"],
    specialties: ["Orthopedic Surgery", "Emergency Medicine"],
    sources: [S.medline("Fractures", "fractures.html"), S.nhs("Broken arm or wrist", "broken-arm-or-wrist")],
  },

  // ---------------------------------------------------------------- Emergencies
  {
    slug: "anaphylaxis",
    name: { en: "Severe allergic reaction (anaphylaxis)", fil: "Matinding allergy (anaphylaxis)" },
    aka: { en: ["Anaphylactic shock", "Allergic reaction"], fil: ["Allergy", "Anaphylactic shock", "Namantal at hirap huminga"] },
    category: "Emergencies",
    summary: {
      en: "Anaphylaxis is a severe, life-threatening allergic reaction that develops within minutes. It needs emergency treatment right away.",
      fil: "Ang anaphylaxis ay matindi at mapanganib na allergy na lumalabas sa loob ng ilang minuto. Kailangan agad ng emergency na gamutan.",
    },
    symptoms: {
      en: ["Swelling of the lips, tongue, face or throat", "Wheezing, fast or difficult breathing, trouble swallowing", "Hives or an itchy rash", "Dizziness, fainting, cold or pale skin", "Vomiting or belly pain"],
      fil: ["Pamamaga ng labi, dila, mukha o lalamunan", "Paghuni, mabilis o hirap na paghinga, hirap lumunok", "Pantal o makating rashes", "Pagkahilo, pagkahimatay, malamig o maputlang balat", "Pagsusuka o pananakit ng tiyan"],
    },
    causes: {
      en: "Common triggers are some foods (such as nuts, milk, eggs, fish, shellfish and sesame), some medicines, insect stings and latex. Sometimes no cause is found.",
      fil: "Karaniwang nagpapasimula nito ang ilang pagkain (gaya ng mani, gatas, itlog, isda, hipon at iba pang lamang-dagat, at linga), ilang gamot, tusok ng bubuyog o putakti, at latex. Minsan walang nakikitang sanhi.",
    },
    emergencySigns: {
      en: ["Any trouble breathing or swallowing, throat swelling or fainting after a trigger: call 911 and go to the ER now"],
      fil: ["Anumang hirap huminga o lumunok, pamamaga ng lalamunan o pagkahimatay matapos ma-expose: tumawag sa 911 at pumunta agad sa ER"],
    },
    erNotes: {
      en: ["Use an adrenaline (epinephrine) auto-injector if one has been prescribed", "Lie flat with legs raised, or sit up if breathing is hard; do not stand or walk"],
      fil: ["Gamitin ang adrenaline (epinephrine) auto-injector kung may reseta", "Humiga nang nakataas ang paa, o umupo kung hirap huminga; huwag tumayo o maglakad"],
    },
    diagnosis: {
      en: ["Diagnosis is based on symptoms and what happened", "Allergy testing later to find the trigger"],
      fil: ["Batay sa sintomas at sa nangyari ang diagnosis", "Allergy test pagkatapos para malaman ang sanhi"],
    },
    treatments: {
      en: ["Adrenaline (epinephrine) injection", "Oxygen and IV fluids", "Observation in hospital for several hours", "Referral to an allergy specialist and a plan for the future"],
      fil: ["Iniksiyon ng adrenaline (epinephrine)", "Oxygen at suwero", "Pagbabantay sa ospital nang ilang oras", "Referral sa allergy specialist at plano para sa hinaharap"],
    },
    prevention: {
      en: ["Avoid known triggers and read food labels", "Carry your prescribed auto-injectors", "Teach family and friends what to do"],
      fil: ["Iwasan ang alam nang sanhi at basahin ang label ng pagkain", "Dalhin ang iniresetang auto-injector", "Turuan ang pamilya at kaibigan kung ano ang gagawin"],
    },
    departmentIds: ["dep-er"],
    specialties: ["Emergency Medicine"],
    sources: [S.nhs("Anaphylaxis", "anaphylaxis"), { title: "MedlinePlus Medical Encyclopedia: Anaphylaxis", url: "https://medlineplus.gov/ency/article/000844.htm" }],
  },
  {
    slug: "heat-stroke",
    name: { en: "Heat stroke and heat exhaustion", fil: "Heat stroke at heat exhaustion" },
    aka: { en: ["Heatstroke", "Heat illness", "Sunstroke"], fil: ["Heat stroke", "Nainitan", "Init ng araw"] },
    category: "Emergencies",
    summary: {
      en: "Heat exhaustion happens when the body loses too much water and salt in hot weather; if it is not treated it can turn into heat stroke. Heat stroke is a life-threatening emergency where the body can no longer cool itself.",
      fil: "Nangyayari ang heat exhaustion kapag nawalan ang katawan ng sobrang tubig at asin sa mainit na panahon; kapag hindi naagapan, puwede itong maging heat stroke. Ang heat stroke ay mapanganib na emergency kung saan hindi na kayang palamigin ng katawan ang sarili.",
    },
    symptoms: {
      en: ["Heat exhaustion: heavy sweating, pale clammy skin, headache, dizziness, nausea, cramps, strong thirst", "Heat stroke: very high temperature, hot skin that may stop sweating, fast breathing and heartbeat, confusion, seizure or collapse"],
      fil: ["Heat exhaustion: sobrang pagpapawis, maputla at malagkit na balat, sakit ng ulo, pagkahilo, pagduduwal, pulikat, matinding uhaw", "Heat stroke: napakataas na temperatura, mainit na balat na puwedeng tumigil magpawis, mabilis na paghinga at tibok, pagkalito, pangingisay o pagbagsak"],
    },
    causes: {
      en: "Long exposure to high heat, hard physical work or exercise in the sun, and not drinking enough fluids. Young children, older adults, people with long-term illnesses and people who drink alcohol are at higher risk.",
      fil: "Matagal na pagkababad sa matinding init, mabigat na trabaho o ehersisyo sa ilalim ng araw, at kulang na pag-inom ng tubig. Mas nanganganib ang maliliit na bata, matatanda, may pangmatagalang sakit at umiinom ng alak.",
    },
    emergencySigns: {
      en: ["Confusion, seizure or loss of consciousness", "Very high temperature with hot skin, dry or sweating", "Still unwell after 30 minutes of cooling, rest and fluids"],
      fil: ["Pagkalito, pangingisay o pagkawala ng malay", "Napakataas na temperatura at mainit na balat, tuyo man o pinagpapawisan", "Masama pa rin ang pakiramdam matapos ang 30 minutong pagpapalamig, pahinga at pag-inom"],
    },
    erNotes: {
      en: ["While waiting for help: move to shade, cool with water and fanning"],
      fil: ["Habang naghihintay ng tulong: ilipat sa lilim, palamigin gamit ang tubig at pagpapaypay"],
    },
    diagnosis: {
      en: ["Body temperature check", "Blood and urine tests to check for dehydration and organ strain"],
      fil: ["Pagkuha ng temperatura", "Pagsusuri ng dugo at ihi para sa dehydration at epekto sa mga organ"],
    },
    treatments: {
      en: ["Rapid cooling", "Fluids by mouth, or IV fluids in hospital", "Hospital monitoring for heat stroke"],
      fil: ["Mabilisang pagpapalamig", "Inumin, o suwero sa ospital", "Pagbabantay sa ospital para sa heat stroke"],
    },
    prevention: {
      en: ["Drink plenty of water in hot weather", "Avoid the sun in the hottest hours (late morning to mid-afternoon)", "Wear light, loose clothing", "Check on children, older adults and people with long-term illnesses"],
      fil: ["Uminom ng maraming tubig kapag mainit", "Iwasan ang araw sa pinakamainit na oras (tanghali hanggang hapon)", "Magsuot ng magaan at maluwag na damit", "Bantayan ang mga bata, matatanda at may pangmatagalang sakit"],
    },
    departmentIds: ["dep-er"],
    specialties: ["Emergency Medicine"],
    sources: [S.nhs("Heat exhaustion and heatstroke", "heat-exhaustion-heatstroke"), S.medline("Heat Illness", "heatillness.html")],
  },
];

/** All conditions, sorted by English name. */
export const conditions: Condition[] = [...list].sort((a, b) => a.name.en.localeCompare(b.name.en, "en"));

export function getCondition(slug: string): Condition | undefined {
  return conditions.find((c) => c.slug === slug);
}

export function conditionsForDepartment(depId: string): Condition[] {
  return conditions.filter((c) => c.departmentIds.includes(depId));
}
