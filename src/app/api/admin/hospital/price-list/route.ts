import { readDb } from "@/lib/db";
import { run, staffFor } from "@/lib/hospital/api";
import { getPriceList } from "@/lib/hospital/queries";

export const dynamic = "force-dynamic";

/** Sample price list plus the doctor list, for the charge entry screen. */
export async function GET() {
  const auth = await staffFor(["charges", "billing", "er", "admissions", "patients"]);
  if ("response" in auth) return auth.response;
  return run(() => ({
    items: getPriceList(),
    doctors: readDb().doctors.map((d) => ({ id: d.id, name: d.name, specialty: d.specialty, departmentId: d.departmentId })),
  }));
}
