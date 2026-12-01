/**
 * Every photo the public site shows, in one place.
 *
 * BUILDING: real photos of Mindoro Medical Center-Calapan (frames from the
 * hospital's own aerial videos, cropped to remove player controls).
 * PHOTOS: licensed stock images (free-use licences; sources and authors in
 * public/images/photos/credits.json). They illustrate a service; they are not
 * MMCC staff, patients or rooms, and the footer says so.
 *
 * Use with next/image: <Image src={p.src} alt={p.alt} width={p.width} height={p.height} />
 */
export type Photo = { src: string; alt: string; width: number; height: number };

export const BUILDING = {
  aerialFront: {
    src: "/images/building/aerial-front.webp",
    alt: "Aerial view of Mindoro Medical Center-Calapan: the white building with blue glass, the curved front with the hospital name, and the EMERGENCY entrance beside the glass tower, with rice fields behind",
    width: 1500,
    height: 826,
  },
  frontRamp: {
    src: "/images/building/front-ramp.webp",
    alt: "Front of Mindoro Medical Center-Calapan seen from above the twin entrance ramps and the white arch, with the EMERGENCY sign at the lower left",
    width: 1143,
    height: 900,
  },
  facade: {
    src: "/images/building/facade.webp",
    alt: "Close view of the curved front: the hospital emblem on the glass tower and the words MINDORO MEDICAL CENTER above bands of blue glass",
    width: 1521,
    height: 762,
  },
  aerialWide: {
    src: "/images/building/aerial-wide.webp",
    alt: "Wide aerial view of the hospital: the curved front, the long wing behind it and the parking area beside the ramps",
    width: 1135,
    height: 602,
  },
  aerialFields: {
    src: "/images/building/aerial-fields.webp",
    alt: "The hospital seen from high above, standing beside rice fields along the highway",
    width: 606,
    height: 525,
  },
  wing: {
    src: "/images/building/wing.webp",
    alt: "The long side wing of the hospital with rows of windows over several floors",
    width: 1600,
    height: 527,
  },
} satisfies Record<string, Photo>;

/** Stock photos. Keys are fixed; files live in public/images/photos/<key>.webp. */
export const PHOTO_KEYS = [
  "care-consult", // doctor talking with a patient (general care, hero support)
  "emergency", // emergency care / ambulance arrival
  "laboratory", // lab technician with samples
  "imaging", // x-ray, CT or ultrasound
  "specialist-clinic", // outpatient consultation
  "inpatient", // nurse with a patient in a ward bed
  "billing", // front desk / cashier / paperwork
  "internal-medicine", // blood pressure or check-up
  "pediatrics", // doctor with a child
  "ob-gyne", // pregnancy check or newborn care
  "surgery", // operating room team
  "care-team", // group of nurses and doctors (careers, about)
  "patient-guide", // admission / reception desk with a patient
] as const;
export type PhotoKey = (typeof PHOTO_KEYS)[number];

export const PHOTOS: Record<PhotoKey, Photo> = {
  "care-consult": { src: "/images/photos/care-consult.webp", alt: "A clinician in teal scrubs holding a tablet talks with a woman beside him on a sofa in a bright white consultation lounge", width: 1600, height: 1067 },
  emergency: { src: "/images/photos/emergency.webp", alt: "A paramedic in a white uniform with a stethoscope sits ready at the open side door of an ambulance", width: 1600, height: 1067 },
  laboratory: { src: "/images/photos/laboratory.webp", alt: "A laboratory scientist in a hair cover and face mask looks into a microscope", width: 1600, height: 1067 },
  imaging: { src: "/images/photos/imaging.webp", alt: "A doctor and a patient look together at a chest X-ray film in a clinic room", width: 1600, height: 1067 },
  "specialist-clinic": { src: "/images/photos/specialist-clinic.webp", alt: "A doctor in a white coat goes through a folder of results with a woman seated beside him", width: 1600, height: 1067 },
  inpatient: { src: "/images/photos/inpatient.webp", alt: "A nurse in blue scrubs checks the blood pressure of a woman resting in a hospital bed", width: 1600, height: 1067 },
  billing: { src: "/images/photos/billing.webp", alt: "Patients going over documents with a staff member at a bright clinic front desk", width: 1600, height: 1067 },
  "internal-medicine": { src: "/images/photos/internal-medicine.webp", alt: "A doctor with a stethoscope takes a seated woman's blood pressure at a desk", width: 1600, height: 1067 },
  pediatrics: { src: "/images/photos/pediatrics.webp", alt: "A smiling little girl on an examination table with a nurse and her mother beside her in a pediatric clinic", width: 1600, height: 1067 },
  "ob-gyne": { src: "/images/photos/ob-gyne.webp", alt: "A doctor holds a newborn baby beside the mother resting in a hospital bed", width: 1600, height: 1067 },
  surgery: { src: "/images/photos/surgery.webp", alt: "A surgical team in blue gowns and caps operating under bright theatre lights", width: 1600, height: 1067 },
  "care-team": { src: "/images/photos/care-team.webp", alt: "A group of nurses in green, blue and purple scrubs and face masks standing together in a hospital ward", width: 1600, height: 1067 },
  "patient-guide": { src: "/images/photos/patient-guide.webp", alt: "A smiling woman at a reception desk talks with a staff member holding a tablet", width: 1600, height: 1067 },
};

