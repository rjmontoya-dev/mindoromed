// Images the CMS can swap on each public page. Client-safe (the admin shows the defaults).
//
// Each slot has a default photo from src/lib/media.ts. A staff choice is stored in
// db.pageImages ("<page>.<slot>" -> PageImage): an uploaded image (/media/<file>) or another
// photo from the site library. Removing the choice puts the default back.

import { BUILDING, PHOTOS, photoFor, type Photo } from "./media";
import type { ChosenImage } from "./types";

export type PageImage = ChosenImage;

export type ImageSlot = {
  key: string;
  label: string;
  /** Where on the page it shows, in plain words. */
  where: string;
  default: Photo;
  /** Shown over a coloured shape with no frame: use a picture with a transparent background. */
  cutout?: boolean;
  /** Purely decorative here (no alt text read out). */
  decorative?: boolean;
};

const DOCTOR_CUTOUT = (src: string): Photo => ({ src, alt: "", width: 800, height: 1000 });

export const PAGE_IMAGES: Record<string, ImageSlot[]> = {
  home: [
    { key: "hero", label: "Banner photo", where: "Top of the home page, beside the headline", default: BUILDING.aerialFront },
    { key: "story1", label: "Story step 1 photo", where: "Navy story, step 1 (Emergency)", default: BUILDING.frontRamp },
    { key: "story2", label: "Story step 2 photo", where: "Navy story, step 2 (Doctors and clinics)", default: PHOTOS["specialist-clinic"] },
    { key: "story3", label: "Story step 3 photo", where: "Navy story, step 3 (Tests)", default: PHOTOS.laboratory, decorative: true },
  ],
  about: [
    { key: "hero", label: "Banner photo", where: "Top of the About page", default: BUILDING.aerialFront },
    { key: "gallery1", label: "Building gallery, large photo", where: "Our building section, the big photo", default: BUILDING.aerialWide },
    { key: "gallery2", label: "Building gallery, photo 2", where: "Our building section, top right", default: BUILDING.facade },
    { key: "gallery3", label: "Building gallery, photo 3", where: "Our building section, middle right", default: BUILDING.frontRamp },
    { key: "gallery4", label: "Building gallery, wide photo", where: "Our building section, the long photo at the bottom", default: BUILDING.wing },
  ],
  services: [{ key: "hero", label: "Banner photo", where: "Top of the Services page", default: PHOTOS.laboratory }],
  doctors: [
    { key: "doctorLeft", label: "Banner doctor, front", where: "Doctors banner, the doctor in front (left)", default: DOCTOR_CUTOUT("/images/doctors/cutout/doc-01.webp"), cutout: true, decorative: true },
    { key: "doctorRight", label: "Banner doctor, back", where: "Doctors banner, the doctor behind (right)", default: DOCTOR_CUTOUT("/images/doctors/cutout/doc-06.webp"), cutout: true, decorative: true },
  ],
  guide: [
    { key: "hero", label: "Banner photo", where: "Top of the Patient guide page", default: PHOTOS["patient-guide"] },
    { key: "admission", label: "Admission photo", where: "Admission section, beside the steps", default: PHOTOS.inpatient, decorative: true },
  ],
  careers: [
    { key: "hero", label: "Banner photo", where: "Top of the Careers page", default: PHOTOS["care-team"] },
  ],
  contact: [
    { key: "hero", label: "Banner photo", where: "Top of the Find us page", default: BUILDING.frontRamp },
    { key: "map", label: "Map card photo", where: "How to get here, beside the map", default: BUILDING.aerialFront },
  ],
};

export type PageImageOverrides = Record<string, PageImage>;

/** Every built-in photo, for the "choose from the site's photos" picker. */
export const LIBRARY: { group: string; photos: Photo[] }[] = [
  { group: "Hospital building (real photos)", photos: Object.values(BUILDING) },
  { group: "Stock photos (illustrations, not MMCC staff)", photos: Object.values(PHOTOS) },
  {
    group: "Doctor cut-outs (transparent background)",
    photos: ["doc-01", "doc-03", "doc-05", "doc-06", "doc-12"].map((n) => DOCTOR_CUTOUT(`/images/doctors/cutout/${n}.webp`)),
  },
];

/** Files staff upload are served from here (see src/app/media/[file]/route.ts). */
export const MEDIA_PREFIX = "/media/";

/**
 * The photo for a department or service: the one chosen in the CMS (alt text in the visitor's
 * language), otherwise the stock photo for its slug.
 */
export function itemPhoto(item: { slug: string; photo?: ChosenImage }, fil: boolean): Photo {
  const c = item.photo;
  return c ? { src: c.src, width: c.width, height: c.height, alt: (fil && c.altFil) || c.alt } : photoFor(item.slug);
}
