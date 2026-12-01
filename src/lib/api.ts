// Small helpers shared by the route handlers.

import "server-only";
import { can, getSessionUser, type SessionUser } from "./auth";

export const json = (data: unknown, status = 200) => Response.json(data, { status });
export const fail = (message: string, status = 400) => Response.json({ error: message }, { status });

/** Returns the signed-in staff member, or a ready-made 401/403 response. */
export async function requireStaff(area: string): Promise<{ user: SessionUser } | { response: Response }> {
  const user = await getSessionUser();
  if (!user) return { response: fail("Please sign in.", 401) };
  if (!can(user, area)) return { response: fail("Your role cannot do this.", 403) };
  return { user };
}

export async function readBody<T = Record<string, unknown>>(request: Request): Promise<T | null> {
  try {
    return (await request.json()) as T;
  } catch {
    return null;
  }
}

/** Trim and cap free text coming from public forms. */
export function clean(value: unknown, max = 500): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

// Very small in-memory limiter so the public forms and chat cannot be hammered.
const hits = new Map<string, number[]>();
export function rateLimit(request: Request, bucket: string, limit: number, windowMs: number) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(key, list);
  return list.length <= limit;
}