/** Photo for a service or department slug (from src/lib/seed.ts). */
const BY_SLUG: Record<string, PhotoKey> = {
  // services
  "emergency-room": "emergency",
  laboratory: "laboratory",
  imaging: "imaging",
  "specialist-clinics": "specialist-clinic",
  "inpatient-care": "inpatient",
  "hmo-billing": "billing",
  // departments
  emergency: "emergency",
  "internal-medicine": "internal-medicine",
  pediatrics: "pediatrics",
  "ob-gyne": "ob-gyne",
  surgery: "surgery",
  "laboratory-imaging": "laboratory",
};

export function photoFor(slug: string): Photo {
  return PHOTOS[BY_SLUG[slug] ?? "care-consult"];
}

/**
 * Shown once on doctor pages. Portraits in public/images/doctors are licensed Pexels
 * stock models (authors and links in public/images/doctors/credits.json).
 */
export const DOCTOR_PHOTO_NOTE = {
  en: "Doctor photos are licensed stock images for this concept; names and profiles are samples to be replaced with MMCC's roster.",
  fil: "Ang mga larawan ng doktor ay lisensiyadong stock image para sa konseptong ito; sample lamang ang mga pangalan at profile at papalitan ng tunay na listahan ng mga doktor ng MMCC.",
};

/**
 * Logo files in /public/images/hmo: intrinsic size (layout without shift) and an optical scale
 * for compact marks (Medocare's small wordmark, Wellcare's near-square badge) that would
 * otherwise look far smaller than the wide wordmarks at the same height.
 */
export const HMO_LOGO: Record<string, { w: number; h: number; scale?: number }> = {
  "/images/hmo/philhealth.svg": { w: 1024, h: 374 },
  "/images/hmo/allianz-pnb-life.svg": { w: 400, h: 99 },
  "/images/hmo/avega.png": { w: 514, h: 174 },
  "/images/hmo/cocolife.png": { w: 1059, h: 610 },
  "/images/hmo/icare.png": { w: 1269, h: 416 },
  "/images/hmo/intellicare.png": { w: 2375, h: 728 },
  "/images/hmo/medicard.png": { w: 1501, h: 418 },
  "/images/hmo/medocare.png": { w: 189, h: 92, scale: 1.45 },
  "/images/hmo/pacific-cross.png": { w: 1658, h: 927 },
  "/images/hmo/wellcare.png": { w: 584, h: 418, scale: 1.5 },
};

/** HMO logos are trademarks of their owners (sources in public/images/hmo/sources.json). */
export const HMO_LOGO_NOTE = {
  en: "Logos are trademarks of their owners and are shown only to identify each provider. Coverage depends on your plan; please check with your provider or our HMO desk.",
  fil: "Ang mga logo ay trademark ng kani-kanilang may-ari at ipinapakita lamang para makilala ang bawat provider. Nakadepende ang coverage sa inyong plan; pakitanong sa inyong provider o sa aming HMO desk.",
};

/** Shown once in the footer wherever stock photos appear. */
export const PHOTO_NOTE = {
  en: "Building photos: Mindoro Medical Center-Calapan. Other photos are licensed stock images used for this concept; they do not show MMCC staff, patients or rooms.",
  fil: "Mga larawan ng gusali: Mindoro Medical Center-Calapan. Ang ibang larawan ay lisensiyadong stock photo para sa konseptong ito; hindi ito mga kawani, pasyente o kuwarto ng MMCC.",
};
