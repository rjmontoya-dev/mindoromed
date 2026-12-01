import { CashierDesk } from "@/components/admin/hospital/billing/CashierDesk";
import { ShiftClose } from "@/components/admin/hospital/billing/ShiftClose";
import { PageHeader } from "@/components/admin/ui";
import { requireArea } from "@/lib/admin/server";
import { manilaDate } from "@/lib/hospital/queries";

export const dynamic = "force-dynamic";
export const metadata = { title: "Cashier" };

export default async function CashierPage() {
  await requireArea("cashier");
  return (
    <>
      <PageHeader
        eyebrow="Billing"
        title="Cashier"
        description="Find a bill, take payment and print the acknowledgement receipt. The daily cash report totals every receipt by method and by cashier. At the end of your shift, count the drawer and close it below."
      />
      <CashierDesk today={manilaDate()} />
      <ShiftClose />
    </>
  );
}
