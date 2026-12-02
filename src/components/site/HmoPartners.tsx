import type { CSSProperties } from "react";
import Image from "next/image";
import { Icon, IconTile } from "./Icon";
import { HMO_LOGO } from "@/lib/media";
import type { HmoPartner, Phone } from "@/lib/types";

/**
 * Logo wall for the payers that accept MMCC (server component). Used on home, services,
 * patient guide and contact; callers own the section and its `#hmo-partners` anchor.
 *
 * - Sits on light sections only (surface, cloud, soft). Logo plates stay white in dark mode too,
 *   so every provider's logo reads as designed; all other text uses theme tokens.
 * - PhilHealth (kind "government") gets its own wide card (white plate, name as visible text, so
 *   its logo is alt="") above the private HMOs.
 * - Private HMOs are bare logos with no card; each logo's alt text is the provider's name.
 * - Sample entries are never shown; only payers backed by a public provider list belong here.
 * - The "call us" line is never inside a reveal (it must never be hidden or faded).
 */

const FALLBACK_PHONE: Pick<Phone, "display" | "tel"> = { display: "0917 567 8103", tel: "+639175678103" };

/** Logo sizing: compact marks get an optical scale (taller max height) instead of the stored
    width cap, so every logo in the wall reads at a similar visual size. */
function logoStyle(hmo: HmoPartner, meta: { scale?: number }): CSSProperties | undefined {
  return meta.scale
    ? { maxHeight: `${3 * meta.scale}rem` }
    : hmo.logoMaxWidth
      ? { maxWidth: `min(100%, ${hmo.logoMaxWidth}px)` }
      : undefined;
}

/** White logo plate (fixed navy fallback icon: 11:1 on white). Used for PhilHealth. */
function LogoPlate({ hmo, className = "" }: { hmo: HmoPartner; className?: string }) {
  const meta = (hmo.logo && HMO_LOGO[hmo.logo]) || { w: 240, h: 96 };
  const style = logoStyle(hmo, meta);
  return (
    <div className={`grid place-items-center rounded-2xl bg-white px-4 py-3 ring-1 ring-inset ring-[#d9e9ef] ${className}`}>
      {hmo.logo ? (
        <Image
          src={hmo.logo}
          alt=""
          width={meta.w}
          height={meta.h}
          sizes="12rem"
          className="h-auto max-h-12 w-auto max-w-full object-contain"
          style={style}
        />
      ) : (
        // No logo file: a neutral card icon keeps the plate from looking broken.
        <span aria-hidden="true" className="grid h-12 w-12 place-items-center rounded-xl bg-[#e6f6fa] text-[#176685]">
          <Icon name="card" size={24} />
        </span>
      )}
    </div>
  );
}

/** Bare logo, no card (private HMOs). The name has no visible text here, so it is the alt text;
    a payer without a logo file shows its name instead. */
function LogoMark({ hmo }: { hmo: HmoPartner }) {
  if (!hmo.logo) {
    return <span className="text-center text-lg font-extrabold leading-tight text-ink [overflow-wrap:anywhere]">{hmo.name}</span>;
  }
  const meta = HMO_LOGO[hmo.logo] || { w: 240, h: 96 };
  return (
    <Image
      src={hmo.logo}
      alt={hmo.name}
      width={meta.w}
      height={meta.h}
      sizes="12rem"
      className="h-auto max-h-12 w-auto max-w-full object-contain md:max-h-14"
      style={logoStyle(hmo, meta)}
    />
  );
}

/** Payers the site may show as accepted: confirmed, not sample, with a recorded public source. */
export function acceptedPayers(hmo: HmoPartner[]) {
  return hmo.filter((h) => h.verified && !h.sample && Boolean(h.evidenceUrl));
}

