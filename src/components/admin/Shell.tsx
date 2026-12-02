"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { api } from "@/lib/admin/client";
import { Icon, type IconName } from "./icons";

export type NavItem = { area: string; href: string; label: string; icon: IconName; badge?: number; group: "Overview" | "Patients" | "Billing" | "Hospital" | "Website" | "System" };

const ROLE_LABEL: Record<string, string> = { admin: "Administrator", nurse: "Nurse station", admitting: "Admitting and ER desk", billing: "Billing and HMO", cashier: "Cashier", editor: "Editor", doctor: "Doctor", medtech: "Medical technologist" };

export function Shell({ user, nav, children }: { user: { name: string; role: string; title: string }; nav: NavItem[]; children: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const router = useRouter();

  // Close the phone menu whenever the page changes.
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`));
  const current = nav.find((n) => isActive(n.href));
  const groups = (["Overview", "Patients", "Billing", "Hospital", "Website", "System"] as const)
    .map((g) => ({ name: g, items: nav.filter((n) => n.group === g) }))
    .filter((g) => g.items.length);

  async function signOut() {
    setLeaving(true);
    try {
      await api("/api/admin/logout", { method: "POST" });
    } finally {
      router.replace("/admin/login");
      router.refresh();
    }
  }

  const navList = (
    <nav aria-label="Admin sections" className="admin-scroll min-h-0 flex-1 space-y-5 py-4 pl-3 pr-1">
      {groups.map((g) => (
        <div key={g.name}>
          <p className="mb-1.5 px-3 text-[0.65rem] font-bold uppercase tracking-[0.16em] text-white/45">{g.name}</p>
          <ul className="space-y-0.5">
            {g.items.map((item) => {
              const active = isActive(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                      active ? "bg-white text-navy shadow-soft" : "text-white/80 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Icon name={item.icon} size={18} className={active ? "text-blue" : ""} />
                    <span className="flex-1">{item.label}</span>
                    {!!item.badge && (
                      <span className={`min-w-5 rounded-full px-1.5 text-center text-[0.7rem] font-bold leading-5 ${active ? "bg-er text-white" : "bg-gold text-ink"}`}>
                        {item.badge}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  const brand = (
    <Link href="/admin" className="flex items-center gap-3 px-5 py-5">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white p-1">
        <Image src="/brand/mmcc-logo.webp" alt="" width={32} height={32} />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-bold leading-tight text-white">MindoroMed</span>
        <span className="block text-xs text-white/60">Staff workspace</span>
      </span>
    </Link>
  );

  const userCard = (
    <div className="border-t border-white/10 p-3">
      <div className="flex items-center gap-3 rounded-xl bg-white/5 px-3 py-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold text-sm font-bold text-ink">
          {user.name.split(" ").map((p) => p[0]).slice(0, 2).join("")}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-white">{user.name}</span>
          <span className="block truncate text-xs text-white/60">{ROLE_LABEL[user.role] ?? user.role}</span>
        </span>
        <button type="button" onClick={signOut} disabled={leaving} aria-label="Sign out" title="Sign out" className="rounded-lg p-2 text-white/70 transition hover:bg-white/10 hover:text-white">
          <Icon name="logout" size={17} />
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-1 bg-cloud">
      {/* Sidebar (desktop) */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-ink lg:flex">
        {brand}
        {navList}
        {userCard}
      </aside>

      {/* Drawer (phones and tablets) */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-ink/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="animate-fade relative flex max-h-[92vh] flex-col rounded-b-3xl bg-ink shadow-lift">
            <div className="flex items-center justify-between pr-3">
              {brand}
              <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="rounded-lg p-2.5 text-white/80 hover:bg-white/10">
                <Icon name="close" size={20} />
              </button>
            </div>
            {navList}
            {userCard}
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-white/90 px-4 backdrop-blur md:px-6">
          <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" className="-ml-1.5 rounded-lg p-2 text-navy hover:bg-mist lg:hidden">
            <Icon name="menu" size={20} />
          </button>
          <p className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">{current?.label ?? "Admin"}</p>
          <span className="sample-tag hidden sm:inline-flex" title="This build runs on sample data for the presentation">Sample data</span>
          <Link href="/" target="_blank" className="hidden items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-navy transition hover:border-sky hover:bg-mist sm:inline-flex">
            View site <Icon name="external" size={13} />
          </Link>
          <div className="hidden text-right leading-tight md:block">
            <p className="text-xs font-semibold text-ink">{user.name}</p>
            <p className="text-[0.7rem] text-muted">{user.title}</p>
          </div>
          <button type="button" onClick={signOut} disabled={leaving} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-muted transition hover:bg-er-soft hover:text-er">
            <Icon name="logout" size={14} /> <span className="hidden sm:inline">Sign out</span>
          </button>
        </header>
        <main className="flex-1 px-4 py-6 md:px-6 md:py-8">
          <div className="mx-auto w-full max-w-[82rem]">{children}</div>
        </main>
      </div>
    </div>
  );
}
