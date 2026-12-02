import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { can, getSessionUser } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { sql } from "@/lib/sqlite";
import { Shell, type NavItem } from "@/components/admin/Shell";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/admin/login");

  const db = readDb();
  const count = (q: string) => (sql().prepare(q).get() as { n: number }).n;
  const all: NavItem[] = [
    { area: "dashboard", href: "/admin", label: "Dashboard", icon: "dashboard", group: "Overview" },
    { area: "census", href: "/admin/census", label: "Census", icon: "chart", group: "Overview" },
    { area: "reports", href: "/admin/reports", label: "Reports", icon: "clipboard", group: "Overview" },
    { area: "orders", href: "/admin/worklist", label: "My patients", icon: "stethoscope", group: "Patients" },
    { area: "lab", href: "/admin/lab", label: "Laboratory", icon: "flask", group: "Patients", badge: count("SELECT count(*) AS n FROM orders WHERE kind = 'lab' AND status IN ('ordered','received')") },
    { area: "patients", href: "/admin/patients", label: "Patients", icon: "users", group: "Patients" },
    { area: "er", href: "/admin/er", label: "Emergency room", icon: "siren", group: "Patients", badge: count("SELECT count(*) AS n FROM encounters WHERE type = 'ER' AND status = 'open'") },
    { area: "admissions", href: "/admin/admissions", label: "Admissions", icon: "door", group: "Patients" },
    { area: "rooms", href: "/admin/rooms", label: "Bed board", icon: "bed", group: "Patients" },
    { area: "billing", href: "/admin/billing", label: "Billing and HMO", icon: "receipt", group: "Billing", badge: count("SELECT count(*) AS n FROM loas WHERE status = 'requested'") },
    { area: "cashier", href: "/admin/cashier", label: "Cashier", icon: "wallet", group: "Billing" },
    { area: "appointments", href: "/admin/appointments", label: "Appointments", icon: "calendar", group: "Hospital", badge: db.appointments.filter((a) => a.status === "new").length },
    { area: "feedback", href: "/admin/feedback", label: "Feedback inbox", icon: "message", group: "Hospital", badge: db.feedback.filter((f) => f.status === "new").length },
    { area: "content", href: "/admin/content", label: "Website content", icon: "file", group: "Website" },
    { area: "careers", href: "/admin/careers", label: "Careers", icon: "briefcase", group: "Website", badge: db.applications.filter((a) => a.status === "new").length },
    { area: "analytics", href: "/admin/analytics", label: "Analytics", icon: "chart", group: "Website" },
    { area: "agents", href: "/admin/agents", label: "Agents", icon: "sparkles", group: "System" },
    { area: "users", href: "/admin/users", label: "Users and roles", icon: "users", group: "System" },
    { area: "log", href: "/admin/log", label: "Activity log", icon: "list", group: "System" },
    { area: "settings", href: "/admin/settings", label: "Demo tools", icon: "settings", group: "System" },
  ];

  return (
    <Shell user={{ name: user.name, role: user.role, title: user.title }} nav={all.filter((n) => can(user, n.area))}>
      {children}
    </Shell>
  );
}
