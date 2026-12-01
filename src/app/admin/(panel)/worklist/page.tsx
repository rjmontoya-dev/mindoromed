import { Worklist } from "@/components/admin/hospital/clinical/Worklist";
import { PageHeader } from "@/components/admin/ui";
import { requireArea } from "@/lib/admin/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "My patients" };

export default async function WorklistPage() {
  await requireArea("orders");
  return (
    <>
      <PageHeader eyebrow="Patients" title="My patients" description="Everyone in the ER or admitted now, with pending labs, released results and orders waiting on the desk. Open a chart to assess, order, admit or discharge." />
      <Worklist />
    </>
  );
}