export function HmoPartners({ hmo, fil, phone, listLabel }: { hmo: HmoPartner[]; fil: boolean; phone?: Pick<Phone, "display" | "tel">; listLabel?: string }) {
  // Only confirmed payers with a recorded public source; placeholders added in the admin stay hidden.
  const shown = acceptedPayers(hmo);
  const government = shown.filter((h) => h.kind === "government");
  const others = shown.filter((h) => h.kind !== "government");
  const call = phone ?? FALLBACK_PHONE;
  const note = (h: HmoPartner) => (fil ? h.noteFil || h.note : h.note);

  const callCard = (
    <div className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 shadow-soft sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-start gap-4">
        <IconTile name="phone" size="md" />
        <p className="min-w-0 pt-0.5 text-base leading-relaxed text-ink">
          <strong className="block font-extrabold">{fil ? "Wala sa listahan ang inyong HMO?" : "Don't see your HMO?"}</strong>
          {fil ? "Tumawag at magtanong sa aming HMO desk." : "Call and ask our HMO desk."}
        </p>
      </div>
      <a href={`tel:${call.tel}`} className="btn btn-ghost shrink-0">
        <Icon name="phone" size={18} />
        <span className="tabular-nums">{call.display}</span>
      </a>
    </div>
  );

  if (shown.length === 0) return callCard;

  return (
    <div className="grid gap-5 md:gap-6">
      {government.map((h) => (
        <div key={h.id} className="ring-grad relative isolate overflow-hidden rounded-panel p-4 shadow-soft sm:p-6 md:p-7">
          <span aria-hidden="true" className="dot-grid absolute -right-12 -top-12 -z-10 h-48 w-48" />
          <div className="flex flex-col gap-5 md:flex-row md:items-center md:gap-7">
            <LogoPlate hmo={h} className="h-24 w-full shrink-0 md:h-28 md:w-64" />
            <div className="min-w-0 flex-1">
              <p className="text-[0.8125rem] font-bold uppercase tracking-[0.1em] text-blue">{fil ? "Pambansang health insurance" : "National health insurance"}</p>
              <p className="mt-1 text-[clamp(1.375rem,0.825rem_+_1.2vw,1.75rem)] font-extrabold leading-tight tracking-[-0.02em] text-ink">{h.name}</p>
              <p className="mt-1.5 flex items-start gap-2 text-base text-muted">
                <Icon name="shield" size={18} className="mt-0.5 shrink-0 text-ok" />
                <span>{note(h)}</span>
              </p>
            </div>
          </div>
        </div>
      ))}

      {others.length > 0 ? (
        <div>
          <p className="flex flex-wrap items-center gap-2 text-[0.8125rem] font-bold uppercase tracking-[0.1em] text-muted">
            {fil ? "Mga HMO at health insurer" : "HMOs and health insurers"}
            <span className="rounded-full bg-mist px-2 py-0.5 text-sm tabular-nums tracking-normal text-blue ring-1 ring-inset ring-line">{others.length}</span>
          </p>
          {/* Logos only, no cards: they sit straight on the section background. */}
          <ul aria-label={listLabel ?? (fil ? "Mga tinatanggap na HMO at health insurer" : "Accepted HMOs and health insurers")} className="mt-6 grid grid-cols-2 items-center gap-x-8 gap-y-6 sm:grid-cols-3 md:gap-x-12 lg:grid-cols-4">
            {others.map((h, i) => (
              <li
                key={h.id}
                className="reveal pop flex h-20 min-w-0 items-center justify-center px-2 md:h-24"
                style={{ "--reveal-delay": `${Math.min(i * 50, 300)}ms` } as CSSProperties}
              >
                <LogoMark hmo={h} />
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="flex items-start gap-4 rounded-2xl border border-line bg-mist p-5">
          <IconTile name="info" size="md" tone="teal" className="!bg-surface" />
          <p className="min-w-0 pt-0.5 text-base leading-relaxed text-ink">
            {fil
              ? "Nakadepende ang coverage sa inyong plan. Susuriin ng aming HMO desk ang inyong benefits at hihingi ng inyong letter of authorization."
              : "Coverage depends on your plan. Our HMO desk will check your benefits and request your letter of authorization."}
          </p>
        </div>
        {callCard}
      </div>
    </div>
  );
}
