"use client";

import Link from "next/link";
import { useState } from "react";
import { DISCOUNT_LABEL, peso } from "@/lib/hospital/billing";
import type { DiscountType } from "@/lib/hospital/types";
import { Icon } from "../../icons";
import { ErrorNote, Pill } from "../../ui";
import { useVisitAction, when, type Account } from "../shared";
import { Field, Section, SuccessNote, type Perms } from "./common";

export function StatementPanel({ account, perms, onChanged }: { account: Account; perms: Perms; onChanged: () => void }) {
  const { soa, encounter } = account;
  const open = encounter.status === "open" || encounter.status === "admitted";
  const hasDiscount = soa.discount + soa.vatRemoved > 0;

  return (
    <div className="space-y-5">
      <Section
        title="Statement of account"
        icon="receipt"
        actions={
          <Link href={`/admin/print/soa/${encounter.id}`} target="_blank" className="btn btn-ghost min-h-0 px-3 py-2 text-sm">
            <Icon name="printer" size={16} /> Print statement
          </Link>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] text-sm">
            <thead className="border-b border-line text-left text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="py-2 pr-3 font-semibold">Date</th>
                <th className="py-2 pr-3 font-semibold">Description</th>
                <th className="py-2 pr-3 text-right font-semibold">Qty</th>
                <th className="py-2 pr-3 text-right font-semibold">Amount</th>
                {hasDiscount && <th className="py-2 pr-3 text-right font-semibold">Less</th>}
                <th className="py-2 text-right font-semibold">Net</th>
              </tr>
            </thead>
            {soa.byCategory.map((cat) => (
              <tbody key={cat.category} className="border-b border-line">
                <tr className="bg-cloud">
                  <th colSpan={hasDiscount ? 6 : 5} className="px-2 py-1.5 text-left text-xs font-bold uppercase tracking-[0.12em] text-blue">{cat.label}</th>
                </tr>
                {soa.lines
                  .filter((l) => l.category === cat.category)
                  .map((l) => (
                    <tr key={l.key}>
                      <td className="whitespace-nowrap py-1.5 pr-3 text-xs text-muted">{when(l.date)}</td>
                      <td className="py-1.5 pr-3">{l.description}</td>
                      <td className="py-1.5 pr-3 text-right tabular-nums">{l.qty}</td>
                      <td className="py-1.5 pr-3 text-right tabular-nums">{peso(l.amount)}</td>
                      {hasDiscount && <td className="py-1.5 pr-3 text-right tabular-nums text-ok">{l.discount + l.vatRemoved ? `−${peso(l.discount + l.vatRemoved)}` : ""}</td>}
                      <td className="py-1.5 text-right tabular-nums">{peso(l.net)}</td>
                    </tr>
                  ))}
                <tr>
                  <td colSpan={3} className="py-1.5 pr-3 text-right text-xs font-semibold text-muted">Subtotal</td>
                  <td className="py-1.5 pr-3 text-right font-semibold tabular-nums">{peso(cat.gross)}</td>
                  {hasDiscount && <td className="py-1.5 pr-3 text-right font-semibold tabular-nums text-ok">{cat.gross - cat.net ? `−${peso(cat.gross - cat.net)}` : ""}</td>}
                  <td className="py-1.5 text-right font-semibold tabular-nums">{peso(cat.net)}</td>
                </tr>
              </tbody>
            ))}
          </table>
        </div>
        {soa.lines.length === 0 && <p className="py-6 text-center text-sm text-muted">Nothing has been charged yet.</p>}

        <dl className="ml-auto mt-5 max-w-sm space-y-1.5 text-sm">
          <Row label="Total charges" value={soa.gross} />
          {soa.vatRemoved > 0 && <Row label="VAT removed (senior/PWD)" value={-soa.vatRemoved} />}
          {soa.discount > 0 && <Row label={`${DISCOUNT_LABEL[encounter.discountType]} discount (20%)`} value={-soa.discount} />}
          <Row label="Amount due after discount" value={soa.netOfDiscount} strong />
          {soa.hmoCovered > 0 && <Row label="Covered by HMO" value={-soa.hmoCovered} />}
          {soa.paid > 0 && <Row label="Payments received" value={-soa.paid} />}
          <div className="flex items-center justify-between border-t-2 border-ink pt-2 text-base">
            <dt className="font-bold">Balance</dt>
            <dd className={`font-bold tabular-nums ${soa.balance > 0 ? "text-er" : "text-ok"}`}>{peso(soa.balance)}</dd>
          </div>
          {soa.hmoPending > 0 && <p className="text-xs text-muted">HMO approval still pending: {peso(soa.hmoPending)} requested.</p>}
        </dl>
      </Section>

      <DiscountForm account={account} editable={open && perms.billing} onChanged={onChanged} />
    </div>
  );
}

