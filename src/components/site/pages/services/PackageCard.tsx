import type { CSSProperties } from "react";
import { Icon, IconTile } from "@/components/site/Icon";
import type { HealthPackage, Phone } from "@/lib/types";
import { Checklist } from "./bits";
import { tr } from "./fil";

/**
 * Check-up package card: amber "for whom" ribbon on top, the checklist, and a Call for rates
 * button to the clinic line (no prices anywhere). ink on amber-soft and gold-deep icons on
 * amber-soft are checked pairs in scripts/contrast.mjs.
 */
export function PackageCard({ pkg, fil, phone, index }: { pkg: HealthPackage; fil: boolean; phone: Pick<Phone, "display" | "tel">; index: number }) {
  const titleId = `pkg-${pkg.id}-title`;
  return (
    <li className="reveal pop min-w-0" style={{ "--reveal-delay": `${Math.min(index * 70, 280)}ms` } as CSSProperties}>
      <article aria-labelledby={titleId} className="ds-card lift group flex h-full flex-col overflow-hidden rounded-feature border border-line bg-surface shadow-soft">
        {/* Same band height in every card (room for three lines, e.g. in Filipino), so titles and lists line up across the row. */}
        <div className="flex items-center gap-3 border-b border-amber/35 bg-amber-soft px-5 py-4 md:min-h-[7.5rem] md:px-6">
          <IconTile name={pkg.icon} size="md" tone="amber" />
          <p className="min-w-0 leading-snug">
            <span className="block text-[0.8125rem] font-bold uppercase tracking-[0.08em] text-ink">{fil ? "Para sa" : "For"}</span>
            <span className="block font-semibold text-ink">{tr(pkg.forWho, fil)}</span>
          </p>
        </div>
        <div className="flex flex-1 flex-col p-5 md:p-6">
          <h3 id={titleId} className="title-card text-ink">
            {tr(pkg.name, fil)}
          </h3>
          <p className="mt-1 text-[0.9375rem] font-semibold text-muted">
            {fil ? `${pkg.includes.length} kasama sa package` : `${pkg.includes.length} items included`}
          </p>
          <Checklist items={pkg.includes.map((x) => tr(x, fil))} label={fil ? `Kasama sa ${tr(pkg.name, fil)}` : `${pkg.name} includes`} className="mt-5 flex-1 content-start" />
          <a href={`tel:${phone.tel}`} className="btn btn-ghost mt-6 w-full">
            <Icon name="phone" size={18} /> {fil ? "Tumawag para sa presyo" : "Call for rates"}
            <span className="sr-only">
              : {tr(pkg.name, fil)}, {phone.display}
            </span>
          </a>
        </div>
      </article>
    </li>
  );
}
