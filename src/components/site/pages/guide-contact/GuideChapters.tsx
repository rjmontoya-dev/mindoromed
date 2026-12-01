import type { CSSProperties } from "react";
import { Badge, Bento, BentoItem, Callout, MediaFrame, Steps, type StepItem } from "@/components/site/Blocks";
import { HmoPartners } from "@/components/site/HmoPartners";
import { Icon, IconTile } from "@/components/site/Icon";
import { PHOTOS } from "@/lib/media";
import type { HmoPartner, Phone } from "@/lib/types";
import { STEP_ICONS, firstSentence, langOf, type LocalGuide } from "./guideFil";

// Layouts for the patient-guide parts (site-spec 5.5). Each seeded section gets its own shape so
// the page is not five identical cards; any section an admin adds falls back to the step rail.

function stepItems(g: LocalGuide, withIcons: boolean): StepItem[] {
  const icons = STEP_ICONS[g.slug] ?? [];
  return g.steps.map((s, i) => ({
    title: s.title.text,
    body: <span lang={langOf(s.text)}>{s.text.text}</span>,
    icon: withIcons ? icons[i] : undefined,
  }));
}

/** 01 Admission: scroll-filled step rail + a photo with the "come straight to the ER" note beside it. */
export function AdmissionChapter({ g, fil, er }: { g: LocalGuide; fil: boolean; er: Phone }) {
  return (
    <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
      <div className="min-w-0 lg:col-span-7">
        <Steps items={stepItems(g, false)} variant="rail" />
      </div>
      <div className="min-w-0 lg:col-span-5">
        <div className="grid gap-5 lg:sticky lg:top-40">
          <MediaFrame
            photo={PHOTOS.inpatient}
            shape="squircle"
            // Often the largest image in the first phone viewport (LCP): load it eagerly.
            eager
            aspect="aspect-[16/10] lg:aspect-[5/4]"
            sizes="(min-width: 1248px) 28rem, (min-width: 1024px) 38vw, 100vw"
            decorative
            decor={["grid"]}
            parallax
          />
          <Callout
            tone="er"
            size="sm"
            className="lg:!flex-col lg:!items-start"
            title={fil ? "Emergency ba?" : "Coming in an emergency?"}
            action={
              <a href={`tel:${er.tel}`} className="btn btn-er">
                <Icon name="phone" size={18} />
                <span className="tabular-nums">{er.display}</span>
                <span className="sr-only"> {fil ? "(tumawag sa ER)" : "(call the ER)"}</span>
              </a>
            }
          >
            {fil ? "Dumiretso sa emergency room. Bukas ito nang 24 oras." : "Go straight to the emergency room. It is open 24 hours."}
          </Callout>
        </div>
      </div>
    </div>
  );
}

/** 02 What to bring: a checklist bento; "Leave at home" is the amber tile. */
export function BringChapter({ g, fil }: { g: LocalGuide; fil: boolean }) {
  const icons = STEP_ICONS[g.slug] ?? [];
  const spans = [7, 5, 5, 7] as const;
  return (
    <Bento as="ul">
      {g.steps.map((s, i) => {
        const leave = /leave at home/i.test(s.en);
        return (
          <BentoItem key={`${s.en}-${i}`} as="li" span={{ lg: spans[i % 4] }} tone={leave ? "amber" : "surface"} revealIndex={i} className="flex flex-col">
            <div className="flex items-start justify-between gap-4">
              <IconTile name={icons[i] ?? (leave ? "x" : "check")} size="lg" tone={leave ? "amber" : "teal"} />
              {leave ? (
                <Badge icon="x" tone="neutral">
                  {fil ? "Huwag dalhin" : "Don't bring"}
                </Badge>
              ) : (
                <Badge icon="check" tone="ok">
                  {fil ? "Dalhin" : "Bring"}
                </Badge>
              )}
            </div>
            <h3 lang={langOf(s.title)} className="title-card mt-6 text-ink">
              {s.title.text}
            </h3>
            <p lang={langOf(s.text)} className="mt-2 max-w-[48ch] text-base leading-relaxed text-muted">
              {s.text.text}
            </p>
          </BentoItem>
        );
      })}
    </Bento>
  );
}

/** 03 Billing: numbered cards in a row with a connector (rail on phones). */
export function BillingChapter({ g }: { g: LocalGuide }) {
  return <Steps items={stepItems(g, true)} variant="cards" />;
}

/** 04 HMO (navy chapter): step rail on navy + the accepted-payer wall on a solid panel (logos stay on white). */
export function HmoChapter({ g, fil, hmo, phone }: { g: LocalGuide; fil: boolean; hmo: HmoPartner[]; phone: Phone }) {
  return (
    <div className="grid gap-12 lg:gap-16">
      <Steps items={stepItems(g, true)} variant="cards" tone="navy" />
      {/* Solid panel inside the navy band: restore the normal (teal) focus ring, which the band turns white. */}
      <div className="reveal min-w-0 rounded-panel border border-line bg-surface p-5 text-ink shadow-float sm:p-7 md:p-9 [&_:focus-visible]:!outline-ring">
        <div className="flex items-center gap-3">
          <IconTile name="shield" size="md" />
          <h3 id="hmo-partners" className="title-card scroll-mt-28 text-ink lg:scroll-mt-40">
            {fil ? "Mga tinatanggap na HMO at PhilHealth" : "Accepted HMOs and PhilHealth"}
          </h3>
        </div>
        <div className="mt-6">
          <HmoPartners hmo={hmo} fil={fil} phone={phone} />
        </div>
      </div>
    </div>
  );
}

/** 05 Visiting hours: time cards; the first sentence (the hours) leads, the rule follows. */
export function VisitingChapter({ g }: { g: LocalGuide }) {
  const icons = STEP_ICONS[g.slug] ?? [];
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:gap-5">
      {g.steps.map((s, i) => {
        const [lead, rest] = firstSentence(s.text.text);
        return (
          <li
            key={`${s.en}-${i}`}
            className={`reveal pop flex min-w-0 flex-col gap-4 rounded-feature min-[26rem]:flex-row min-[26rem]:gap-5 border border-line p-6 bg-surface shadow-soft md:p-7`}
            style={{ "--reveal-delay": `${Math.min(i * 60, 300)}ms` } as CSSProperties}
          >
            <IconTile name={icons[i] ?? "clock"} size="lg" tone={i < 2 ? "solid" : "teal"} />
            <div className="min-w-0">
              <h3 lang={langOf(s.title)} className="title-sm text-ink">
                {s.title.text}
              </h3>
              <p lang={langOf(s.text)} className="mt-2 text-lg font-bold leading-snug text-ink [overflow-wrap:anywhere]">
                {lead}
              </p>
              {rest ? (
                <p lang={langOf(s.text)} className="mt-1.5 text-base leading-relaxed text-muted">
                  {rest}
                </p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** Fallback for a section added in the admin. */
export function DefaultChapter({ g }: { g: LocalGuide }) {
  return <Steps items={stepItems(g, false)} variant="rail" className="max-w-3xl" />;
}
