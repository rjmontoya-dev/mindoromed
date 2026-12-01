import Image from "next/image";
import { DoctorPortrait } from "@/components/site/Blocks";
import { Icon } from "@/components/site/Icon";
import { scheduleLines } from "@/lib/format";
import type { Dict } from "@/lib/i18n";
import { BUILDING, HMO_LOGO, PHOTOS } from "@/lib/media";
import type { Accreditation, Day, Doctor, HmoPartner } from "@/lib/types";

/**
 * The picture for one story chapter, in two variants:
 * - "stage": the sticky desktop stage (pinned layout only). It sits inside an aria-hidden
 *   container, so every image is decorative (alt "") and lazy (the stage is display:none
 *   below the pinned breakpoint, so phones never fetch these).
 * - "inline": the plate inside each chapter card on phones and tablets. Fills its parent
 *   (`.chapter-plate relative aspect-[4/3] overflow-hidden rounded-[22px]`).
 * Plates 02 and 04 are UI-style mock cards built only from verified data already shown in
 * the chapter text (today's doctors and hours; PhilHealth accreditations and their printed
 * validity), so their text is aria-hidden: the chapter article carries the real content.
 * Text never sits on a photo: labels live on solid cards.
 */

const STAGE_SIZES = "(min-width: 1024px) 50vw, 1px";
const INLINE_SIZES = "(min-width: 768px) 45vw, 100vw";

export type ChapterPlateProps = {
  n: 1 | 2 | 3 | 4;
  variant: "stage" | "inline";
  fil: boolean;
  t: Dict;
  onToday: Doctor[];
  today: Day;
  accreditations: Accreditation[];
  /** Fallback for plate 04 when no accreditation is current. */
  plateLogos: HmoPartner[];
};

