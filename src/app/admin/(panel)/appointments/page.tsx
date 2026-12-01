import { requireArea } from "@/lib/admin/server";
import { AppointmentsList } from "@/components/admin/AppointmentsList";

export default async function AppointmentsPage() {
  await requireArea("appointments");
  return <AppointmentsList />;
}
