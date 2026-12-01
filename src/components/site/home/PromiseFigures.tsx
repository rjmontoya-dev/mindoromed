import type { CSSProperties } from "react";
import { StatGrid, StatTile } from "@/components/site/Blocks";
import { IconTile } from "@/components/site/Icon";
import { SectionTitle } from "@/components/site/motion/SectionTitle";
import type { Dict } from "@/lib/i18n";

/**
 * 06 · Promise and figures (server). The hospital's tagline "Delivering Valued Care" now
 * closes every page in the footer band, so this section no longer repeats it as a giant
 * heading: it shows the verified figures as stat tiles (SlotNumber, server-rendered, never
 * "0") and the four promises as icon rows. A tile is skipped when its value is missing or 0.
 * Departments are not shown (sample data, pending client sign-off).
 */
export function PromiseFigures({
  fil,
  t,
  hours,
  beds,
  payers,
  accreditationCount,
}: {
  fil: boolean;
  t: Dict;
  hours?: number;
  beds?: number;
  payers: number;
  accreditationCount: number;
}) {
  const figures = [
    { key: "hours", icon: "clock", value: hours, label: fil ? "Oras na bukas, araw-araw" : "Hours open, every day" },
    { key: "beds", icon: "bed", value: beds, label: fil ? "Mga kama para sa pasyente" : "Patient beds" },
    { key: "payers", icon: "card", value: payers, label: fil ? "HMO at insurer, dagdag ang PhilHealth" : "HMOs and insurers, plus PhilHealth" },
    { key: "accreditations", icon: "shield", value: accreditationCount, label: fil ? "Akreditasyon ng PhilHealth" : "PhilHealth accreditations" },
  ].filter((f): f is { key: string; icon: string; value: number; label: string } => typeof f.value === "number" && f.value > 0);

  const trust = [
    { icon: "clock", text: t.trust.open },
    { icon: "shield", text: t.trust.hmo },
    { icon: "heart-pulse", text: t.trust.nurses },
    { icon: "pin", text: t.trust.location },
  ];

  return (
    <section aria-labelledby="home-promise" className="container-page section-pad">
      <SectionTitle
        id="home-promise"
        index="06"
        kicker={fil ? "Ang aming pangako" : "Our promise"}
        title={fil ? "Alagang maaasahan, sa mga numero" : "Care you can count on, in numbers"}
        accent={1}
        accentStyle="serif-mark"
        layout="split"
        lead={
          fil ? (
            <>
              Ang ibig sabihin ng <span lang="en">“Delivering Valued Care”</span>, sa mga numero at sa araw-araw.
            </>
          ) : (
            <>What “Delivering Valued Care” looks like, in figures and every day.</>
          )
        }
      />

      {figures.length > 0 ? (
        <>
          <h3 className="visually-hidden">{fil ? "Ang MMCC sa mga numero" : "MMCC in figures"}</h3>
          <StatGrid cols={figures.length >= 4 ? 4 : figures.length === 3 ? 3 : 2} className="mt-[clamp(2.5rem,4vw,4rem)]">
            {figures.map((f, i) => (
              <StatTile key={f.key} value={f.value} label={f.label} icon={f.icon} revealDelayMs={i * 100} />
            ))}
          </StatGrid>
        </>
      ) : null}

      <ul className="mt-6 grid gap-x-6 gap-y-5 border-t border-line pt-8 sm:grid-cols-2 lg:grid-cols-4">
        {trust.map(({ icon, text: [title, line] }, i) => (
          <li key={title} className="reveal flex items-start gap-3" style={{ "--reveal-delay": `${i * 60}ms` } as CSSProperties}>
            <IconTile name={icon} size="sm" />
            <div className="min-w-0 pt-0.5">
              <p className="font-bold leading-snug text-ink">{title}</p>
              <p className="mt-0.5 text-[0.9375rem] leading-snug text-muted">{line}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
