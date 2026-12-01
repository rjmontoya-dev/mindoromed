// Building blocks for the printable statement of account and receipt (server components,
// plus a tiny client Print button in PrintButton.tsx).

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Settings } from "@/lib/types";
import { PrintButton } from "./PrintButton";

export function PrintPage({ title, children, back }: { title: string; children: ReactNode; back: string }) {
  return (
    <div className="min-h-dvh bg-[#e9eef5] py-6 print:bg-white print:py-0">
      <style>{`@page { size: A4; margin: 12mm; } @media print { body { background: #fff !important; } }`}</style>
      <div className="mx-auto mb-4 flex max-w-[210mm] items-center justify-between gap-3 px-4 print:hidden">
        <Link href={back} className="text-sm font-semibold text-navy hover:underline">← Back to the account</Link>
        <PrintButton label={`Print ${title.toLowerCase()}`} />
      </div>
      <article className="relative mx-auto w-full max-w-[210mm] bg-white px-[12mm] py-[12mm] text-[12px] leading-snug text-ink shadow-lift print:max-w-none print:px-0 print:py-0 print:shadow-none">
        {children}
      </article>
    </div>
  );
}

export function Letterhead({ settings, title, number }: { settings: Settings; title: string; number?: string }) {
  return (
    <header className="flex items-start justify-between gap-6 border-b-2 border-navy pb-4">
      <div className="flex items-center gap-3">
        <Image src="/brand/mmcc-logo.webp" alt="" width={56} height={56} className="h-14 w-14" />
        <div>
          <p className="text-[15px] font-extrabold uppercase tracking-wide text-navy">{settings.name}</p>
          <p className="text-[11px] text-muted">{settings.address}</p>
          <p className="text-[11px] text-muted">{settings.phones.map((p) => p.display).join(" · ")} · {settings.email}</p>
        </div>
      </div>
      <div className="text-right">
        <p className="text-[15px] font-extrabold uppercase tracking-wider text-ink">{title}</p>
        {number && <p className="font-mono text-[12px] font-semibold text-navy">{number}</p>}
      </div>
    </header>
  );
}

export function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="text-[9.5px] font-bold uppercase tracking-[0.12em] text-muted">{label}</p>
      <p className="font-semibold">{children}</p>
    </div>
  );
}

export function Signature({ label, name }: { label: string; name?: string }) {
  return (
    <div className="pt-8 text-center">
      <p className="min-h-4 border-b border-ink pb-0.5 font-semibold">{name ?? ""}</p>
      <p className="mt-1 text-[10px] uppercase tracking-wider text-muted">{label}</p>
    </div>
  );
}

export function printedAt() {
  return new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", dateStyle: "long", timeStyle: "short" }).format(new Date());
}

export function longDate(iso: string) {
  return new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(iso));
}

const ONES = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

function under1000(n: number): string {
  const parts: string[] = [];
  if (n >= 100) {
    parts.push(`${ONES[Math.floor(n / 100)]} hundred`);
    n %= 100;
  }
  if (n >= 20) {
    parts.push(TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : ""));
  } else if (n > 0) {
    parts.push(ONES[n]);
  }
  return parts.join(" ");
}

/** 125050 → "One thousand two hundred fifty pesos and 50/100" */
export function pesosInWords(centavos: number) {
  let whole = Math.floor(centavos / 100);
  const cents = centavos % 100;
  if (whole === 0) return `Zero pesos and ${String(cents).padStart(2, "0")}/100`;
  const scales = ["", "thousand", "million", "billion"];
  const chunks: string[] = [];
  let i = 0;
  while (whole > 0) {
    const chunk = whole % 1000;
    if (chunk) chunks.unshift(`${under1000(chunk)}${scales[i] ? ` ${scales[i]}` : ""}`);
    whole = Math.floor(whole / 1000);
    i++;
  }
  const text = chunks.join(" ");
  return `${text.charAt(0).toUpperCase()}${text.slice(1)} peso${Math.floor(centavos / 100) === 1 ? "" : "s"} and ${String(cents).padStart(2, "0")}/100`;
}
