// Small presentational pieces shared by the admin screens (usable in server and client components).

import type { ReactNode } from "react";
import type { Role } from "@/lib/types";
import { Icon, type IconName } from "./icons";

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: string; description?: string; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow mb-1.5">{eyebrow}</p>}
        <h1 className="text-2xl font-bold tracking-tight text-ink md:text-[1.7rem]">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export type Tone = "neutral" | "blue" | "green" | "amber" | "red" | "purple" | "navy";

const TONES: Record<Tone, string> = {
  neutral: "bg-[#eceff4] text-[#4d5567]",
  blue: "bg-mist text-blue",
  green: "bg-[#e3f6ef] text-[#0b6b4e]",
  amber: "bg-[#fff5d6] text-[#7a5600]",
  red: "bg-er-soft text-er",
  purple: "bg-[#efe8fb] text-[#5a34a8]",
  navy: "bg-[#e6eaf7] text-navy",
};

export function Pill({ tone = "neutral", children, dot }: { tone?: Tone; children: ReactNode; dot?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONES[tone]}`}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

export function EmptyState({ icon = "info", title, text, action }: { icon?: IconName; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-white px-6 py-12 text-center">
      <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-mist text-blue">
        <Icon name={icon} size={20} />
      </span>
      <p className="font-semibold text-ink">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-muted">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorNote({ message }: { message: string }) {
  return (
    <p role="alert" className="flex items-start gap-2 rounded-xl border border-[#f4c7cb] bg-er-soft px-3 py-2 text-sm text-er">
      <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
      <span>{message}</span>
    </p>
  );
}

export function SkeletonRows({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skeleton h-16 rounded-2xl" />
      ))}
    </div>
  );
}

export function SampleTag() {
  return <span className="sample-tag">Sample</span>;
}

/** Shown wherever an agent's output appears: who wrote it and which engine produced it. */
export function EngineTag({ engine }: { engine: "claude" | "rules" }) {
  return engine === "claude" ? <Pill tone="purple">Claude</Pill> : <Pill tone="neutral">Built-in rules</Pill>;
}

export const URGENCY_TONE: Record<"low" | "medium" | "high", Tone> = { low: "green", medium: "amber", high: "red" };

export const ROLE_TONE: Record<Role, Tone> = {
  admin: "navy", nurse: "green", admitting: "blue", billing: "amber", cashier: "red", editor: "purple", doctor: "blue", medtech: "purple",
};
