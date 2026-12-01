/**
 * The seed landmark, in both languages. The wording comes from the 3D tour's arrival
 * stop (the hospital's blue glass tower with the MMCC emblem on the Nautical Highway).
 */
export const SEED_LANDMARK = {
  en: "Look for the blue glass tower with our emblem",
  fil: "Hanapin ang asul na glass tower na may aming simbolo",
} as const;

const norm = (s: string) => s.trim().replace(/\.+$/, "").toLowerCase();

/**
 * settings.landmark for the page language. The seed text has a Filipino version; an
 * admin-written "Across X" becomes "Katapat ng X" (same wording the chat rules use).
 * Anything else is shown as written and flagged as English (`en: true`) so the caller
 * can mark it with lang="en".
 */
export function localLandmark(landmark: string, fil: boolean): { text: string; en: boolean } {
  if (!fil) return { text: landmark, en: false };
  if (norm(landmark) === norm(SEED_LANDMARK.en)) return { text: SEED_LANDMARK.fil, en: false };
  const m = /^across\s+(.+)$/i.exec(landmark.trim());
  return m ? { text: `Katapat ng ${m[1]}`, en: false } : { text: landmark, en: true };
}
