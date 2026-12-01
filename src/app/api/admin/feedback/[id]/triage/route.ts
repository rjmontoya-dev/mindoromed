import { fail, json, requireStaff } from "@/lib/api";
import { runTriage } from "@/lib/admin/triage";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireStaff("feedback");
  if ("response" in auth) return auth.response;
  const feedback = await runTriage((await params).id);
  if (!feedback) return fail("Feedback not found.", 404);
  return json({ feedback });
}
