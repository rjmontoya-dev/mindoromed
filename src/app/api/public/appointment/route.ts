import { clean, fail, json, rateLimit, readBody } from "@/lib/api";
import { addLog, mutate, newId, readDb } from "@/lib/db";
import type { Appointment } from "@/lib/types";

export async function POST(request: Request) {
  if (!rateLimit(request, "appointment", 5, 10 * 60_000)) return fail("Too many requests. Please call us instead.", 429);
  const b = await readBody(request);
  if (!b) return fail("Invalid form.");
  if (clean(b.website)) return json({ ok: true });

  const db = readDb();
  const name = clean(b.name, 80);
  const phone = clean(b.phone, 30);
  const departmentId = clean(b.departmentId, 40);
  const doctorId = clean(b.doctorId, 40);
  const preferredDate = clean(b.preferredDate, 10);
  const preferredTime = b.preferredTime === "Afternoon" ? "Afternoon" : "Morning";
  const reason = clean(b.reason, 400);

  if (name.length < 2) return fail("Please enter the patient's name.");
  if (!/^[+\d][\d\s()-]{6,}$/.test(phone)) return fail("Please enter a mobile number we can call.");
  if (!db.departments.some((d) => d.id === departmentId)) return fail("Please choose a department.");
  if (doctorId && !db.doctors.some((d) => d.id === doctorId)) return fail("Unknown doctor.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(preferredDate)) return fail("Please choose a preferred date.");
  const today = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Manila" })).toISOString().slice(0, 10);
  if (preferredDate < today) return fail("Please choose today or a later date.");

  const apt: Appointment = {
    id: newId("apt"), name, phone, departmentId, doctorId: doctorId || undefined, preferredDate, preferredTime, reason,
    createdAt: new Date().toISOString(), status: "new", source: "web",
  };
  mutate((store) => {
    store.appointments.unshift(apt);
    const dep = store.departments.find((d) => d.id === departmentId)?.name ?? departmentId;
    addLog(store, { actor: "Website visitor", actorType: "public", action: "Requested an appointment", target: dep });
  });
  return json({ ok: true, id: apt.id });
}
