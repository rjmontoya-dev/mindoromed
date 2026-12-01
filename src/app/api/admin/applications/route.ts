import { json, requireStaff } from "@/lib/api";
import { readDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireStaff("careers");
  if ("response" in auth) return auth.response;
  const db = readDb();
  const applications = [...db.applications]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((a) => ({ ...a, jobTitle: db.jobs.find((j) => j.id === a.jobId)?.title ?? "Position removed" }));
  const jobs = db.jobs.map((j) => ({ id: j.id, title: j.title, open: j.open, count: db.applications.filter((a) => a.jobId === j.id).length }));
  return json({ applications, jobs });
}
