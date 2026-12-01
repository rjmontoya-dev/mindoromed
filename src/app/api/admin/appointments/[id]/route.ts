import { fail, json, readBody, requireStaff } from "@/lib/api";
import { addLog, mutate } from "@/lib/db";
import type { Appointment } from "@/lib/types";

const STATUSES: Appointment["status"][] = ["new", "confirmed", "done", "cancelled"];

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireStaff("appointments");
  if ("response" in auth) return auth.response;
  const { id } = await params;
  const body = await readBody<{ status?: string }>(request);
  const status = body?.status as Appointment["status"] | undefined;
  if (!status || !STATUSES.includes(status)) return fail("Unknown status.");

  const appointment = mutate((db) => {
    const a = db.appointments.find((x) => x.id === id);
    if (!a) return null;
    a.status = status;
    addLog(db, { actor: auth.user.name, actorType: "staff", action: `Marked appointment request as ${status}`, target: `${a.name}, ${a.preferredDate}` });
    return a;
  });
  if (!appointment) return fail("Appointment request not found.", 404);
  return json({ appointment });
}
