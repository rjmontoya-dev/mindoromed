import { json, requireStaff } from "@/lib/api";
import { readDb } from "@/lib/db";

export const dynamic = "force-dynamic";

// Room status only. There is no patient information in this data.
export async function GET() {
  const auth = await requireStaff("rooms");
  if ("response" in auth) return auth.response;
  return json({ rooms: readDb().rooms, serverTime: new Date().toISOString() });
}
