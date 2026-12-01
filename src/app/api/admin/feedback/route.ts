import { json, requireStaff } from "@/lib/api";
import { readDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireStaff("feedback");
  if ("response" in auth) return auth.response;
  const db = readDb();
  const feedback = [...db.feedback].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return json({ feedback, departments: db.departments.map((d) => d.name) });
}
