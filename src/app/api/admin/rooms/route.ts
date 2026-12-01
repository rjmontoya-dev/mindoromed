import { json, requireStaff } from "@/lib/api";
import { getBedViews } from "@/lib/hospital/queries";

export const dynamic = "force-dynamic";

// One tile per bed, with the admitted patient shown to signed-in staff with room-board access.
export async function GET() {
  const auth = await requireStaff("rooms");
  if ("response" in auth) return auth.response;
  const rooms = getBedViews().map((b) => ({
    id: b.id, number: b.code, floor: b.floor, ward: b.ward, type: b.type, beds: 1, status: b.status, note: b.note,
    updatedAt: b.updatedAt, updatedBy: b.updatedBy, sample: b.sample, patient: b.patient,
  }));
  return json({ rooms, serverTime: new Date().toISOString() });
}
