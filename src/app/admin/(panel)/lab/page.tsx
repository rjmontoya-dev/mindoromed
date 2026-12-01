import { LabQueue } from "@/components/admin/hospital/clinical/LabQueue";
import { PageHeader } from "@/components/admin/ui";
import { requireArea } from "@/lib/admin/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Laboratory" };

export default async function LabPage() {
  await requireArea("lab");
  return (
    <>
      <PageHeader eyebrow="Patients" title="Laboratory" description="Tests the doctors ordered. Mark the specimen received, enter the results, then release them to the doctor. STAT orders come first." />
      <LabQueue />
    </>
  );
}
