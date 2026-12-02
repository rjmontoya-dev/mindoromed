"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/admin/client";
import type { Patient } from "@/lib/hospital/types";
import { Icon } from "../../icons";
import { TablePager, usePaged } from "../../Pagination";
import { EmptyState, ErrorNote, PageHeader, Pill, SampleTag, SkeletonRows } from "../../ui";
import { PatientName, when } from "../shared";
import { Dialog, type SearchPatient } from "./common";
import { AssistedPatientForm } from "./IdHelper";

export function PatientsScreen({ canRegister }: { canRegister: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const [patients, setPatients] = useState<SearchPatient[] | null>(null);
  const [error, setError] = useState("");
  const [registering, setRegistering] = useState(false);
  const [created, setCreated] = useState<Patient | null>(null);
  const paged = usePaged(patients ?? [], 10, term);

  useEffect(() => {
    const t = window.setTimeout(() => setTerm(q.trim()), 250);
    return () => window.clearTimeout(t);
  }, [q]);

  useEffect(() => {
    let alive = true;
    api<{ patients: SearchPatient[] }>(`/api/admin/hospital/patients?q=${encodeURIComponent(term)}`)
      .then((r) => {
        if (!alive) return;
        setPatients(r.patients);
        setError("");
      })
      .catch((err) => alive && setError(err instanceof Error ? err.message : "Could not load patients."));
    return () => {
      alive = false;
    };
  }, [term]);

  return (
    <>
      <PageHeader
        eyebrow="Patients"
        title="Patients"
        description="Find a patient by name, hospital number or phone, or register a new one. Every visit, bill and payment hangs off this record."
        actions={canRegister ? <button type="button" className="btn btn-primary" onClick={() => { setCreated(null); setRegistering(true); }}><Icon name="userPlus" size={17} /> Register patient</button> : undefined}
      />

      <div className="card mb-4 p-3">
        <div className="relative">
          <Icon name="search" size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input className="field pl-10!" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, hospital number (MMCC-…) or mobile number" aria-label="Search patients" autoFocus />
        </div>
      </div>

      {error ? <ErrorNote message={error} /> : null}
      {!patients && !error ? <SkeletonRows rows={5} /> : null}

      {patients && patients.length === 0 ? (
        <EmptyState icon="users" title={term ? "No patient matches this search" : "No patients yet"} text={term ? "Check the spelling, or register the patient if this is a first visit." : undefined} action={canRegister ? <button type="button" className="btn btn-primary" onClick={() => setRegistering(true)}>Register patient</button> : undefined} />
      ) : null}

      {patients && patients.length > 0 ? (
        <section className="card overflow-hidden" aria-label="Patients">
          <p className="border-b border-line bg-cloud px-4 py-2 text-xs font-semibold text-muted">
            {term ? `${patients.length} match${patients.length === 1 ? "" : "es"}` : "Recently registered"}
          </p>
          <ul className="divide-y divide-line">
            {paged.items.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3 transition hover:bg-cloud">
                <div className="min-w-0 flex-1 basis-64"><PatientName p={p} /></div>
                <div className="hidden w-40 text-xs text-muted md:block">
                  <span className="block">{p.phone || "No phone"}</span>
                  <span className="block truncate">{p.address}</span>
                </div>
                <div className="w-36 text-xs text-muted">{p.lastVisit ? <>Last visit<br /><span className="font-semibold text-ink">{when(p.lastVisit)}</span></> : "No visits yet"}</div>
                <div className="flex w-44 items-center justify-end gap-2">
                  {p.sample ? <SampleTag /> : null}
                  {p.active ? (
                    <Link href={`/admin/encounters/${p.active.id}`} title="Open account">
                      <Pill tone={p.active.type === "ER" ? "red" : p.active.status === "admitted" ? "navy" : "blue"} dot>
                        {p.active.status === "admitted" ? "Admitted" : p.active.type === "ER" ? "In ER" : "In clinic"}
                      </Pill>
                    </Link>
                  ) : null}
                  <Link href={`/admin/patients/${p.id}`} className="rounded-lg p-1.5 text-muted hover:bg-mist hover:text-blue" aria-label={`Open ${p.lastName}, ${p.firstName}`}>
                    <Icon name="chevron" size={18} />
                  </Link>
                </div>
              </li>
            ))}
          </ul>
          <TablePager paged={paged} label="Patient list pages" noun="patients" />
        </section>
      ) : null}

      {registering ? (
        <Dialog title={created ? "Patient registered" : "Register a patient"} subtitle={created ? undefined : "Check for an existing record first. We warn you about likely duplicates."} onClose={() => setRegistering(false)} wide={!created}>
          {created ? (
            <div className="space-y-4">
              <div className="rounded-2xl bg-[#e3f6ef] p-4">
                <PatientName p={created} link={false} size="lg" />
              </div>
              <p className="text-sm text-muted">What happens next?</p>
              <div className="grid gap-2 sm:grid-cols-3">
                <button type="button" className="btn btn-er" onClick={() => router.push(`/admin/patients/${created.id}?next=er`)}><Icon name="siren" size={16} /> Log ER arrival</button>
                <button type="button" className="btn btn-primary" onClick={() => router.push(`/admin/patients/${created.id}?next=opd`)}><Icon name="stethoscope" size={16} /> Clinic visit</button>
                <button type="button" className="btn btn-ghost" onClick={() => router.push(`/admin/patients/${created.id}?next=admit`)}><Icon name="door" size={16} /> Admit</button>
              </div>
              <Link href={`/admin/patients/${created.id}`} className="block text-center text-sm font-semibold text-blue hover:underline">Just open the record</Link>
            </div>
          ) : (
            <AssistedPatientForm onSaved={(p) => { setCreated(p); setTerm(""); setQ(""); }} onCancel={() => setRegistering(false)} />
          )}
        </Dialog>
      ) : null}
    </>
  );
}
