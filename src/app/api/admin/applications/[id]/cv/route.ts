import fs from "node:fs";
import path from "node:path";
import { fail, requireStaff } from "@/lib/api";
import { readDb, UPLOAD_DIR } from "@/lib/db";

export const dynamic = "force-dynamic";

const TYPES: Record<string, string> = {
  ".pdf": "application/pdf",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireStaff("careers");
  if ("response" in auth) return auth.response;
  const { id } = await params;
  const application = readDb().applications.find((a) => a.id === id);
  if (!application?.cvFile) return fail("No CV was attached to this application.", 404);

  // Only ever serve a plain file name from inside the uploads folder.
  const fileName = path.basename(application.cvFile);
  const root = path.resolve(UPLOAD_DIR);
  const filePath = path.resolve(root, fileName);
  if (fileName !== application.cvFile || !filePath.startsWith(root + path.sep)) return fail("Invalid file.", 400);
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) return fail("The file is missing from storage.", 404);

  const data = fs.readFileSync(filePath);
  const ext = path.extname(fileName).toLowerCase();
  const downloadName = (application.cvName || fileName).replace(/[^\w.\- ]+/g, "_");
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": TYPES[ext] ?? "application/octet-stream",
      "Content-Disposition": `attachment; filename="${downloadName}"`,
      "Content-Length": String(data.length),
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    },
  });
}
