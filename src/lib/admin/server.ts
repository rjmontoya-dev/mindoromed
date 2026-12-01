// Server-only helpers for the admin pages and admin route handlers.

import "server-only";
import { redirect } from "next/navigation";
import { can, getSessionUser, type SessionUser } from "@/lib/auth";
import { newId } from "@/lib/db";
import type { AgentRun, Db } from "@/lib/types";

/** For pages: send visitors to the login page, and staff without access back to the dashboard. */
export async function requireArea(area: string): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/admin/login");
  if (!can(user, area)) redirect("/admin?denied=1");
  return user;
}

/** Every agent action leaves a row in the run history. */
export function recordRun(db: Db, run: Omit<AgentRun, "id" | "at">): AgentRun {
  const entry: AgentRun = { id: newId("run"), at: new Date().toISOString(), ...run };
  db.agentRuns.unshift(entry);
  if (db.agentRuns.length > 200) db.agentRuns.length = 200;
  return entry;
}

export const short = (text: string, max = 160) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);
