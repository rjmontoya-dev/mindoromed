import type { CSSProperties } from "react";
import { Callout, MediaFrame, Steps, type StepItem } from "@/components/site/Blocks";
import { HmoPartners } from "@/components/site/HmoPartners";
import { Icon, IconTile } from "@/components/site/Icon";
import { type Photo } from "@/lib/media";
import type { HmoPartner, Phone } from "@/lib/types";
import { STEP_ICONS, firstSentence, langOf, type LocalGuide } from "./guideFil";
import { PackingChecklist, type PackGroup } from "./PackingChecklist";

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
export function AdmissionChapter({ g, fil, er, photo }: { g: LocalGuide; fil: boolean; er: Phone; photo: Photo }) {
  return (
    <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
      <div className="min-w-0 lg:col-span-7">
        <Steps items={stepItems(g, false)} variant="rail" />
      </div>
      <div className="min-w-0 lg:col-span-5">
        <div className="grid gap-5 lg:sticky lg:top-40">
          <MediaFrame
            photo={photo}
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

/** 3D icon for a packing item, by keywords in English or Filipino (files in /images/guide/packing). */
const PACK_ICONS: [RegExp, string][] = [
  [/valid id/i, "id"],
  [/hmo card/i, "hmo-card"],
  [/senior|pwd/i, "senior"],
  [/laborator/i, "lab"],
  [/x-?ray/i, "xray"],
  [/medicine|gamot/i, "medicine"],
  [/cloth|damit/i, "clothes"],
  [/slipper|tsinelas/i, "slippers"],
  [/toiletr/i, "toiletries"],
  [/charger/i, "charger"],
  [/jewel|alahas/i, "jewellery"],
  [/cash|pera/i, "cash"],
  [/valuable|mahahalaga/i, "valuables"],
];
const packIcon = (text: string, leave: boolean) =>
  `/images/guide/packing/${PACK_ICONS.find(([re]) => re.test(text))?.[1] ?? (leave ? "home" : "bring")}.webp`;

/** "Valid ID, HMO card, and senior citizen…" -> ["Valid ID", "HMO card", "Senior citizen…"]. */
function splitItems(text: string, fil: boolean): string[] {
  const joiner = fil ? /,\s*(?:at\s+)?|\s+at\s+/i : /,\s*(?:and\s+)?|\s+and\s+/i;
  return text
    .trim()
    .replace(/\.$/, "")
    .split(joiner)
    .map((x) => x.trim())
    .filter(Boolean)
    .map((x) => x.charAt(0).toUpperCase() + x.slice(1));
}

/** 02 What to bring: a tick-as-you-pack checklist (one row per item) and a "leave at home" panel. */
export function BringChapter({ g, fil }: { g: LocalGuide; fil: boolean }) {
  const toGroup = (s: LocalGuide["steps"][number], gi: number, leave: boolean): PackGroup => ({
    title: s.title.text,
    lang: langOf(s.title),
    items: splitItems(s.text.text, fil && !s.text.en).map((text, ii) => ({
      id: `${g.id}-${gi}-${ii}-${text.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 24)}`,
      text,
      icon: packIcon(text, leave),
      lang: langOf(s.text),
    })),
  });
  const leaveIdx = g.steps.findIndex((s) => /leave at home/i.test(s.en));
  const groups = g.steps.map((s, i) => (i === leaveIdx ? null : toGroup(s, i, false))).filter((x): x is PackGroup => x !== null);
  const leave = leaveIdx >= 0 ? toGroup(g.steps[leaveIdx], leaveIdx, true) : undefined;
  return <PackingChecklist groups={groups} leave={leave} fil={fil} />;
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
