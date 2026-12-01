import { fail, json, rateLimit, readBody, clean } from "@/lib/api";
import { DEMO_MODE, startSession, verifyLogin } from "@/lib/auth";
import { addLog, mutate, readDb } from "@/lib/db";
import type { Role } from "@/lib/types";

const ROLES: Role[] = ["admin", "nurse", "editor", "admitting", "billing", "cashier"];

export async function POST(request: Request) {
  if (!rateLimit(request, "admin-login", 20, 60_000)) return fail("Too many attempts. Please wait a minute.", 429);
  const body = await readBody<{ email?: string; password?: string; demoRole?: string }>(request);
  if (!body) return fail("Invalid request.");

  let user: { id: string; name: string } | null = null;

  if (body.demoRole) {
    // One-click demo entry: only while DEMO_MODE is on, and only for the seeded accounts.
    if (!DEMO_MODE) return fail("Demo sign-in is turned off.", 403);
    if (!ROLES.includes(body.demoRole as Role)) return fail("Unknown demo role.");
    user = readDb().users.find((u) => u.role === body.demoRole && u.sample) ?? null;
    if (!user) return fail("The demo account is missing. Reset the demo data.", 404);
  } else {
    const email = clean(body.email, 120);
    const password = typeof body.password === "string" ? body.password.slice(0, 200) : "";
    if (!email || !password) return fail("Enter your email and password.");
    user = verifyLogin(email, password);
    if (!user) return fail("Wrong email or password.", 401);
  }

  await startSession(user.id);
  const name = user.name;
  mutate((db) => addLog(db, { actor: name, actorType: "staff", action: "Signed in", target: "Admin" }));
  return json({ ok: true });
}
