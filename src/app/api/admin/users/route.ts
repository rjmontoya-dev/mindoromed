import { randomBytes } from "node:crypto";
import { clean, fail, json, readBody, requireStaff } from "@/lib/api";
import { addLog, mutate, newId, readDb } from "@/lib/db";
import { isRole, ROLE_LABEL } from "@/lib/roles";
import { hashPassword } from "@/lib/seed";
import type { User } from "@/lib/types";
import { publicUser, tempPassword } from "@/lib/admin/users";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireStaff("users");
  if ("response" in auth) return auth.response;
  const db = readDb();
  return json({ users: db.users.map(publicUser), doctors: db.doctors.map((d) => ({ id: d.id, name: d.name })) });
}

/** Add a staff account. The response carries a one-time password for the administrator to hand over. */
export async function POST(request: Request) {
  const auth = await requireStaff("users");
  if ("response" in auth) return auth.response;
  const b = (await readBody<Record<string, unknown>>(request)) ?? {};
  const name = clean(b.name, 80);
  const email = clean(b.email, 120).toLowerCase();
  const title = clean(b.title, 80);
  const doctorId = clean(b.doctorId, 40);
  if (name.length < 2) return fail("Enter the staff member's name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("Enter a valid email address.");
  if (!isRole(b.role)) return fail("Choose a role.");
  const role = b.role;
  const password = tempPassword();
  const result = mutate((db) => {
    if (db.users.some((u) => u.email.toLowerCase() === email)) return null;
    if (role === "doctor" && doctorId && !db.doctors.some((d) => d.id === doctorId)) return null;
    const salt = randomBytes(8).toString("hex");
    const user: User = { id: newId("usr"), name, email, role, title: title || ROLE_LABEL[role], salt, passwordHash: hashPassword(password, salt), ...(role === "doctor" && doctorId ? { doctorId } : {}) };
    db.users.push(user);
    addLog(db, { actor: auth.user.name, actorType: "staff", action: `Added a staff account (${ROLE_LABEL[role]})`, target: name });
    return user;
  });
  if (!result) return fail("That email is already used, or the doctor record was not found.", 409);
  return json({ user: publicUser(result), password });
}
