// Staff sign-in for the admin side: a signed cookie holding the user id.

import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { readDb } from "./db";
import { hashPassword } from "./seed";
import type { Role, User } from "./types";

const COOKIE = "mmcc_session";
const SECRET = process.env.SESSION_SECRET || "mmcc-local-demo-secret-change-me";
const MAX_AGE = 60 * 60 * 12;

export type SessionUser = Pick<User, "id" | "name" | "email" | "role" | "title" | "doctorId">;

function sign(value: string) {
  return createHmac("sha256", SECRET).update(value).digest("hex");
}

function pack(userId: string) {
  const payload = `${userId}.${Date.now() + MAX_AGE * 1000}`;
  return `${payload}.${sign(payload)}`;
}

function unpack(token: string | undefined): string | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [userId, expires, mac] = parts;
  const expected = sign(`${userId}.${expires}`);
  if (mac.length !== expected.length) return null;
  if (!timingSafeEqual(Buffer.from(mac), Buffer.from(expected))) return null;
  if (Number(expires) < Date.now()) return null;
  return userId;
}

export function verifyLogin(email: string, password: string): User | null {
  const user = readDb().users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
  if (!user) return null;
  const hash = hashPassword(password, user.salt);
  if (hash.length !== user.passwordHash.length) return null;
  return timingSafeEqual(Buffer.from(hash), Buffer.from(user.passwordHash)) ? user : null;
}

export async function startSession(userId: string) {
  (await cookies()).set(COOKIE, pack(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const userId = unpack((await cookies()).get(COOKIE)?.value);
  if (!userId) return null;
  const u = readDb().users.find((x) => x.id === userId);
  return u ? { id: u.id, name: u.name, email: u.email, role: u.role, title: u.title, doctorId: u.doctorId } : null;
}

/** Every area of the admin side. */
export const ALL_AREAS = [
  "dashboard", "census", "ops", "reports",
  "patients", "er", "admissions", "rooms", "charges", "chart", "orders", "lab",
  "billing", "cashier",
  "appointments", "feedback",
  "content", "careers", "analytics",
  "agents", "users", "log", "settings",
];

/** What each role may open in the admin side. */
// Areas: "ops" = the operations summary (room status, no patient data); "chart" = vital signs, notes and
// medicines given; "orders" = doctor orders and discharge packets; "lab" = the laboratory queue;
// "reports" = read-only management reports.
export const ROLE_ACCESS: Record<Role, string[]> = {
  // The administrator sees every menu, including appointments, patients and billing.
  admin: ALL_AREAS,
  nurse: ["dashboard", "census", "ops", "patients", "er", "admissions", "rooms", "charges", "chart", "appointments", "feedback", "agents"],
  doctor: ["dashboard", "census", "patients", "er", "chart", "orders"],
  medtech: ["dashboard", "lab"],
  admitting: ["dashboard", "census", "patients", "er", "admissions", "rooms", "appointments"],
  billing: ["dashboard", "census", "patients", "charges", "billing", "agents"],
  cashier: ["dashboard", "census", "patients", "cashier"],
  editor: ["dashboard", "content", "feedback", "careers", "agents"],
};

export function can(user: SessionUser | null, area: string) {
  return !!user && ROLE_ACCESS[user.role].includes(area);
}

/** Demo quick sign-in is on unless DEMO_MODE=false. */
export const DEMO_MODE = process.env.DEMO_MODE !== "false";
