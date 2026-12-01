import { notFound } from "next/navigation";
import { Info, Letterhead, PrintPage, Signature, longDate, pesosInWords, printedAt } from "@/components/admin/hospital/billing/print";
import { requireAnyArea } from "@/components/admin/hospital/billing/perms";
import { readDb } from "@/lib/db";
import { METHOD_LABEL, fullName, peso } from "@/lib/hospital/billing";
import { getPaymentWithAccount } from "@/lib/hospital/queries";

export const dynamic = "force-dynamic";
export const metadata = { title: "Acknowledgement receipt", robots: { index: false, follow: false } };

export default async function ReceiptPrintPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAnyArea(["cashier", "billing"]);
  const { id } = await params;
  const found = getPaymentWithAccount(id);
  if (!found) notFound();
  const { payment: pay, account: a } = found;
  const { settings } = readDb();

  return (
    <PrintPage title="Receipt" back={`/admin/encounters/${a.encounter.id}`}>
      {pay.voided && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden" aria-hidden="true">
          <span className="-rotate-[24deg] rounded-xl border-[6px] border-er px-8 py-2 text-[64px] font-black uppercase tracking-[0.15em] text-er opacity-25">Cancelled</span>
        </div>
      )}
      <Letterhead settings={settings} title="Acknowledgement receipt" number={pay.receiptNo} />

      <p className="mt-3 rounded-md border-2 border-er bg-er-soft px-3 py-2 text-center text-[12px] font-extrabold uppercase tracking-wider text-er">
        Acknowledgement receipt — demo. Not an official receipt.
      </p>
      <p className="mt-1 text-center text-[10px] text-muted">Official receipts need BIR approval before the hospital system can print them.</p>

      {pay.voided && (
        <p className="mt-3 text-center text-[12px] font-bold text-er">This receipt was cancelled. Reason: {pay.voidReason}</p>
      )}

      <section className="mt-6 grid grid-cols-3 gap-x-6 gap-y-3">
        <Info label="Date and time">{longDate(pay.receivedAt)}</Info>
        <Info label="Received from">{pay.payer || fullName(a.patient)}</Info>
        <Info label="Payment method">{METHOD_LABEL[pay.method]}{pay.reference ? ` · ${pay.reference}` : ""}</Info>
        <Info label="For patient">{fullName(a.patient)}</Info>
        <Info label="Hospital no.">{a.patient.hospitalNo}</Info>
        <Info label="Visit no.">{a.encounter.encNo}</Info>
      </section>

      <section className="mt-6 rounded-lg border border-ink p-4">
        <div className="flex items-end justify-between gap-6">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted">The sum of</p>
            <p className="text-[13px] font-semibold italic">{pesosInWords(pay.amount)}</p>
          </div>
          <p className={`text-[26px] font-extrabold tabular-nums ${pay.voided ? "line-through" : ""}`}>{peso(pay.amount)}</p>
        </div>
        <p className="mt-2 text-[11px] text-muted">as payment toward the hospital bill of the patient named above.</p>
      </section>

      <section className="mt-4 grid grid-cols-3 gap-6 text-[11px]">
        <Info label="Bill after discount">{peso(a.soa.netOfDiscount)}</Info>
        <Info label="HMO and payments to date">{peso(a.soa.hmoCovered + a.soa.paid)}</Info>
        <Info label="Balance now">{peso(a.soa.balance)}</Info>
      </section>

      <section className="mt-6 grid grid-cols-2 gap-10">
        <Signature label="Received by (cashier)" name={pay.receivedBy} />
        <Signature label="Payer" name={pay.payer || undefined} />
      </section>

      <footer className="mt-8 border-t border-line pt-2 text-[9.5px] text-muted">
        Printed {printedAt()} by {user.name}. Demo receipt with sample data for the presentation.
      </footer>
    </PrintPage>
  );
}
