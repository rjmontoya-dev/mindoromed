import { requireArea } from "@/lib/admin/server";
import { AdmissionsBoard } from "@/components/admin/hospital/front/AdmissionsBoard";

export default async function AdmissionsPage() {
  await requireArea("admissions");
  return <AdmissionsBoard />;
}
