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
    <main className="grid min-h-screen flex-1 lg:grid-cols-[1.1fr_1fr]">
      {/* Brand panel (large screens): the hospital's own building behind a deep teal wash, the
          logo large and centred. White text on the wash is 9:1 or better. */}
      <section className="relative hidden overflow-hidden text-white lg:flex lg:flex-col">
        <Image src="/images/building/facade.webp" alt="" fill priority sizes="55vw" className="object-cover" />
        <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(160deg,rgb(4_50_74/0.94)_0%,rgb(5_63_92/0.88)_55%,rgb(10_85_119/0.82)_100%)]" />

        <div className="relative flex flex-1 flex-col items-center justify-center px-12 py-16 text-center">
          <span className="flex h-44 w-44 items-center justify-center rounded-full bg-white p-4 shadow-[0_24px_60px_-20px_rgb(0_0_0/0.55)] ring-8 ring-white/10">
            <Image src="/brand/mmcc-logo.webp" alt="Mindoro Medical Center-Calapan logo" width={144} height={144} priority className="h-full w-full rounded-full object-contain" />
          </span>
          <p className="mt-8 text-xs font-bold uppercase tracking-[0.22em] text-white/70">Staff workspace</p>
          <p className="mt-2 max-w-xl text-balance text-[2rem] font-bold leading-tight tracking-tight">Mindoro Medical Center-Calapan</p>
          <p className="mt-3 font-serif text-xl italic text-gold">Delivering Valued Care</p>
        </div>

        <p className="relative px-12 pb-8 text-center text-xs text-white/60">Concept preview with sample data. Not the official hospital system.</p>
      </section>

      <section className="flex items-center justify-center bg-cloud px-5 py-10">
        <div className="w-full max-w-md">
          {/* Phones and tablets: the logo leads the page instead of the brand panel. */}
          <div className="mb-8 flex flex-col items-center text-center lg:hidden">
            <span className="flex h-24 w-24 items-center justify-center rounded-full border border-line bg-white p-2.5 shadow-soft">
              <Image src="/brand/mmcc-logo.webp" alt="" width={76} height={76} priority className="h-full w-full rounded-full object-contain" />
            </span>
            <p className="mt-3 text-base font-bold text-ink">Mindoro Medical Center-Calapan</p>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">Staff workspace</p>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Sign in to the admin</h1>
          <p className="mb-6 mt-1 text-sm text-muted">Staff only. Use your hospital account to continue.</p>
          <div className="card p-6 sm:p-7">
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
