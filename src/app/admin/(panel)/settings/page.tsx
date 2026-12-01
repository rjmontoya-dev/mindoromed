import { readDb } from "@/lib/db";
import { sql } from "@/lib/sqlite";
import { requireArea } from "@/lib/admin/server";
import { DemoTools } from "@/components/admin/DemoTools";
import { PageHeader } from "@/components/admin/ui";

export default async function SettingsPage() {
  await requireArea("settings");
  const db = readDb();
  const lists: { sample?: boolean }[][] = [db.departments, db.services, db.doctors, db.news, db.guide, db.jobs, db.applications, db.feedback, db.appointments, db.hmo, db.packages, db.stories, db.rooms];
  const all = lists.flat();
  const n = (q: string) => (sql().prepare(q).get() as { n: number }).n;
  const hospitalSample = n("SELECT count(*) AS n FROM patients WHERE sample = 1") + n("SELECT count(*) AS n FROM encounters WHERE sample = 1");
  const hospitalReal = n("SELECT count(*) AS n FROM patients WHERE sample = 0") + n("SELECT count(*) AS n FROM encounters WHERE sample = 0");
  const sample = all.filter((x) => x.sample).length + hospitalSample;
  const real = all.length - all.filter((x) => x.sample).length + hospitalReal;

  return (
    <>
      <PageHeader eyebrow="System" title="Demo tools" description="This build runs on sample data for the presentation. These two tools manage it. Administrators only." />
      <DemoTools counts={{ sample, real }} />
    </>
  );
}