export function ChapterPlate({ n, variant, fil, t, onToday, today, accreditations, plateLogos }: ChapterPlateProps) {
  const stage = variant === "stage";
  const wrap = `absolute inset-0 overflow-hidden ${stage ? "rounded-[28px]" : ""}`;
  const sizes = stage ? STAGE_SIZES : INLINE_SIZES;
  const loading = stage ? "lazy" : undefined;

  if (n === 1) {
    return (
      <div className={wrap}>
        <Image src={BUILDING.frontRamp.src} alt={stage ? "" : BUILDING.frontRamp.alt} fill sizes={sizes} loading={loading} className="object-cover" />
        <div className="absolute bottom-4 left-4 flex max-w-[calc(100%-2rem)] items-center gap-3 rounded-2xl bg-surface p-3 shadow-lift">
          <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl bg-er-soft text-er-text">
            <Icon name="siren" size={22} />
          </span>
          <span className="font-bold text-ink">
            {t.openNow} · 24/7
          </span>
        </div>
      </div>
    );
  }

  if (n === 2) {
    const docs = onToday.slice(0, 3);
    if (docs.length === 0) {
      return (
        <div className={wrap}>
          <Image src={BUILDING.facade.src} alt={stage ? "" : BUILDING.facade.alt} fill sizes={sizes} loading={loading} className="object-cover" />
        </div>
      );
    }
    if (stage) {
      // Faint outlined watermark, the portrait fan up top and an app-style "In clinic today" card below.
      return (
        <div className={`${wrap} flex flex-col bg-navy-soft p-6`}>
          <span aria-hidden="true" className="outline-num pointer-events-none absolute -right-4 top-2 text-[clamp(6rem,11vw,10rem)] leading-none opacity-60">
            MMCC
          </span>
          {/* The fan takes whatever height the card leaves; portraits size from that height. */}
          <div className="fan relative min-h-0 flex-1">
            {docs.map((d) => (
              <div key={d.id} className="aspect-[4/5] h-[84%]">
                <DoctorPortrait doctor={d} className="h-full rounded-3xl shadow-lift ring-4 ring-navy" sizes="12rem" />
              </div>
            ))}
          </div>
          <div aria-hidden="true" className="relative mt-4 rounded-3xl bg-surface p-4 shadow-lift">
            <p className="flex items-center gap-2 text-sm font-extrabold tracking-wide text-ink uppercase">
              <span className="inline-block size-2.5 rounded-full bg-ok" />
              {fil ? "May clinic ngayon" : "In clinic today"}
            </p>
            <ul className="mt-3 divide-y divide-line">
              {docs.map((d) => {
                const hours = scheduleLines(d.schedule.filter((x) => x.day === today))[0]?.hours;
                return (
                  <li key={d.id} className="flex items-center gap-3 py-2">
                    <DoctorPortrait doctor={d} shape="circle" size={40} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold text-ink">{d.name}</span>
                      <span className="block truncate text-sm text-muted">{fil && d.specialtyFil ? d.specialtyFil : d.specialty}</span>
                    </span>
                    {hours ? <span className="shrink-0 rounded-full bg-mist px-2.5 py-1 text-sm font-bold tabular-nums text-blue">{hours}</span> : null}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      );
    }
    return (
      <div className={`${wrap} flex h-full items-end justify-center bg-navy-soft p-4`}>
        {docs.map((d) => (
          <div key={d.id} className="-ml-8 aspect-[4/5] w-[38%] shrink-0 first:ml-0">
            <DoctorPortrait doctor={d} className="h-full rounded-2xl ring-4 ring-navy-soft" sizes="(min-width: 768px) 16vw, 38vw" />
          </div>
        ))}
      </div>
    );
  }

  if (n === 3) {
    // Stock photo, decorative here; the footer PHOTO_NOTE covers stock images.
    return (
      <div className={wrap}>
        <Image src={PHOTOS.laboratory.src} alt="" fill sizes={sizes} loading={loading} className="object-cover" />
      </div>
    );
  }

  // Plate 04: the current PhilHealth accreditations (the HMO logo wall is the very next section,
  // so the plate no longer repeats those logos).
  if (accreditations.length > 0) {
    const { w, h } = HMO_LOGO["/images/hmo/philhealth.svg"];
    if (!stage) {
      // Small card: PhilHealth logo and one shield per current accreditation, no text to overflow.
      return (
        <div aria-hidden="true" className={`${wrap} grid place-items-center bg-navy-soft p-4`}>
          <div className="grid justify-items-center gap-4 rounded-3xl bg-white px-6 py-5 shadow-lift">
            <Image src="/images/hmo/philhealth.svg" alt="" width={w} height={h} sizes="10rem" className="h-10 w-auto sm:h-12" />
            <span className="flex gap-2">
              {accreditations.slice(0, 3).map((a) => (
                <span key={a.id} className="grid size-10 place-items-center rounded-xl bg-[#e8f6fb] text-[#05405c]">
                  <Icon name="shield" size={20} />
                </span>
              ))}
            </span>
          </div>
        </div>
      );
    }
    const dateFmt = new Intl.DateTimeFormat(fil ? "fil-PH" : "en-PH", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Manila" });
    return (
      <div aria-hidden="true" className={`${wrap} flex flex-col justify-center gap-3 bg-navy-soft p-8`}>
        <div className="grid h-20 place-items-center self-start rounded-2xl bg-white px-5">
          <Image src="/images/hmo/philhealth.svg" alt="" width={w} height={h} sizes="10rem" loading={loading} className="h-11 w-auto" />
        </div>
        <ul className="relative grid gap-3">
          {accreditations.slice(0, 3).map((a, i) => (
            <li
              key={a.id}
              className="flex items-center gap-3 rounded-2xl bg-surface p-4 shadow-lift"
              // A small step to the right per card: a stacked-badge look, static.
              style={{ marginLeft: `${i * 1.25}rem` }}
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-mist text-blue">
                <Icon name="shield" size={22} />
              </span>
              <span className="min-w-0">
                <span className="block font-bold leading-snug text-ink">{fil ? a.name.fil : a.name.en}</span>
                {a.validUntil ? (
                  <span className="block text-sm text-muted">
                    {fil ? "May bisa hanggang" : "Valid until"} {dateFmt.format(new Date(`${a.validUntil}T00:00:00+08:00`))}
                  </span>
                ) : null}
              </span>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const logos = plateLogos.filter((h) => h.logo).slice(0, 4);
  return (
    <div className={`${wrap} grid grid-cols-2 content-center gap-3 bg-navy-soft p-4 sm:gap-4 sm:p-6`}>
      {logos.map((h) => {
        const { w, h: hgt } = (h.logo && HMO_LOGO[h.logo]) || { w: 240, h: 96 };
        return (
          <div key={h.id} className="grid h-20 place-items-center rounded-2xl bg-white p-3 sm:h-24">
            <Image
              src={h.logo as string}
              alt=""
              width={w}
              height={hgt}
              sizes="10rem"
              loading={loading}
              className="h-auto max-h-12 w-auto max-w-full object-contain"
              style={h.logoMaxWidth ? { maxWidth: `min(100%, ${h.logoMaxWidth}px)` } : undefined}
            />
          </div>
        );
      })}
      {logos.length === 0 ? (
        <span aria-hidden="true" className="col-span-2 grid place-items-center text-aqua">
          <Icon name="card" size={48} />
        </span>
      ) : null}
    </div>
  );
}
