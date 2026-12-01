import { can } from "@/lib/auth";
import { requireArea } from "@/lib/admin/server";
import { CareersBoard } from "@/components/admin/CareersBoard";

export default async function CareersPage() {
  const user = await requireArea("careers");
  return <CareersBoard canEditJobs={can(user, "content")} />;
}
