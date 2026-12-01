import { can } from "@/lib/auth";
import { requireArea } from "@/lib/admin/server";
import { ErBoard } from "@/components/admin/hospital/front/ErBoard";

export default async function ErPage() {
  const user = await requireArea("er");
  return <ErBoard canAdmit={can(user, "admissions")} />;
}
