import Image from "next/image";
import { HMO_LOGO } from "@/lib/media";

/** An accepted payer's logo (verified payers only; built on the server). */
export type HmoLogo = { id: string; name: string; logo: string };

/**
 * Small white logo tiles for the payers a doctor accepts. Each logo's alt text is the payer's
 * name. `max` caps the tiles and adds a yellow "+N" tile for the rest.
 * - default: an "Accepts HMO" label above the tiles (profile hero, doctor cards).
 * - compact: tiles only (inside a row that already says "Accepts HMO").
 */
export function HmoLogoRow({
  logos,
  fil,
  max,
  compact = false,
  className = "",
}: {
  logos: HmoLogo[];
  fil: boolean;
  max?: number;
  compact?: boolean;
  className?: string;
}) {
  if (!logos.length) return null;
  const shown = max ? logos.slice(0, max) : logos;
  const more = logos.length - shown.length;
  return (
    <div className={className}>
      {compact ? null : <p className="text-[0.8125rem] font-bold uppercase tracking-[0.08em] text-muted">{fil ? "Tumatanggap ng HMO" : "Accepts HMO"}</p>}
      <ul className={`flex flex-wrap items-center gap-1.5 ${compact ? "" : "mt-1.5"}`}>
        {shown.map((h) => {
          const meta = HMO_LOGO[h.logo] ?? { w: 240, h: 96 };
          return (
            <li key={h.id} className="grid h-8 w-[4.25rem] place-items-center rounded-lg bg-white px-1.5 ring-1 ring-inset ring-line">
              <Image src={h.logo} alt={h.name} width={meta.w} height={meta.h} sizes="4rem" className="h-auto max-h-5 w-auto max-w-full object-contain" />
            </li>
          );
        })}
        {more > 0 ? (
          <li className="grid h-8 place-items-center rounded-lg bg-amber-soft px-2 text-[0.8125rem] font-bold text-gold-deep">
            <span aria-hidden="true">+{more}</span>
            <span className="visually-hidden">{fil ? `at ${more} pa` : `and ${more} more`}</span>
          </li>
        ) : null}
      </ul>
    </div>
  );
}
