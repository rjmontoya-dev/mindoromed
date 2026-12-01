"use client";

import Link from "next/link";
import { useState } from "react";
import { METHOD_LABEL, fullName, peso } from "@/lib/hospital/billing";
import type { Payment, PaymentMethod } from "@/lib/hospital/types";
import { Icon } from "../../icons";
import { EmptyState, ErrorNote, Pill } from "../../ui";
import { Money, useVisitAction, when, type Account } from "../shared";
import { ConfirmWithReason, Field, MethodSelect, PesoInput, Section, SuccessNote, manilaDay, pesoInput, type Perms } from "./common";

export function PaymentsPanel({ account, perms, onChanged }: { account: Account; perms: Perms; onChanged: () => void }) {
  const { encounter, soa } = account;
  const erOpen = encounter.type === "ER" && encounter.status === "open";

  return (
    <div className="space-y-5">
      {erOpen && (
        <p className="flex items-start gap-2 rounded-xl border border-[#f4c7cb] bg-er-soft px-4 py-3 text-sm text-er">
          <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
          <span><b>No deposit is required before emergency treatment (RA 10932).</b> Take payment only after the patient has been treated and is ready to go home.</span>
        </p>
      )}

      {perms.cashier && soa.balance > 0 ? <ReceivePayment account={account} onChanged={onChanged} /> : null}
      {soa.balance <= 0 && (
        <SuccessNote>Nothing is owed on this bill.{soa.balance < 0 ? ` Overpaid by ${peso(-soa.balance)}.` : ""}</SuccessNote>
      )}

      <Section title="Receipts" icon="receipt" actions={<span className="text-sm text-muted">Received <Money value={soa.paid} strong /></span>}>
        {account.payments.length === 0 ? (
          <EmptyState icon="wallet" title="No payments yet" />
        ) : (
          <ul className="divide-y divide-line">
            {account.payments.map((p) => <ReceiptRow key={p.id} payment={p} encounterId={encounter.id} canCancel={perms.cashier} onChanged={onChanged} />)}
          </ul>
        )}
      </Section>

      <PromissorySection account={account} perms={perms} onChanged={onChanged} />
    </div>
  );
}

function ReceivePayment({ account, onChanged }: { account: Account; onChanged: () => void }) {
  const { send, busy, error } = useVisitAction(account.encounter.id, onChanged);
  const [amount, setAmount] = useState(pesoInput(account.soa.balance));
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [reference, setReference] = useState("");
  const [payer, setPayer] = useState(`${account.patient.firstName} ${account.patient.lastName}`);
  const [last, setLast] = useState<Payment | null>(null);

  return (
    <Section title="Receive a payment" icon="wallet" actions={<span className="text-sm text-muted">Balance <Money value={account.soa.balance} strong tone="auto" /></span>}>
      <form
        className="grid gap-4 md:grid-cols-2 lg:grid-cols-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const r = await send<{ payment: Payment }>("payment", { amount, method, reference, payer });
          if (r) {
            setLast(r.payment);
            setReference("");
            setAmount("");
          }
        }}
      >
        <Field label="Amount received" htmlFor="pay-amount"><PesoInput id="pay-amount" value={amount} onChange={setAmount} /></Field>
        <Field label="Paid by" htmlFor="pay-method"><MethodSelect id="pay-method" value={method} onChange={setMethod} /></Field>
        <Field label={method === "cash" ? "Reference (optional)" : "Reference or approval no."} htmlFor="pay-ref">
          <input id="pay-ref" className="field" value={reference} onChange={(e) => setReference(e.target.value)} placeholder={method === "card" ? "Card approval code" : method === "ewallet" ? "E-wallet reference" : method === "check" ? "Bank and check no." : ""} />
        </Field>
        <Field label="Received from" htmlFor="pay-payer"><input id="pay-payer" className="field" value={payer} onChange={(e) => setPayer(e.target.value)} /></Field>
        <div className="space-y-3 md:col-span-2 lg:col-span-4">
          {error && <ErrorNote message={error} />}
          {last && (
            <SuccessNote>
              Received {peso(last.amount)} · receipt <span className="font-mono">{last.receiptNo}</span>.{" "}
              <Link href={`/admin/print/receipt/${last.id}`} target="_blank" className="font-semibold underline">Print receipt</Link>
            </SuccessNote>
          )}
          <button type="submit" className="btn btn-gold" disabled={busy !== null || !amount.trim() || (method !== "cash" && !reference.trim())}>
            {busy === "payment" ? "Saving…" : "Record payment"}
          </button>
        </div>
      </form>
    </Section>
  );
}

