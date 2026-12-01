import { notFound } from "next/navigation";
import { Info, Letterhead, PrintPage, Signature, longDate, printedAt } from "@/components/admin/hospital/billing/print";
import { requireAnyArea } from "@/components/admin/hospital/billing/perms";
import { readDb } from "@/lib/db";
import { DISCOUNT_LABEL, METHOD_LABEL, age, fullName, peso } from "@/lib/hospital/billing";
import { getAccount } from "@/lib/hospital/queries";

export const dynamic = "force-dynamic";
export const metadata = { title: "Statement of account", robots: { index: false, follow: false } };

const TYPE_LABEL = { ER: "Emergency room", OPD: "Clinic visit", INPATIENT: "Inpatient" } as const;

export default async function SoaPrintPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAnyArea();
  const { id } = await params;
  const a = getAccount(id);
  if (!a) notFound();
  const { settings } = readDb();
  const { soa, encounter: e, patient: p } = a;
  const hasLess = soa.discount + soa.vatRemoved > 0;

  return (
    <PrintPage title="Statement" back={`/admin/encounters/${e.id}`}>
      <Letterhead settings={settings} title="Statement of account" number={e.encNo} />

      <section className="mt-4 grid grid-cols-4 gap-x-6 gap-y-2.5">
        <div className="col-span-2"><Info label="Patient">{fullName(p)}</Info></div>
        <Info label="Hospital no.">{p.hospitalNo}</Info>
        <Info label="Age / sex">{age(p.birthDate)} / {p.sex}</Info>
        <div className="col-span-2"><Info label="Address">{p.address || "—"}</Info></div>
        <Info label="Visit">{TYPE_LABEL[e.type]}</Info>
        <Info label="Attending doctor">{a.doctorName || "—"}</Info>
        <Info label={e.admittedAt ? "Admitted" : "Started"}>{longDate(e.admittedAt ?? e.startedAt)}</Info>
        <Info label={e.status === "discharged" ? "Discharged" : "Ended"}>{e.endedAt ? longDate(e.endedAt) : "Still admitted / in progress"}</Info>
        <Info label="Room / bed">{a.bedCode ?? (a.moves.length ? a.moves[a.moves.length - 1].bedCode : "—")}</Info>
        <Info label="HMO">{p.hmoProvider ? `${p.hmoProvider} ${p.hmoMemberNo}` : "None"}</Info>
        <div className="col-span-2"><Info label="Diagnosis">{e.diagnosis || e.chiefComplaint || "—"}</Info></div>
        <div className="col-span-2"><Info label="Discount">{DISCOUNT_LABEL[e.discountType]}{e.discountIdNo ? ` · ID ${e.discountIdNo}` : ""}</Info></div>
      </section>

      <table className="mt-5 w-full border-collapse">
        <thead>
          <tr className="border-y border-ink text-left text-[10px] uppercase tracking-wider">
            <th className="py-1.5 pr-2">Date</th>
            <th className="py-1.5 pr-2">Description</th>
            <th className="py-1.5 pr-2 text-right">Qty</th>
            <th className="py-1.5 pr-2 text-right">Unit price</th>
            <th className="py-1.5 pr-2 text-right">Amount</th>
            {hasLess && <th className="py-1.5 pr-2 text-right">Less</th>}
            <th className="py-1.5 text-right">Net</th>
          </tr>
        </thead>
        {soa.byCategory.map((cat) => (
          <tbody key={cat.category} className="break-inside-avoid">
            <tr><td colSpan={hasLess ? 7 : 6} className="pt-2.5 pb-1 text-[10.5px] font-bold uppercase tracking-wider text-navy">{cat.label}</td></tr>
            {soa.lines.filter((l) => l.category === cat.category).map((l) => (
              <tr key={l.key} className="align-top">
                <td className="whitespace-nowrap py-0.5 pr-2 text-muted">{longDate(l.date).split(",").slice(0, 2).join(",")}</td>
                <td className="py-0.5 pr-2">{l.description}{l.vatable ? " *" : ""}</td>
                <td className="py-0.5 pr-2 text-right tabular-nums">{l.qty}</td>
                <td className="py-0.5 pr-2 text-right tabular-nums">{peso(l.unitPrice)}</td>
                <td className="py-0.5 pr-2 text-right tabular-nums">{peso(l.amount)}</td>
                {hasLess && <td className="py-0.5 pr-2 text-right tabular-nums">{l.discount + l.vatRemoved ? peso(l.discount + l.vatRemoved) : ""}</td>}
                <td className="py-0.5 text-right tabular-nums">{peso(l.net)}</td>
              </tr>
            ))}
            <tr className="border-b border-line font-semibold">
              <td colSpan={4} className="py-1 pr-2 text-right">Subtotal, {cat.label.toLowerCase()}</td>
              <td className="py-1 pr-2 text-right tabular-nums">{peso(cat.gross)}</td>
              {hasLess && <td className="py-1 pr-2 text-right tabular-nums">{cat.gross - cat.net ? peso(cat.gross - cat.net) : ""}</td>}
              <td className="py-1 text-right tabular-nums">{peso(cat.net)}</td>
            </tr>
          </tbody>
        ))}
      </table>
      {soa.lines.some((l) => l.vatable) && <p className="mt-1 text-[10px] text-muted">* VAT-able item. Prices include VAT.</p>}

      <section className="mt-5 grid grid-cols-2 gap-8 break-inside-avoid">
        <div className="space-y-3">
          {a.loas.filter((l) => l.status === "approved").length > 0 && (
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted">HMO approvals</p>
              {a.loas.filter((l) => l.status === "approved").map((l) => (
                <p key={l.id}>{l.provider} · LOA {l.loaNo} · {peso(l.approvedAmount)}</p>
              ))}
            </div>
          )}
          {a.payments.filter((x) => !x.voided).length > 0 && (
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted">Payments</p>
              {a.payments.filter((x) => !x.voided).map((x) => (
                <p key={x.id}>{x.receiptNo} · {longDate(x.receivedAt)} · {METHOD_LABEL[x.method]} · {peso(x.amount)}</p>
              ))}
            </div>
          )}
          {a.notes.length > 0 && (
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted">Promissory notes</p>
              {a.notes.map((n) => <p key={n.id}>{n.guarantorName} · {peso(n.amount)} due {n.dueDate} · {n.status}</p>)}
            </div>
          )}
        </div>
        <dl className="space-y-1">
          <Total label="Total charges" value={soa.gross} />
          {soa.vatRemoved > 0 && <Total label="Less VAT (senior/PWD)" value={-soa.vatRemoved} />}
          {soa.discount > 0 && <Total label={`Less ${DISCOUNT_LABEL[e.discountType].toLowerCase()} discount`} value={-soa.discount} />}
          <Total label="Amount due" value={soa.netOfDiscount} strong />
          {soa.hmoCovered > 0 && <Total label="Less HMO coverage" value={-soa.hmoCovered} />}
          {soa.paid > 0 && <Total label="Less payments" value={-soa.paid} />}
          <div className="flex justify-between border-y-2 border-ink py-1.5 text-[14px] font-extrabold">
            <dt>Balance</dt>
            <dd className="tabular-nums">{peso(soa.balance)}</dd>
          </div>
          {soa.hmoPending > 0 && <p className="text-[10px] text-muted">HMO approval pending for {peso(soa.hmoPending)}; the balance may go down once approved.</p>}
        </dl>
      </section>

      <section className="mt-6 grid grid-cols-3 gap-8 break-inside-avoid">
        <Signature label="Prepared by (billing)" name={user.name} />
        <Signature label="Checked by" />
        <Signature label="Patient or representative" />
      </section>

      <footer className="mt-6 border-t border-line pt-2 text-[9.5px] text-muted">
        Printed {printedAt()} by {user.name}. Demo statement prepared with sample data for the presentation; amounts and prices are not MMCC&apos;s. Senior/PWD amounts use a demo calculation (VAT removed, then 20% off).
      </footer>
    </PrintPage>
  );
}

function Total({ label, value, strong }: { label: string; value: number; strong?: boolean }) {
  return (
    <div className={`flex justify-between ${strong ? "border-t border-line pt-1 font-bold" : ""}`}>
      <dt>{label}</dt>
      <dd className="tabular-nums">{peso(value)}</dd>
    </div>
  );
}
