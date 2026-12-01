import { json, requireStaff } from "@/lib/api";
import { readDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireStaff("appointments");
  if ("response" in auth) return auth.response;
  const db = readDb();
  const appointments = [...db.appointments]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((a) => ({
      ...a,
      departmentName: db.departments.find((d) => d.id === a.departmentId)?.name ?? "Not specified",
      doctorName: db.doctors.find((d) => d.id === a.doctorId)?.name ?? "",
    }));
  return json({ appointments });
}
