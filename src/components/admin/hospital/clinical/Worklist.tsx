"use client";

// Doctor's worklist: everyone in the ER or admitted, with what is waiting on each chart.

import Link from "next/link";
import { useMemo, useState } from "react";
import type { WorkItem } from "@/lib/hospital/clinical";
import { useData, useNow } from "../../hooks";
import { Icon } from "../../icons";
import { EmptyState, ErrorNote, Pill, SkeletonRows } from "../../ui";
import { PatientName, TriagePill, TypePill, since } from "../shared";

export function Worklist() {
  const { data, error, loading } = useData<{ items: WorkItem[]; doctorId: string }>("/api/admin/hospital/worklist", 20_000);
  const now = useNow(60_000);
  const [mine, setMine] = useState(false);
  const [q, setQ] = useState("");

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (data?.items ?? [])
      .filter((i) => !mine || i.doctorId === data?.doctorId || (i.type === "ER" && !i.doctorId))
      .filter((i) => !term || `${i.patient.lastName} ${i.patient.firstName} ${i.patient.hospitalNo} ${i.bedCode ?? ""} ${i.chiefComplaint} ${i.diagnosis}`.toLowerCase().includes(term))
      .sort((a, b) => (a.type === b.type ? (a.triageLevel ?? 9) - (b.triageLevel ?? 9) : a.type === "ER" ? -1 : 1));
  }, [data, mine, q]);

  if (loading && !data) return <SkeletonRows rows={5} />;
  if (error && !data) return <ErrorNote message={error} />;

  const er = rows.filter((r) => r.type === "ER");
  const ward = rows.filter((r) => r.type === "INPATIENT");

  return (
    <div className="space-y-5">
      <div className="card flex flex-col gap-2 p-3 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Icon name="search" size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input className="field pl-9!" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search patient, bed or diagnosis" aria-label="Search patients" />
        </div>
        <label className="flex items-center gap-2 px-2 text-sm font-semibold text-navy">
          <input type="checkbox" className="h-4 w-4" checked={mine} onChange={(e) => setMine(e.target.checked)} /> My patients and unassigned ER only
        </label>
      </div>
      <Group title="Emergency room" icon="siren" items={er} now={now} empty="No one is waiting in the ER." />
      <Group title="Admitted" icon="bed" items={ward} now={now} empty="No admitted patients match." />
    </div>
  );
}

function Group({ title, icon, items, now, empty }: { title: string; icon: "siren" | "bed"; items: WorkItem[]; now: number; empty: string }) {
  return (
    <section aria-label={title}>
      <h2 className="mb-2 flex items-center gap-2 text-lg font-bold text-ink"><Icon name={icon} size={18} className="text-blue" /> {title} <span className="text-sm font-semibold text-muted">({items.length})</span></h2>
      {items.length === 0 ? <EmptyState icon={icon} title={empty} /> : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {items.map((i) => (
            <li key={i.encounterId} className="card flex flex-col gap-3 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <PatientName p={i.patient} />
                <div className="flex flex-wrap items-center gap-1.5">
                  <TypePill type={i.type} />
                  <TriagePill level={i.triageLevel} />
                  {i.bedCode && <Pill tone="navy">Bed {i.bedCode}</Pill>}
                </div>
              </div>
              <p className="text-sm text-ink">{i.diagnosis || i.chiefComplaint}</p>
              <p className="text-xs text-muted">{i.doctorName || "No doctor yet"} · {i.type === "ER" ? `in the ER ${since(i.startedAt, now)}` : `since ${since(i.startedAt, now)}`} · {i.lastVitalsAt ? `vitals ${since(i.lastVitalsAt, now)} ago` : "no vitals yet"}</p>
              <div className="flex flex-wrap gap-1.5">
                {i.labsPending > 0 && <Pill tone="amber">{i.labsPending} lab(s) pending</Pill>}
                {i.labsReleased > 0 && <Pill tone="green">{i.labsReleased} result(s) released</Pill>}
                {i.admitOrdered && <Pill tone="blue">Admit order waiting for a bed</Pill>}
                {i.dischargeOrdered && <Pill tone="blue">Discharge ordered</Pill>}
                {i.packet === "draft" && <Pill tone="amber">Packet to sign</Pill>}
                {i.packet === "signed" && <Pill tone="green">Packet signed</Pill>}
              </div>
              <Link href={`/admin/encounters/${i.encounterId}`} className="btn btn-primary mt-auto self-start text-sm"><Icon name="stethoscope" size={15} /> Open chart</Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
