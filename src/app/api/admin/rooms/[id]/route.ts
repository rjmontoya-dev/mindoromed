import { clean, fail, json, readBody, requireStaff } from "@/lib/api";
import { addLog, mutate } from "@/lib/db";
import { STATUS_META } from "@/lib/format";
import { ROOM_STATUSES, type RoomStatus } from "@/lib/types";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireStaff("rooms");
  if ("response" in auth) return auth.response;
  const { id } = await params;
  const body = await readBody<{ status?: string; note?: string }>(request);
  if (!body) return fail("Invalid request.");
  const status = body.status as RoomStatus | undefined;
  if (status !== undefined && !ROOM_STATUSES.includes(status)) return fail("Unknown room status.");

  const room = mutate((db) => {
    const r = db.rooms.find((x) => x.id === id);
    if (!r) return null;
    const before = r.status;
    if (status) r.status = status;
    if (typeof body.note === "string") r.note = clean(body.note, 140);
    r.updatedAt = new Date().toISOString();
    r.updatedBy = auth.user.name;
    addLog(db, {
      actor: auth.user.name,
      actorType: "staff",
      action: status && status !== before ? `Changed room status: ${STATUS_META[before].label} → ${STATUS_META[status].label}` : "Updated room note",
      target: `Room ${r.number}`,
    });
    return r;
  });
  if (!room) return fail("Room not found.", 404);
  return json({ room });
}