function ReceiptRow({ payment: p, encounterId, canCancel, onChanged }: { payment: Payment; encounterId: string; canCancel: boolean; onChanged: () => void }) {
  const { send, busy, error } = useVisitAction(encounterId, onChanged);
  return (
    <li className={`flex flex-wrap items-center gap-x-4 gap-y-1 py-3 text-sm ${p.voided ? "opacity-70" : ""}`}>
      <span className="min-w-0 flex-1">
        <span className={`font-mono font-semibold ${p.voided ? "line-through" : ""}`}>{p.receiptNo}</span>{" "}
        {p.voided ? <Pill tone="red">Cancelled</Pill> : <Pill tone="neutral">{METHOD_LABEL[p.method]}</Pill>}
        <span className="block text-xs text-muted">
          {when(p.receivedAt)} · from {p.payer || "—"} · by {p.receivedBy}{p.reference ? ` · ref ${p.reference}` : ""}
          {p.voided ? ` · Reason: ${p.voidReason}` : ""}
        </span>
      </span>
      <span className={`font-semibold tabular-nums ${p.voided ? "line-through text-muted" : ""}`}>{peso(p.amount)}</span>
      <Link href={`/admin/print/receipt/${p.id}`} target="_blank" className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-navy hover:bg-mist">
        <Icon name="printer" size={14} /> Print
      </Link>
      {canCancel && !p.voided && (
        <ConfirmWithReason label="Cancel receipt" confirmLabel="Cancel receipt" prompt="Why is this receipt being cancelled?" busy={busy === "voidPayment"} onConfirm={(reason) => send("voidPayment", { paymentId: p.id, reason })} />
      )}
      {error && <div className="w-full"><ErrorNote message={error} /></div>}
    </li>
  );
}

function PromissorySection({ account, perms, onChanged }: { account: Account; perms: Perms; onChanged: () => void }) {
  const { send, busy, error } = useVisitAction(account.encounter.id, onChanged);
  const uncovered = account.soa.balance - account.soa.promissory;
  const [amount, setAmount] = useState(pesoInput(uncovered));
  const [dueDate, setDueDate] = useState(manilaDay(30));
  const [name, setName] = useState(account.patient.emergencyName);
  const [phone, setPhone] = useState(account.patient.emergencyPhone);
  const [relation, setRelation] = useState(account.patient.emergencyRelation);
  const canAdd = (perms.billing || perms.cashier) && account.soa.balance > 0;

  return (
    <Section title="Promissory notes" icon="pen">
      <p className="mb-4 rounded-xl bg-mist px-3 py-2 text-xs leading-relaxed text-navy">
        Under RA 9439, patients who cannot pay in full may go home after signing a promissory note. They are never held back for an unpaid bill.
      </p>
      {account.notes.length > 0 && (
        <ul className="mb-4 divide-y divide-line">
          {account.notes.map((n) => (
            <li key={n.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 text-sm">
              <span className="min-w-0 flex-1">
                <span className="font-semibold">{n.guarantorName}</span> <span className="text-muted">({n.guarantorRelation || "guarantor"}{n.guarantorPhone ? ` · ${n.guarantorPhone}` : ""})</span>
                <span className="block text-xs text-muted">Signed {when(n.createdAt)} · due {n.dueDate} · taken by {n.createdBy}</span>
              </span>
              <Pill tone={n.status === "open" ? "amber" : "green"}>{n.status === "open" ? "Open" : "Settled"}</Pill>
              <span className="font-semibold tabular-nums">{peso(n.amount)}</span>
            </li>
          ))}
        </ul>
      )}
      {canAdd && uncovered > 0 ? (
        <form
          className="grid gap-4 md:grid-cols-2 lg:grid-cols-3"
          onSubmit={async (e) => {
            e.preventDefault();
            await send("promissory", { amount, dueDate, guarantorName: name, guarantorPhone: phone, guarantorRelation: relation });
          }}
        >
          <Field label="Amount" htmlFor="pn-amount" hint={`Not yet covered: ${peso(uncovered)}`}><PesoInput id="pn-amount" value={amount} onChange={setAmount} /></Field>
          <Field label="Due date" htmlFor="pn-due"><input id="pn-due" type="date" min={manilaDay(1)} className="field" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></Field>
          <Field label="Signed by" htmlFor="pn-name"><input id="pn-name" className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder={fullName(account.patient)} /></Field>
          <Field label="Relationship to patient" htmlFor="pn-rel"><input id="pn-rel" className="field" value={relation} onChange={(e) => setRelation(e.target.value)} /></Field>
          <Field label="Contact number" htmlFor="pn-phone"><input id="pn-phone" className="field" value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
          <div className="flex items-end">
            <button type="submit" className="btn btn-primary w-full" disabled={busy !== null || !name.trim()}>{busy === "promissory" ? "Saving…" : "Accept promissory note"}</button>
          </div>
          {error && <div className="md:col-span-2 lg:col-span-3"><ErrorNote message={error} /></div>}
        </form>
      ) : account.notes.length === 0 ? (
        <p className="text-sm text-muted">{account.soa.balance > 0 ? "Only billing or the cashier can accept a promissory note." : "Not needed: nothing is owed."}</p>
      ) : null}
    </Section>
  );
}
