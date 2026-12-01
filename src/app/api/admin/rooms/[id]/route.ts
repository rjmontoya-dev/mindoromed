import { fail, readBody, requireStaff } from "@/lib/api";
import { setBedStatus } from "@/lib/hospital/actions";
import { run } from "@/lib/hospital/api";
import { ROOM_STATUSES, type RoomStatus } from "@/lib/types";

/** Change an empty bed's status or note. Occupancy itself comes from admissions and discharges. */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireStaff("rooms");
  if ("response" in auth) return auth.response;
  const { id } = await params;
  const body = await readBody<{ status?: string; note?: string }>(request);
  if (!body) return fail("Invalid request.");
  const status = body.status as RoomStatus | undefined;
  if (status !== undefined && !ROOM_STATUSES.includes(status)) return fail("Unknown room status.");
  return run(() => {
    const bed = setBedStatus(id, status, typeof body.note === "string" ? body.note : undefined, auth.user.name);
    return { room: { id: bed.id, number: bed.code, floor: bed.floor, ward: bed.ward, type: bed.type, beds: 1, status: bed.status, note: bed.note, updatedAt: bed.updatedAt, updatedBy: bed.updatedBy, sample: bed.sample } };
  });
}
