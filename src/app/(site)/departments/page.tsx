import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumb, Callout, CtaSlab, IconMosaic, PageHero, type JumpLink } from "@/components/site/Blocks";
import { Icon } from "@/components/site/Icon";
import { Magnetic } from "@/components/site/motion/Magnetic";
import { SlabPhone } from "@/components/site/pages/services/bits";
import { DepartmentChapter } from "@/components/site/pages/services/DepartmentChapter";
import { tr } from "@/components/site/pages/services/fil";
import { conditionsForDepartment } from "@/lib/conditions";
import { readDb } from "@/lib/db";
import { getLang, langMetadata } from "@/lib/lang";
import { DOCTOR_PHOTO_NOTE } from "@/lib/media";
import { clinicPhone, mainPhone } from "@/lib/phones";

export function generateMetadata(): Promise<Metadata> {
  return langMetadata({ title: "Departments" }, { title: "Mga departamento" });
}

export default async function DepartmentsPage() {
  const fil = (await getLang()) === "fil";
  const db = readDb();
  const er = mainPhone(db.settings.phones);
  const clinic = clinicPhone(db.settings.phones);

  // Emergency first, so the page's one navy chapter (with Call ER) is the first thing after the hero.
  const isEr = (id: string, slug: string) => id === "dep-er" || slug === "emergency";
  const depts = [...db.departments].sort((a, b) => Number(isEr(b.id, b.slug)) - Number(isEr(a.id, a.slug)));
  const hasEr = depts.length > 0 && isEr(depts[0].id, depts[0].slug);

  const anySample = depts.some((d) => d.sample) || db.doctors.some((d) => d.sample);
  const jump: JumpLink[] = depts.map((d) => ({ href: `#${d.slug}` as const, label: tr(d.name, fil), icon: d.icon }));

  // Tones: Emergency = navy; the rest alternate surface / cloud (no two identical tones touch).
  const tones = depts.map((d, i): "navy" | "surface" | "cloud" => {
    if (isEr(d.id, d.slug)) return "navy";
    const lightIndex = i - (hasEr ? 1 : 0);
    return lightIndex % 2 === 0 ? "surface" : "cloud";
  });

  return (
    <>
      <PageHero
        variant="photo"
        breadcrumb={<Breadcrumb fil={fil} items={[{ label: fil ? "Mga departamento" : "Departments" }]} />}
        kicker={fil ? "Mga departamento" : "Departments"}
        titleText={fil ? "Ang aming mga departamento, iisang pangako" : "Our departments, one promise of care"}
        accent={fil ? 2 : 3}
        lead={
          fil
            ? "Alamin kung ano ang saklaw ng bawat departamento, saan ito makikita at kailan ito bukas. Piliin ang departamento sa ibaba."
            : "See what each department covers, where to find it, and when it is open. Pick a department below to jump straight to it."
        }
        media={
          // Department tiles instead of a third building photo (About and Services use those).
          <IconMosaic
            className="intro-photo"
            items={depts.map((d, i) => ({
              icon: d.icon,
              label: tr(d.name, fil),
              tone: isEr(d.id, d.slug) ? ("er" as const) : i === 2 ? ("navy" as const) : i === 4 ? ("amber" as const) : ("glass" as const),
            }))}
          />
        }
        facts={[
          { icon: "siren", tone: "er", label: "Emergency", value: fil ? "Bukas 24 oras" : "Open 24 hours" },
          { icon: "pin", label: fil ? "Lokasyon" : "Location", value: "Masipit, Calapan City", href: "/contact" },
        ]}
        actions={
          <>
            <Magnetic>
              <Link href="/doctors" className="btn btn-primary group">
                {fil ? "Maghanap ng doktor" : "Find a doctor"} <Icon name="arrow" size={18} className="arrow-nudge" />
              </Link>
            </Magnetic>
            <Link href="/appointment" className="btn btn-ghost">
              <Icon name="calendar" size={18} /> {fil ? "Magpa-appointment" : "Request an appointment"}
            </Link>
          </>
        }
        jump={jump}
        jumpLabel={fil ? "Mga departamento sa pahinang ito" : "Departments on this page"}
        watermark="MMCC"
        fil={fil}
      >
        {anySample ? (
          <Callout tone="sample">
            {fil
              ? `Halimbawa lamang ang mga departamento, oras, lokasyon at doktor sa preview na ito. ${DOCTOR_PHOTO_NOTE.fil}`
              : `Departments, hours, locations and doctors on this page are samples for this preview. ${DOCTOR_PHOTO_NOTE.en}`}
          </Callout>
        ) : null}
      </PageHero>

      <div className={hasEr ? "" : "pt-6"}>
        {depts.map((d, i) => (
          <DepartmentChapter
            key={d.id}
            dept={d}
            index={i}
            fil={fil}
            doctors={db.doctors.filter((doc) => doc.departmentId === d.id)}
            conds={conditionsForDepartment(d.id)}
            er={er}
            tone={tones[i]}
          />
        ))}
      </div>

      <CtaSlab
        id="departments-cta"
        kicker={fil ? "Susunod na hakbang" : "Next step"}
        title={fil ? "Hanapin ang tamang doktor para sa inyo" : "Find the right doctor for you"}
        accent={2}
        lead={
          fil
            ? "Hanapin ayon sa departamento o espesyalidad, o magpadala ng request at tatawagan kayo ng aming staff para kumpirmahin."
            : "Search by department or specialty, or send a request and our staff will call you to confirm."
        }
        actions={
          <>
            <Link href="/doctors" className="btn btn-light group">
              {fil ? "Maghanap ng doktor" : "Find a doctor"} <Icon name="arrow" size={18} className="arrow-nudge" />
            </Link>
            <Link href="/appointment" className="btn btn-glass">
              {fil ? "Magpa-appointment" : "Request an appointment"}
            </Link>
          </>
        }
        aside={<SlabPhone phone={clinic} fil={fil} label={fil ? "Mas gustong tumawag? Klinika" : "Prefer to call? Clinic line"} hint={fil ? "Para sa appointment sa klinika" : "For clinic appointments"} />}
        watermark="MMCC"
        className="bg-cloud"
      />
    </>
  );
}
