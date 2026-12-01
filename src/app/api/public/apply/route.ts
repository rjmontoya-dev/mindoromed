import fs from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { clean, fail, json, rateLimit } from "@/lib/api";
import { addLog, mutate, newId, readDb, UPLOAD_DIR } from "@/lib/db";
import type { Application } from "@/lib/types";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED: Record<string, string> = {
  "application/pdf": ".pdf",
  "application/msword": ".doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
};

export async function POST(request: Request) {
  if (!rateLimit(request, "apply", 4, 10 * 60_000)) return fail("Too many applications. Please try again later.", 429);
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail("Invalid form.");
  }
  if (clean(form.get("website"))) return json({ ok: true });

  const jobId = clean(form.get("jobId"), 40);
  const name = clean(form.get("name"), 80);
  const email = clean(form.get("email"), 120);
  const phone = clean(form.get("phone"), 30);
  const message = clean(form.get("message"), 1500);
  // Sample postings are not real vacancies: never collect applicants' personal data for them.
  const job = readDb().jobs.find((j) => j.id === jobId && j.open && !j.sample);
  if (!job) return fail("This position is not taking applications.");
  if (name.length < 2) return fail("Please enter your name.");
  if (!/^\S+@\S+\.\S+$/.test(email)) return fail("Please enter a valid email.");

  let cvFile: string | undefined;
  let cvName: string | undefined;
  const cv = form.get("cv");
  if (cv instanceof File && cv.size > 0) {
    const ext = ALLOWED[cv.type];
    if (!ext) return fail("Please attach your CV as a PDF or Word file.");
    if (cv.size > MAX_BYTES) return fail("Your CV must be 5 MB or smaller.");
    const bytes = Buffer.from(await cv.arrayBuffer());
    const isPdf = bytes.subarray(0, 4).toString() === "%PDF";
    const isZip = bytes[0] === 0x50 && bytes[1] === 0x4b;
    const isOle = bytes[0] === 0xd0 && bytes[1] === 0xcf;
    if ((ext === ".pdf" && !isPdf) || (ext === ".docx" && !isZip) || (ext === ".doc" && !isOle)) return fail("That file does not look like a PDF or Word document.");
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    cvFile = `${randomBytes(12).toString("hex")}${ext}`;
    fs.writeFileSync(path.join(UPLOAD_DIR, cvFile), bytes);
    cvName = cv.name.replace(/[^\w.\- ]+/g, "_").slice(0, 100);
  }

  const app: Application = { id: newId("app"), jobId, name, email, phone, message, cvFile, cvName, createdAt: new Date().toISOString(), status: "new" };
  mutate((db) => {
    db.applications.unshift(app);
    addLog(db, { actor: "Website visitor", actorType: "public", action: "Applied for a job", target: job.title });
  });
  return json({ ok: true });
}
