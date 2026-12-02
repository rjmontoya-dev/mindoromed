import type { CSSProperties } from "react";
import { Bento, BentoItem, FeatureCard } from "@/components/site/Blocks";
import { Icon, IconTile } from "@/components/site/Icon";
import { formatDate } from "@/lib/format";
import { BUILDING, PHOTOS, type Photo } from "@/lib/media";
import type { Settings } from "@/lib/types";
import { NEW_TAB, LINK_HOVER } from "@/components/site/Links";

/**
 * Short card titles and a photo for each sourced fact (the fact text itself stays exactly as
 * stored). Solar uses the real aerial shot of MMCC's own roof; the other two are licensed stock
 * images that illustrate the test and the training (not MMCC staff or rooms).
 */
const FACT_META: Record<string, { en: string; fil: string; icon: string; photo: Photo }> = {
  "fact-solar": { en: "605 kWp rooftop solar", fil: "605 kWp na rooftop solar", icon: "sun", photo: BUILDING.aerialFields },
  "fact-cac-scoring": { en: "Coronary artery calcium scoring", fil: "Coronary artery calcium scoring", icon: "heart-pulse", photo: PHOTOS.imaging },
  "fact-bls-training": { en: "Basic Life Support training", fil: "Basic Life Support training", icon: "users", photo: PHOTOS["care-team"] },
};

/**
 * 01 · On the record: PhilHealth accreditations (navy panel with each public list) and the
 * sourced facts (photo cards that open their source). Everything here comes from a public
 * source, so the section carries no sample note.
 */
export function OnTheRecord({ settings, fil }: { settings: Settings; fil: boolean }) {
  const locale = fil ? "fil-PH" : "en-PH";
  const longDate = (iso: string) => formatDate(iso, { day: "numeric", month: "long", year: "numeric" }, locale);
  const accreditations = settings.accreditations ?? [];
  const facts = settings.facts ?? [];

  return (
    <>
      {accreditations.length || facts.length ? (
        <Bento>
          {accreditations.length ? (
            <BentoItem span={{ lg: 12, md: 6 }} tone="navy" className="overflow-hidden md:!p-9">
              <span aria-hidden="true" className="dot-grid absolute -right-10 -top-10 -z-[1] h-56 w-56 opacity-40" />
              <div className="flex flex-wrap items-center gap-4">
                <IconTile name="shield" size="lg" tone="gold" />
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
                iconTone="gold"
                photo={meta?.photo}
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
