import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { DEMO_MODE, getSessionUser } from "@/lib/auth";
import { LoginForm } from "@/components/admin/LoginForm";
import { Icon } from "@/components/admin/icons";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Staff sign in", robots: { index: false, follow: false } };

export default async function LoginPage() {
  if (await getSessionUser()) redirect("/admin");

  return (
    <main className="grid min-h-screen flex-1 lg:grid-cols-[1.05fr_1fr]">
      <section className="hero-bg relative hidden overflow-hidden p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="petal-pattern absolute inset-0 opacity-60" aria-hidden="true" />
        <div className="relative flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white p-1.5 shadow-lift">
            <Image src="/brand/mmcc-logo.webp" alt="" width={40} height={40} priority />
          </span>
          <div>
            <p className="text-sm font-semibold">Mindoro Medical Center-Calapan</p>
            <p className="text-xs text-white/70">Staff workspace</p>
          </div>
        </div>
        <div className="relative max-w-md">
          <h1 className="text-4xl font-bold leading-tight">
            One place to run <span className="font-serif font-normal italic text-gold">the whole house.</span>
          </h1>
          <ul className="mt-8 space-y-4 text-sm text-white/85">
            {[
              ["bed", "Live room board: see every room's status across all floors"],
              ["file", "Website content: news, doctors, departments, careers"],
              ["message", "Patient feedback and appointment requests in one inbox"],
              ["sparkles", "Four agents that draft and summarise, with staff approval"],
            ].map(([icon, text]) => (
              <li key={text} className="flex items-start gap-3">
                <span className="glass-panel mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
                  <Icon name={icon as "bed"} size={16} />
                </span>
                <span className="leading-relaxed">{text}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-white/60">Concept preview with sample data. Not the official hospital system.</p>
      </section>

      <section className="flex items-center justify-center bg-cloud px-5 py-10">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-line bg-white p-1.5">
              <Image src="/brand/mmcc-logo.webp" alt="" width={36} height={36} priority />
            </span>
            <p className="text-sm font-semibold text-ink">Mindoro Medical Center-Calapan</p>
          </div>
          <p className="eyebrow mb-2">Staff only</p>
          <h2 className="text-2xl font-bold tracking-tight text-ink">Sign in to the admin</h2>
          <p className="mb-6 mt-1 text-sm text-muted">Use your hospital account to continue.</p>
          <div className="card p-6">
            <LoginForm demoMode={DEMO_MODE} />
          </div>
          <Link href="/" className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-blue hover:underline">
            <Icon name="chevron" size={14} className="rotate-180" /> Back to the website
          </Link>
        </div>
      </section>
    </main>
  );
}
