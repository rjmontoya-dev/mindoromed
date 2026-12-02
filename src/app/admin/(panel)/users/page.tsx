import { ROLE_ACCESS } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { requireArea } from "@/lib/admin/server";
import { ROLE_LABEL, ROLE_NOTE, ROLES } from "@/lib/roles";
import { UsersManager } from "@/components/admin/UsersManager";
import { Icon } from "@/components/admin/icons";
import { PagedTable } from "@/components/admin/Pagination";
import { PageHeader, Pill, ROLE_TONE } from "@/components/admin/ui";

const AREAS: { key: string; label: string }[] = [
  { key: "dashboard", label: "Dashboard" },
  { key: "census", label: "Census" },
  { key: "patients", label: "Patients" },
  { key: "er", label: "Emergency room" },
  { key: "admissions", label: "Admissions" },
  { key: "rooms", label: "Bed board" },
  { key: "charges", label: "Charges" },
  { key: "chart", label: "Chart: vitals, notes, medicines" },
  { key: "orders", label: "Doctor orders and discharge packet" },
  { key: "lab", label: "Laboratory queue" },
  { key: "billing", label: "Billing and HMO" },
  { key: "cashier", label: "Cashier" },
  { key: "appointments", label: "Appointments" },
  { key: "feedback", label: "Feedback inbox" },
  { key: "content", label: "Website content" },
  { key: "careers", label: "Careers" },
  { key: "analytics", label: "Website analytics" },
  { key: "ops", label: "Operations summary" },
  { key: "reports", label: "Reports" },
  { key: "agents", label: "Agents" },
  { key: "users", label: "Users and roles" },
  { key: "log", label: "Activity log" },
  { key: "settings", label: "Demo tools" },
];

export default async function UsersPage() {
  const me = await requireArea("users");
  const db = readDb();
  const lastSeen: Record<string, string> = {};
  for (const l of [...db.log].reverse()) if (l.actorType === "staff") lastSeen[l.actor] = l.at;

  return (
    <>
      <PageHeader eyebrow="System" title="Users and roles" description="Who can sign in to the admin, and what each role is allowed to open." />

      <UsersManager meId={me.id} lastSeen={lastSeen} />

      <h2 className="mb-3 text-lg font-bold text-ink">What each role can open</h2>
      <div className="mb-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {ROLES.map((r) => (
          <div key={r} className="card p-4">
            <Pill tone={ROLE_TONE[r]}>{ROLE_LABEL[r]}</Pill>
            <p className="mt-2 text-sm leading-relaxed text-muted">{ROLE_NOTE[r]}</p>
          </div>
        ))}
      </div>
      <section className="card overflow-hidden" aria-label="Role permissions">
        <PagedTable
          tableClassName="w-full min-w-[30rem] text-left text-sm"
          label="Role permission pages"
          noun="sections"
          head={
          <thead className="border-b border-line bg-cloud text-xs uppercase tracking-wider text-muted">
            <tr>
              <th className="px-5 py-3 font-semibold">Section</th>
              {ROLES.map((r) => <th key={r} className="px-5 py-3 text-center font-semibold">{ROLE_LABEL[r]}</th>)}
            </tr>
          </thead>
          }
          rows={AREAS.map((a) => (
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
        />
      </section>
      <p className="mt-4 flex items-center gap-2 text-xs text-muted">
        <Icon name="info" size={14} /> Accounts marked Sample share the demo password and are for the presentation. Connect sign-in to the hospital&apos;s own accounts before going live.
      </p>
    </>
  );
}
