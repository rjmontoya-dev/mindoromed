import type { CSSProperties } from "react";
import { Bento, BentoItem, FeatureCard, StatGrid, StatTile } from "@/components/site/Blocks";
import { Icon, IconTile } from "@/components/site/Icon";
import { formatDate } from "@/lib/format";
import type { Settings } from "@/lib/types";
import { NEW_TAB, LINK_HOVER } from "@/components/site/Links";


/** Filipino labels and icons for settings.stats (the data holds English labels only). */
const STAT_META: Record<string, { fil: string; icon: string }> = {
  "Hours open, every day": { fil: "Oras na bukas, araw-araw", icon: "clock" },
  "Patient beds": { fil: "Mga kama para sa pasyente", icon: "bed" },
};

/** Short card titles for the sourced facts (the fact text itself stays exactly as stored). */
const FACT_META: Record<string, { en: string; fil: string; icon: string }> = {
  "fact-solar": { en: "605 kWp rooftop solar", fil: "605 kWp na rooftop solar", icon: "sun" },
  "fact-cac-scoring": { en: "Coronary artery calcium scoring", fil: "Coronary artery calcium scoring", icon: "heart-pulse" },
  "fact-bls-training": { en: "Basic Life Support training", fil: "Basic Life Support training", icon: "users" },
};

/**
 * 01 · On the record: verified figures (StatTiles), PhilHealth accreditations (navy panel with
 * each public list) and the sourced facts (cards that open their source). Everything here comes
 * from a public source, so the section carries no sample note. Stats counted from sample records
 * (doctors, departments) are dropped.
 */
export function OnTheRecord({ settings, payers, fil }: { settings: Settings; payers: number; fil: boolean }) {
  const locale = fil ? "fil-PH" : "en-PH";
  const longDate = (iso: string) => formatDate(iso, { day: "numeric", month: "long", year: "numeric" }, locale);
  const accreditations = settings.accreditations ?? [];
  const facts = settings.facts ?? [];
  const bedsSource = accreditations.find((a) => a.id === "philhealth-hospital")?.evidenceUrl;

  const stats: { key: string; value: number; suffix?: string; label: string; icon: string; source?: string }[] = [
    ...settings.stats
      .filter((s) => !/doctor|department/i.test(s.label))
      .map((s) => ({
        key: s.label,
        value: s.value,
        suffix: s.suffix,
        label: fil ? (STAT_META[s.label]?.fil ?? s.label) : s.label,
        icon: STAT_META[s.label]?.icon ?? "info",
        source: /bed/i.test(s.label) ? bedsSource : undefined,
      })),
    ...(payers ? [{ key: "payers", value: payers, label: fil ? "Tinatanggap na HMO at health insurer" : "Accepted HMOs and health insurers", icon: "card" }] : []),
    ...(accreditations.length ? [{ key: "accreditations", value: accreditations.length, label: fil ? "Mga akreditasyon ng PhilHealth" : "PhilHealth accreditations", icon: "shield" }] : []),
  ].slice(0, 4);

  return (
    <>
      {stats.length ? (
        <StatGrid cols={stats.length === 3 ? 3 : stats.length === 2 ? 2 : 4}>
          {stats.map((s, i) => (
            <StatTile
              key={s.key}
              value={s.value}
              suffix={s.suffix}
              label={s.label}
              icon={s.icon}
              tone={i === 0 ? "teal" : "surface"}
              source={s.source ? { label: fil ? "Pinagmulan: PhilHealth" : "Source: PhilHealth", href: s.source, fil } : undefined}
              revealDelayMs={i * 80}
              className="[overflow-wrap:anywhere] max-sm:!p-4"
            />
          ))}
        </StatGrid>
      ) : null}

      {accreditations.length || facts.length ? (
        <Bento className="mt-4 lg:mt-5">
          {accreditations.length ? (
            <BentoItem span={{ lg: 12, md: 6 }} tone="navy" className="overflow-hidden md:!p-9">
              <span aria-hidden="true" className="dot-grid absolute -right-10 -top-10 -z-[1] h-56 w-56 opacity-40" />
              <div className="flex flex-wrap items-center gap-4">
                <IconTile name="shield" size="lg" tone="dark" />
                <div className="min-w-0">
                  <h3 className="title-card text-white">{fil ? "Akreditado ng PhilHealth" : "Accredited by PhilHealth"}</h3>
                  <p className="mt-1 text-base text-white/85">
                    {fil ? "Bawat isa ay nakalista sa pampublikong listahan ng PhilHealth." : "Each one appears on a public PhilHealth list."}
                  </p>
                </div>
              </div>
              <ul className="mt-7 grid gap-3 md:grid-cols-3 md:gap-4">
                {accreditations.map((a, i) => (
                  <li
                    key={a.id}
                    className="reveal pop glass-dark flex min-w-0 flex-col rounded-2xl p-5"
                    style={{ "--reveal-delay": `${Math.min(i * 70, 280)}ms` } as CSSProperties}
                  >
                    <h4 className="text-[1.1875rem] font-extrabold leading-snug text-white [overflow-wrap:anywhere]">{fil ? a.name.fil : a.name.en}</h4>
                    <p className="mt-2 text-base leading-relaxed text-white/85">{fil ? a.detail.fil : a.detail.en}</p>
                    <p className="mt-auto pt-4">
                      <a
                        href={a.evidenceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex min-h-11 items-center gap-1.5 text-[0.9375rem] font-semibold text-aqua ${LINK_HOVER}`}
                      >
                        {fil ? `Pinagmulan: listahan ng PhilHealth (${longDate(a.asOf)})` : `Source: PhilHealth list (${longDate(a.asOf)})`}
                        <Icon name="external" size={14} className="shrink-0" />
                        <span className="sr-only"> {fil ? NEW_TAB.fil : NEW_TAB.en}</span>
                      </a>
                    </p>
                  </li>
                ))}
              </ul>
            </BentoItem>
          ) : null}

          {facts.map((f, i) => {
            const meta = FACT_META[f.id];
            const wide = facts.length % 2 === 1 && i === facts.length - 1;
            return (
              <FeatureCard
                key={f.id}
                title={meta ? meta[fil ? "fil" : "en"] : f.sourceName}
                icon={meta?.icon ?? "info"}
                eyebrow={
                  <>
                    {f.sourceName}
                    {f.date ? (
                      <>
                        <span aria-hidden="true"> · </span>
                        <time dateTime={f.date}>{longDate(f.date)}</time>
                      </>
                    ) : null}
                  </>
                }
                href={f.sourceUrl}
                external
                fil={fil}
                cta={fil ? "Basahin ang pinagmulan" : "Read the source"}
                revealIndex={i}
                className={`${wide ? "md:col-span-6" : "md:col-span-3"} lg:col-span-4`}
              >
                <p>{fil ? f.text.fil : f.text.en}</p>
              </FeatureCard>
            );
          })}
        </Bento>
      ) : null}
    </>
  );
}
