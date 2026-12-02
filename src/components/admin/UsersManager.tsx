"use client";

import { useState, type FormEvent } from "react";
import { api } from "@/lib/admin/client";
import { ROLE_LABEL, ROLES } from "@/lib/roles";
import type { Role } from "@/lib/types";
import { useData } from "./hooks";
import { Icon } from "./icons";
import { TablePager, usePaged } from "./Pagination";
import { ErrorNote, Pill, ROLE_TONE, SampleTag, SkeletonRows } from "./ui";

type U = { id: string; name: string; email: string; role: Role; title: string; sample: boolean; doctorId: string };

/** Staff accounts: add an account, change a role, reset a password (shown once). */
export function UsersManager({ meId, lastSeen }: { meId: string; lastSeen: Record<string, string> }) {
  const { data, error, loading, reload } = useData<{ users: U[]; doctors: { id: string; name: string }[] }>("/api/admin/users");
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState<{ name: string; password: string } | null>(null);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");

  async function patch(u: U, body: Record<string, unknown>) {
    setBusy(u.id);
    setErr("");
    try {
      const r = await api<{ password?: string }>(`/api/admin/users/${u.id}`, { method: "PATCH", body });
      if (r.password) setNotice({ name: u.name, password: r.password });
      await reload();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setBusy("");
    }
  }

  const users = data?.users ?? [];
  const paged = usePaged(users);

  if (loading && !data) return <SkeletonRows rows={4} />;
  if (error && !data) return <ErrorNote message={error} />;

  return (
    <div className="mb-6 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-ink">Staff accounts</h2>
        <button type="button" className="btn btn-primary" onClick={() => setAdding((v) => !v)} aria-expanded={adding}>
          <Icon name="userPlus" size={17} /> Add a staff account
        </button>
      </div>
      {adding && (
        <AddUser
          doctors={data?.doctors ?? []}
          onDone={(name, password) => {
            setAdding(false);
            setNotice({ name, password });
            void reload();
          }}
        />
      )}
      {notice && (
        <div role="status" className="rounded-2xl border border-[#bfe8d8] bg-[#e3f6ef] p-4 text-sm text-[#0b6b4e]">
          <p className="font-semibold">One-time password for {notice.name}</p>
          <p className="mt-1">
            <code className="rounded bg-white px-2 py-1 font-mono text-base text-ink">{notice.password}</code>
          </p>
          <p className="mt-2 text-xs">Hand it over in person. It is not shown again; reset it if it is lost.</p>
          <button type="button" className="btn btn-ghost mt-2 min-h-0 px-3 py-1.5 text-xs" onClick={() => setNotice(null)}>Done</button>
        </div>
      )}
      {err && <ErrorNote message={err} />}
      <section className="card relative overflow-hidden" aria-label="Staff accounts">
        <div className="overflow-x-auto">
        <table className="w-full min-w-[44rem] text-left text-sm">
          <thead className="border-b border-line bg-cloud text-xs uppercase tracking-wider text-muted">
            <tr>
              <th className="px-5 py-3 font-semibold">Staff member</th>
              <th className="px-5 py-3 font-semibold">Email</th>
              <th className="px-5 py-3 font-semibold">Role</th>
              <th className="px-5 py-3 font-semibold">Last activity</th>
              <th className="px-5 py-3 font-semibold"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {paged.items.map((u) => {
              const seen = lastSeen[u.name];
              return (
                <tr key={u.id}>
                  <td className="px-5 py-3.5">
                    <p className="flex flex-wrap items-center gap-2 font-semibold text-ink">
                      {u.name} {u.id === meId && <Pill tone="blue">You</Pill>} {u.sample && <SampleTag />}
                    </p>
                    <p className="text-xs text-muted">{u.title}</p>
                  </td>
                  <td className="px-5 py-3.5 text-muted">{u.email}</td>
                  <td className="px-5 py-3.5">
                    {u.id === meId ? (
                      <Pill tone={ROLE_TONE[u.role]}>{ROLE_LABEL[u.role]}</Pill>
                    ) : (
                      <>
                        <label className="sr-only" htmlFor={`role-${u.id}`}>Role for {u.name}</label>
                        <select id={`role-${u.id}`} className="field min-h-0 py-1.5 text-sm" value={u.role} disabled={busy === u.id} onChange={(e) => void patch(u, { role: e.target.value })}>
                          {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                        </select>
                      </>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-xs text-muted">
                    {seen ? new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(seen)) : "No activity yet"}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button type="button" className="rounded-lg px-2 py-1 text-xs font-semibold text-blue hover:bg-mist" disabled={busy === u.id} onClick={() => void patch(u, { action: "reset" })}>
                      Reset password<span className="sr-only"> for {u.name}</span>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        </div>
        <TablePager paged={paged} label="Staff account pages" noun="accounts" />
      </section>
    </div>
  );
}

function AddUser({ doctors, onDone }: { doctors: { id: string; name: string }[]; onDone: (name: string, password: string) => void }) {
  const [f, setF] = useState({ name: "", email: "", role: "nurse" as Role, title: "", doctorId: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const r = await api<{ password: string }>("/api/admin/users", { method: "POST", body: f });
      onDone(f.name, r.password);
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="card grid gap-3 p-5 md:grid-cols-2">
      <div>
        <label className="label" htmlFor="nu-name">Full name</label>
        <input id="nu-name" className="field" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      </div>
      <div>
        <label className="label" htmlFor="nu-email">Work email</label>
        <input id="nu-email" type="email" className="field" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
      </div>
      <div>
        <label className="label" htmlFor="nu-role">Role</label>
        <select id="nu-role" className="field" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as Role })}>
          {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="nu-title">Job title</label>
        <input id="nu-title" className="field" value={f.title} placeholder={ROLE_LABEL[f.role]} onChange={(e) => setF({ ...f, title: e.target.value })} />
      </div>
      {f.role === "doctor" && (
        <div className="md:col-span-2">
          <label className="label" htmlFor="nu-doc">Signs as doctor</label>
          <select id="nu-doc" className="field" value={f.doctorId} onChange={(e) => setF({ ...f, doctorId: e.target.value })}>
            <option value="">Choose from the doctor list</option>
            {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
      )}
      {err && <div className="md:col-span-2"><ErrorNote message={err} /></div>}
      <div className="md:col-span-2">
        <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? "Saving…" : "Create account"}</button>
      </div>
    </form>
  );
}
