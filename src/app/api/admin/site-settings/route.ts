import { clean, fail, json, readBody, requireStaff } from "@/lib/api";
import { addLog, mutate, readDb } from "@/lib/db";
import type { Phone, Settings } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireStaff("content");
  if ("response" in auth) return auth.response;
  return json({ settings: readDb().settings });
}

export async function PUT(request: Request) {
  const auth = await requireStaff("content");
  if ("response" in auth) return auth.response;
  const body = await readBody<Partial<Settings>>(request);
  if (!body) return fail("Invalid request.");

  const phones: Phone[] = Array.isArray(body.phones)
    ? body.phones
        .map((p) => ({
          label: clean(p?.label, 60),
          display: clean(p?.display, 40),
          tel: clean(p?.tel, 24).replace(/[^\d+]/g, ""),
          emergency: p?.emergency === true,
        }))
        .filter((p) => p.display && p.tel)
        .slice(0, 6)
    : [];
  if (!phones.length) return fail("Keep at least one phone number.");
  const email = clean(body.email, 120);
  if (email && !/^\S+@\S+\.\S+$/.test(email)) return fail("That email address does not look right.");

  const settings = mutate((db) => {
    const s = db.settings;
    s.tagline = clean(body.tagline, 160) || s.tagline;
    s.address = clean(body.address, 240) || s.address;
    s.landmark = clean(body.landmark, 160);
    s.visitingHours = clean(body.visitingHours, 300) || s.visitingHours;
    s.email = email || s.email;
    s.phones = phones;
    s.advisory = {
      active: body.advisory?.active === true,
      text: clean(body.advisory?.text, 240),
      level: body.advisory?.level === "urgent" ? "urgent" : "info",
    };
    addLog(db, { actor: auth.user.name, actorType: "staff", action: "Updated site settings", target: s.advisory.active ? "Advisory banner on" : "Advisory banner off" });
    return s;
  });
  return json({ settings });
}
