"use client";

import { useMemo, useState } from "react";
import { CATEGORY_LABEL, CATEGORY_ORDER, peso } from "@/lib/hospital/billing";
import type { ChargeCategory, PriceItem } from "@/lib/hospital/types";
import { useData } from "../../hooks";
import { Icon } from "../../icons";
import { EmptyState, ErrorNote, Pill } from "../../ui";
import { Money, useVisitAction, when, type Account, type PriceList } from "../shared";
import { ConfirmWithReason, Field, Section, SuccessNote, type Perms } from "./common";

export function ChargesPanel({ account, perms, onChanged }: { account: Account; perms: Perms; onChanged: () => void }) {
  const open = account.encounter.status === "open" || account.encounter.status === "admitted";
  const { send, busy, error } = useVisitAction(account.encounter.id, onChanged);
  const canRemove = open && (perms.charges || perms.billing);

  const voided = account.charges.filter((c) => c.voided);
  const groups = CATEGORY_ORDER.map((category) => ({
    category,
    lines: account.soa.lines.filter((l) => l.category === category),
    voided: voided.filter((c) => c.category === category),
  })).filter((g) => g.lines.length || g.voided.length);

  return (
    <div className="space-y-5">
      {open && perms.charges ? <AddCharge account={account} onChanged={onChanged} /> : null}
      {!open && (
        <p className="flex items-center gap-2 rounded-xl bg-mist px-4 py-3 text-sm text-navy">
          <Icon name="info" size={16} /> This bill is closed. Charges can no longer be added or removed.
        </p>
      )}

      <Section title="Charges on this visit" icon="list" actions={<span className="text-sm text-muted">Total <Money value={account.soa.gross} strong /></span>}>
        {error && <div className="mb-3"><ErrorNote message={error} /></div>}
        {groups.length === 0 ? (
          <EmptyState icon="receipt" title="No charges yet" text="Charges posted by the ER, wards, laboratory, pharmacy and doctors appear here." />
        ) : (
          <div className="space-y-5">
            {groups.map((g) => (
              <div key={g.category}>
                <div className="mb-2 flex items-center justify-between border-b border-line pb-1.5">
                  <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-blue">{CATEGORY_LABEL[g.category]}</h3>
                  <Money value={g.lines.reduce((t, l) => t + l.amount, 0)} strong />
                </div>
                <ul className="divide-y divide-line/70">
                  {g.lines.map((l) => (
                    <li key={l.key} className="flex flex-wrap items-start gap-x-4 gap-y-1 py-2.5 text-sm">
                      <span className="w-28 shrink-0 text-xs text-muted">{when(l.date)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="font-medium text-ink">{l.description}</span>
                        {l.chargeId === null && <span className="ml-2"><Pill tone="blue">Computed daily</Pill></span>}
                        {l.vatable && <span className="ml-2 text-[0.7rem] font-semibold uppercase tracking-wide text-muted">VAT</span>}
                        <span className="block text-xs text-muted tabular-nums">{l.qty} × {peso(l.unitPrice)}{l.chargeId === null ? " per day" : ""}</span>
                      </span>
                      <span className="text-right"><Money value={l.amount} /></span>
                      {canRemove && l.chargeId && (
                        <span className="w-full text-right sm:w-auto">
                          <ConfirmWithReason
                            label="Remove"
                            confirmLabel="Remove charge"
                            prompt="Why is this charge being removed?"
                            busy={busy === "voidCharge"}
                            onConfirm={(reason) => send("voidCharge", { chargeId: l.chargeId, reason })}
                          />
                        </span>
                      )}
                    </li>
                  ))}
                  {g.voided.map((c) => (
                    <li key={c.id} className="flex flex-wrap items-start gap-x-4 gap-y-1 py-2.5 text-sm opacity-70">
                      <span className="w-28 shrink-0 text-xs text-muted">{when(c.chargedAt)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="font-medium text-muted line-through">{c.description}</span> <Pill tone="red">Removed</Pill>
                        <span className="block text-xs text-muted">Reason: {c.voidReason} · by {c.voidedBy}</span>
                      </span>
                      <span className="text-right text-muted line-through tabular-nums">{peso(c.amount)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </Section>
    </div>
  );
}

function AddCharge({ account, onChanged }: { account: Account; onChanged: () => void }) {
  const { data, error: loadError, loading } = useData<PriceList>("/api/admin/hospital/price-list");
  const { send, busy, error } = useVisitAction(account.encounter.id, onChanged);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState<ChargeCategory | "all">("all");
  const [picked, setPicked] = useState<PriceItem | null>(null);
  const [qty, setQty] = useState("1");
  const [doctorId, setDoctorId] = useState(account.encounter.doctorId);
  const [done, setDone] = useState("");

  const matches = useMemo(() => {
    const items = (data?.items ?? []).filter((i) => i.category !== "room");
    const term = q.trim().toLowerCase();
    return items
      .filter((i) => category === "all" || i.category === category)
      .filter((i) => !term || `${i.name} ${i.code} ${CATEGORY_LABEL[i.category]}`.toLowerCase().includes(term))
      .slice(0, 10);
  }, [data, q, category]);

  const qtyNum = Math.round(Number(qty));
  const qtyOk = Number.isFinite(qtyNum) && qtyNum >= 1 && qtyNum <= 999;
  const needsDoctor = picked?.category === "pf";

  async function submit() {
    if (!picked || !qtyOk || (needsDoctor && !doctorId)) return;
    const result = await send("charge", { itemId: picked.id, qty: qtyNum, doctorId: needsDoctor ? doctorId : undefined });
    if (result) {
      setDone(`Charged ${qtyNum} × ${picked.name} (${peso(qtyNum * picked.price)}).`);
      setPicked(null);
      setQty("1");
      setQ("");
    }
  }

  const categories = CATEGORY_ORDER.filter((c) => c !== "room");

  return (
    <Section title="Add a charge" icon="plus">
      {loadError && <ErrorNote message={loadError} />}
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="sr-only" htmlFor="price-search">Search the price list</label>
            <div className="relative flex-1">
              <Icon name="search" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input id="price-search" className="field pl-9" placeholder="Search by name or code, e.g. CBC, ceftriaxone" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <label className="sr-only" htmlFor="price-cat">Category</label>
            <select id="price-cat" className="field sm:w-48" value={category} onChange={(e) => setCategory(e.target.value as ChargeCategory | "all")}>
              <option value="all">All categories</option>
              {categories.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
            </select>
          </div>
          <ul className="mt-3 max-h-72 space-y-1 overflow-y-auto pr-1" aria-label="Price list matches">
            {loading && <li className="skeleton h-10 rounded-xl" />}
            {!loading && matches.length === 0 && <li className="px-3 py-4 text-center text-sm text-muted">No items match.</li>}
            {matches.map((i) => (
              <li key={i.id}>
                <button
                  type="button"
                  onClick={() => { setPicked(i); setDone(""); }}
                  aria-pressed={picked?.id === i.id}
                  className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-left text-sm transition ${picked?.id === i.id ? "border-navy bg-mist" : "border-transparent hover:border-line hover:bg-cloud"}`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-ink">{i.name}</span>
                    <span className="text-xs text-muted"><span className="font-mono">{i.code}</span> · {CATEGORY_LABEL[i.category]}{i.vatable ? " · VAT-able" : ""}</span>
                  </span>
                  <Money value={i.price} />
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-line bg-cloud p-4">
          {picked ? (
            <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">{CATEGORY_LABEL[picked.category]}</p>
                <p className="font-bold text-ink">{picked.name}</p>
                <p className="text-sm text-muted">{peso(picked.price)} each</p>
              </div>
              <Field label="Quantity" htmlFor="charge-qty">
                <input id="charge-qty" type="number" min={1} max={999} className="field tabular-nums" value={qty} onChange={(e) => setQty(e.target.value)} />
              </Field>
              {needsDoctor && (
                <Field label="Doctor" htmlFor="charge-doctor">
                  <select id="charge-doctor" className="field" value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
                    <option value="">Choose the doctor</option>
                    {(data?.doctors ?? []).map((d) => <option key={d.id} value={d.id}>{d.name} · {d.specialty}</option>)}
                  </select>
                </Field>
              )}
              <div className="flex items-center justify-between rounded-xl bg-white px-3 py-2 text-sm">
                <span className="text-muted">Amount</span>
                <span className="text-lg font-bold tabular-nums text-ink">{qtyOk ? peso(qtyNum * picked.price) : "—"}</span>
              </div>
              {error && <ErrorNote message={error} />}
              <div className="flex gap-2">
                <button type="submit" className="btn btn-primary flex-1" disabled={!qtyOk || (needsDoctor && !doctorId) || busy === "charge"}>
                  {busy === "charge" ? "Charging…" : "Add charge"}
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => setPicked(null)}>Clear</button>
              </div>
            </form>
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2 py-6 text-center text-sm text-muted">
              <Icon name="receipt" size={22} className="text-blue" />
              Pick an item from the price list to charge it to this visit.
            </div>
          )}
          {done && <div className="mt-3"><SuccessNote>{done}</SuccessNote></div>}
        </div>
      </div>
      <p className="mt-3 text-xs text-muted">Sample price list for the presentation. MMCC&apos;s own rates replace these before go-live.</p>
    </Section>
  );
}
