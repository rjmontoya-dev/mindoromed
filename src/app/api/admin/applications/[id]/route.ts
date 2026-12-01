import { fail, json, readBody, requireStaff } from "@/lib/api";
import { addLog, mutate } from "@/lib/db";
import type { Application } from "@/lib/types";

const STATUSES: Application["status"][] = ["new", "shortlisted", "interview", "closed"];

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireStaff("careers");
  if ("response" in auth) return auth.response;
  const { id } = await params;
  const body = await readBody<{ status?: string }>(request);
  const status = body?.status as Application["status"] | undefined;
  if (!status || !STATUSES.includes(status)) return fail("Unknown status.");

  const application = mutate((db) => {
    const a = db.applications.find((x) => x.id === id);
    if (!a) return null;
    a.status = status;
    addLog(db, { actor: auth.user.name, actorType: "staff", action: `Moved application to ${status}`, target: a.name });
    return a;
  });
  if (!application) return fail("Application not found.", 404);
  return json({ application });
}
