import { BillingBoard } from "@/components/admin/hospital/billing/BillingBoard";
import { PageHeader } from "@/components/admin/ui";
import { requireArea } from "@/lib/admin/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Billing and HMO" };

export default async function BillingPage() {
  await requireArea("billing");
  return (
    <>
      <PageHeader
        eyebrow="Billing"
        title="Billing and HMO"
        description="Open accounts, HMO approvals waiting on a reply, and admitted patients whose bills are settled. Amounts update every 20 seconds."
      />
      <BillingBoard />
    </>
  );
}
