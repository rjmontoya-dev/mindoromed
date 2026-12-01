import type { Metadata } from "next";
import { Accent, PageHero } from "@/components/site/Blocks";
import { DoctorDirectory } from "@/components/site/DoctorDirectory";
import { readDb } from "@/lib/db";
import { getLang } from "@/lib/lang";

export const metadata: Metadata = { title: "Find a doctor" };

export default async function DoctorsPage(props: PageProps<"/doctors">) {
  const fil = (await getLang()) === "fil";
  const sp = await props.searchParams;
  const db = readDb();
  const initial = typeof sp.d === "string" ? sp.d : undefined;

  return (
    <>
      <PageHero
        kicker={fil ? "Mga doktor" : "Doctors"}
        title={fil ? <>Hanapin ang <Accent>tamang doktor</Accent></> : <>Find the <Accent>right doctor</Accent></>}
        lead={fil ? "Hanapin ayon sa pangalan o espesyalidad, at tingnan ang araw at oras ng clinic." : "Search by name or specialty, and see clinic days, hours and room."}
      />
      <DoctorDirectory
        doctors={db.doctors}
        departments={db.departments.map((d) => ({ id: d.id, name: d.name }))}
        initialId={initial}
        lang={fil ? "fil" : "en"}
        phone={db.settings.phones[1] ?? db.settings.phones[0]}
      />
    </>
  );
}
