import { can } from "@/lib/auth";
import { requireArea } from "@/lib/admin/server";
import { PatientsScreen } from "@/components/admin/hospital/front/PatientsScreen";

export default async function PatientsPage() {
  const user = await requireArea("patients");
  return <PatientsScreen canRegister={can(user, "patients")} />;
}
