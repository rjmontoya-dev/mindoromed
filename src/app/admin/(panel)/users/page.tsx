import { ROLE_ACCESS } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { requireArea } from "@/lib/admin/server";
import type { Role } from "@/lib/types";
import { Icon } from "@/components/admin/icons";
import { PageHeader, Pill, SampleTag, type Tone } from "@/components/admin/ui";

const ROLE_LABEL: Record<Role, string> = { admin: "Administrator", nurse: "Nurse station", admitting: "Admitting and ER desk", billing: "Billing and HMO", cashier: "Cashier", editor: "Editor" };
const ROLE_TONE: Record<Role, Tone> = { admin: "navy", nurse: "green", admitting: "blue", billing: "amber", cashier: "red", editor: "purple" };
const ROLE_NOTE: Record<Role, string> = {
  admin: "Full access, including users, the activity log and demo tools.",
  nurse: "Runs the bed board, ER and wards, posts charges, and handles appointments and feedback.",
  admitting: "Registers patients, logs ER arrivals, admits, transfers and discharges.",
  billing: "Posts and checks charges, applies discounts and handles HMO approvals.",
  cashier: "Receives payments, issues receipts and closes the daily cash report.",
  editor: "Keeps the website up to date and handles careers and feedback.",
};
const AREAS: { key: string; label: string }[] = [
  { key: "dashboard", label: "Dashboard" },
  { key: "census", label: "Census" },
  { key: "patients", label: "Patients" },
  { key: "er", label: "Emergency room" },
  { key: "admissions", label: "Admissions" },
  { key: "rooms", label: "Bed board" },
  { key: "charges", label: "Charges" },
  { key: "billing", label: "Billing and HMO" },
  { key: "cashier", label: "Cashier" },
  { key: "appointments", label: "Appointments" },
  { key: "feedback", label: "Feedback inbox" },
  { key: "content", label: "Website content" },
  { key: "careers", label: "Careers" },
  { key: "agents", label: "Agents" },
  { key: "users", label: "Users and roles" },
  { key: "log", label: "Activity log" },
  { key: "settings", label: "Demo tools" },
];
const ROLES: Role[] = ["admin", "nurse", "admitting", "billing", "cashier", "editor"];

export default async function UsersPage() {
  const me = await requireArea("users");
  const db = readDb();
  const lastSeen = (name: string) => db.log.find((l) => l.actor === name && l.actorType === "staff")?.at;

  return (
    <>
      <PageHeader eyebrow="System" title="Users and roles" description="Who can sign in to the admin, and what each role is allowed to open." />

      <section className="card mb-6 overflow-x-auto" aria-label="Staff accounts">
        <table className="w-full min-w-[38rem] text-left text-sm">
          <thead className="border-b border-line bg-cloud text-xs uppercase tracking-wider text-muted">
            <tr>
              <th className="px-5 py-3 font-semibold">Staff member</th>
              <th className="px-5 py-3 font-semibold">Email</th>
              <th className="px-5 py-3 font-semibold">Role</th>
              <th className="px-5 py-3 font-semibold">Last activity</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {db.users.map((u) => {
              const seen = lastSeen(u.name);
              return (
                <tr key={u.id}>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-mist text-sm font-bold text-blue">
                        {u.name.split(" ").map((p) => p[0]).slice(0, 2).join("")}
                      </span>
                      <div>
                        <p className="flex flex-wrap items-center gap-2 font-semibold text-ink">
                          {u.name} {u.id === me.id && <Pill tone="blue">You</Pill>} {u.sample && <SampleTag />}
                        </p>
                        <p className="text-xs text-muted">{u.title}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-muted">{u.email}</td>
                  <td className="px-5 py-3.5"><Pill tone={ROLE_TONE[u.role]}>{ROLE_LABEL[u.role]}</Pill></td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-xs text-muted">
                    {seen ? new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(seen)) : "No activity yet"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <h2 className="mb-3 text-lg font-bold text-ink">What each role can open</h2>
      <div className="mb-4 grid gap-4 md:grid-cols-3">
        {ROLES.map((r) => (
          <div key={r} className="card p-4">
            <Pill tone={ROLE_TONE[r]}>{ROLE_LABEL[r]}</Pill>
            <p className="mt-2 text-sm leading-relaxed text-muted">{ROLE_NOTE[r]}</p>
          </div>
        ))}
      </div>
      <section className="card overflow-x-auto" aria-label="Role permissions">
        <table className="w-full min-w-[30rem] text-left text-sm">
          <thead className="border-b border-line bg-cloud text-xs uppercase tracking-wider text-muted">
            <tr>
              <th className="px-5 py-3 font-semibold">Section</th>
              {ROLES.map((r) => <th key={r} className="px-5 py-3 text-center font-semibold">{ROLE_LABEL[r]}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {AREAS.map((a) => (
              <tr key={a.key}>
                <td className="px-5 py-2.5 font-medium text-ink">{a.label}</td>
                {ROLES.map((r) => (
                  <td key={r} className="px-5 py-2.5 text-center">
                    {ROLE_ACCESS[r].includes(a.key) ? (
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#e3f6ef] text-ok" aria-label="Allowed"><Icon name="check" size={14} /></span>
                    ) : (
                      <span className="text-line" aria-label="Not allowed">—</span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <p className="mt-4 flex items-center gap-2 text-xs text-muted">
        <Icon name="info" size={14} /> Adding and inviting staff will be connected to the hospital&apos;s own accounts when the system goes live. These three accounts are for the presentation.
      </p>
    </>
  );
}
