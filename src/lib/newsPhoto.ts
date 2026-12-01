import { BUILDING, PHOTOS, type Photo } from "@/lib/media";
import type { NewsPost } from "@/lib/types";

/**
 * Picture for a news post, shared by the home page, the news list and the article page.
 * Posts about MMCC's own events, staff or facilities (announcements, training, community
 * outreach, and anything from the Facebook page) show the real building, so a stock photo
 * is never read as MMCC's nurses, desk or event. Only general health tips use licensed stock.
 */
export function newsPhoto(n: Pick<NewsPost, "slug" | "category" | "source">): Photo {
  const s = n.slug;
  if (n.source === "facebook") return BUILDING.frontRamp;
  if (n.category === "Health tip") {
    if (s.includes("dengue")) return PHOTOS.laboratory;
    if (s.includes("child")) return PHOTOS.pediatrics;
    return PHOTOS["care-consult"];
  }
  if (s.includes("drill")) return BUILDING.wing;
  if (s.includes("hmo")) return BUILDING.frontRamp;
  if (n.category === "Community") return BUILDING.aerialFront;
  if (n.category === "Training") return BUILDING.aerialWide;
  return BUILDING.facade;
}

/** True when the photo is licensed stock (not one of MMCC's own building photos). */
export function isStockPhoto(p: Photo): boolean {
  return !Object.values(BUILDING).some((b) => b.src === p.src);
}
