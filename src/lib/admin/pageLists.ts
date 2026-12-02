// Which shared content (CMS collections and site settings) shows on each public page.
// Used by the Website content table and the "Lists on this page" tab. Client- and server-safe.

import type { IconName } from "@/components/admin/icons";

/** Collection keys from src/lib/admin/schemas.ts, plus "site-settings". */
export const PAGE_LISTS: Record<string, string[]> = {
  home: ["hmo", "packages", "departments", "stories", "site-settings"],
  about: ["news", "site-settings"],
  services: ["services", "departments", "hmo", "packages"],
  departments: ["departments", "doctors"],
  doctors: ["doctors", "departments"],
  conditions: ["doctors"],
  guide: ["guide", "hmo", "site-settings"],
  news: ["news"],
  careers: ["jobs"],
  contact: ["hmo", "site-settings"],
  appointment: ["doctors", "departments", "site-settings"],
  feedback: [],
  search: [],
  footer: ["services", "site-settings"],
};

export const LIST_ICONS: Record<string, IconName> = {
  news: "pen",
  doctors: "users",
  departments: "activity",
  services: "star",
  guide: "list",
  jobs: "briefcase",
  hmo: "shield",
  packages: "check",
  stories: "message",
  "site-settings": "settings",
  footer: "door",
};

export const SITE_SETTINGS_LIST = {
  label: "Site settings",
  description: "Phone numbers, email, address, visiting hours, tagline and the advisory banner at the top of every page.",
};
