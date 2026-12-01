// Helpers for the staff-account screens: public shape and one-time passwords.

import "server-only";
import { randomBytes } from "node:crypto";
import type { User } from "../types";

/** Accounts without their password hashes. */
export function publicUser(u: User) {
  return { id: u.id, name: u.name, email: u.email, role: u.role, title: u.title, sample: !!u.sample, doctorId: u.doctorId ?? "" };
}

export type PublicUser = ReturnType<typeof publicUser>;

/** A readable one-time password: shown to the administrator once, never stored in plain text. */
export function tempPassword() {
  return `mmcc-${randomBytes(6).toString("base64url")}`;
}