function Row({ label, value, strong }: { label: string; value: number; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className={strong ? "font-semibold text-ink" : "text-muted"}>{label}</dt>
      <dd className={`tabular-nums ${strong ? "font-semibold" : ""} ${value < 0 ? "text-ok" : ""}`}>{peso(value)}</dd>
    </div>
  );
}

function DiscountForm({ account, editable, onChanged }: { account: Account; editable: boolean; onChanged: () => void }) {
  const { encounter, patient } = account;
  const [type, setType] = useState<DiscountType>(encounter.discountType);
  const [idNo, setIdNo] = useState(encounter.discountIdNo || (encounter.discountType === "pwd" ? patient.pwdId : patient.seniorId));
  const [saved, setSaved] = useState(false);
  const { send, busy, error } = useVisitAction(encounter.id, onChanged);

  function choose(t: DiscountType) {
    setType(t);
    setSaved(false);
    if (t === "senior") setIdNo(patient.seniorId || (encounter.discountType === "senior" ? encounter.discountIdNo : ""));
    if (t === "pwd") setIdNo(patient.pwdId || (encounter.discountType === "pwd" ? encounter.discountIdNo : ""));
    if (t === "none") setIdNo("");
  }

  return (
    <Section title="Senior citizen and PWD discount" icon="heart" actions={<Pill tone={encounter.discountType === "none" ? "neutral" : "amber"}>{DISCOUNT_LABEL[encounter.discountType]}{encounter.discountIdNo ? ` · ${encounter.discountIdNo}` : ""}</Pill>}>
      {editable ? (
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const r = await send("discount", { type, idNo });
            if (r) setSaved(true);
          }}
        >
          <fieldset>
            <legend className="label">Discount on this bill</legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {(["none", "senior", "pwd"] as DiscountType[]).map((t) => (
                <label key={t} className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${type === t ? "border-navy bg-mist text-navy" : "border-line text-ink hover:border-sky"}`}>
                  <input type="radio" name="discount" value={t} checked={type === t} onChange={() => choose(t)} className="accent-[#1b2a6b]" />
                  {DISCOUNT_LABEL[t]}
                </label>
              ))}
            </div>
          </fieldset>
          {type !== "none" && (
            <Field label={type === "senior" ? "Senior citizen ID number" : "PWD ID number"} htmlFor="discount-id" hint="Check the physical ID at the billing window.">
              <input id="discount-id" className="field" value={idNo} onChange={(e) => { setIdNo(e.target.value); setSaved(false); }} />
            </Field>
          )}
          {error && <ErrorNote message={error} />}
          {saved && <SuccessNote>Discount saved. The statement above is updated.</SuccessNote>}
          <button type="submit" className="btn btn-primary" disabled={busy === "discount" || (type !== "none" && !idNo.trim())}>
            {busy === "discount" ? "Saving…" : "Save discount"}
          </button>
        </form>
      ) : (
        <p className="text-sm text-muted">{encounter.status === "open" || encounter.status === "admitted" ? "Only the billing office can change the discount." : "This bill is closed."}</p>
      )}
      <p className="mt-4 rounded-xl bg-[#fff5d6] px-3 py-2 text-xs text-[#7a5600]">
        Demo calculation: VAT removed first on VAT-able items, then 20% off. Confirm with MMCC&apos;s accountant.
      </p>
      {encounter.discountType !== "none" && <p className="mt-2 text-xs text-muted">Applied to the whole bill, including professional fees.</p>}
    </Section>
  );
}
