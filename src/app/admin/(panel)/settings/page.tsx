import { readDb } from "@/lib/db";
import { requireArea } from "@/lib/admin/server";
import { DemoTools } from "@/components/admin/DemoTools";
import { PageHeader } from "@/components/admin/ui";

export default async function SettingsPage() {
  await requireArea("settings");
  const db = readDb();
  const lists: { sample?: boolean }[][] = [db.departments, db.services, db.doctors, db.news, db.guide, db.jobs, db.applications, db.feedback, db.appointments, db.hmo, db.packages, db.stories, db.rooms];
  const all = lists.flat();
  const sample = all.filter((x) => x.sample).length;

  return (
    <>
      <PageHeader eyebrow="System" title="Demo tools" description="This build runs on sample data for the presentation. These two tools manage it. Administrators only." />
      <DemoTools counts={{ sample, real: all.length - sample }} />
    </>
  );
}
