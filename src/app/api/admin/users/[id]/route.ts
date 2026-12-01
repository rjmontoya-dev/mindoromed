import { randomBytes } from "node:crypto";
import { clean, fail, json, readBody, requireStaff } from "@/lib/api";
import { addLog, mutate } from "@/lib/db";
import { isRole, ROLE_LABEL } from "@/lib/roles";
import { hashPassword } from "@/lib/seed";
import { publicUser, tempPassword } from "@/lib/admin/users";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/** Change a role or title, or reset the password (action: "reset"). */
export async function PATCH(request: Request, { params }: Ctx) {
  const auth = await requireStaff("users");
  if ("response" in auth) return auth.response;
  const { id } = await params;
  const b = (await readBody<Record<string, unknown>>(request)) ?? {};
  const reset = b.action === "reset";
  if (!reset && b.role !== undefined && !isRole(b.role)) return fail("Unknown role.");
  const password = reset ? tempPassword() : "";

  const out = mutate((db) => {
    const u = db.users.find((x) => x.id === id);
    if (!u) return { error: "Account not found.", status: 404 };
    if (reset) {
      u.salt = randomBytes(8).toString("hex");
      u.passwordHash = hashPassword(password, u.salt);
      addLog(db, { actor: auth.user.name, actorType: "staff", action: "Reset a staff password", target: u.name });
      return { user: publicUser(u) };
    }
    if (isRole(b.role) && b.role !== u.role) {
      // Keep at least one administrator, and never lock yourself out.
      if (u.id === auth.user.id) return { error: "You cannot change your own role.", status: 409 };
      if (u.role === "admin" && db.users.filter((x) => x.role === "admin").length <= 1) return { error: "Keep at least one administrator.", status: 409 };
      const from = u.role;
      u.role = b.role;
      if (u.role !== "doctor") delete u.doctorId;
      addLog(db, { actor: auth.user.name, actorType: "staff", action: `Changed role: ${ROLE_LABEL[from]} → ${ROLE_LABEL[u.role]}`, target: u.name });
    }
    if (typeof b.title === "string" && clean(b.title, 80)) u.title = clean(b.title, 80);
    return { user: publicUser(u) };
  });
  if ("error" in out) return fail(out.error as string, out.status as number);
  return json(reset ? { ...out, password } : out);
}
