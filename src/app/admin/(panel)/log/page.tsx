import { readDb } from "@/lib/db";
import { requireArea } from "@/lib/admin/server";
import { LogTable } from "@/components/admin/LogTable";
import { PageHeader } from "@/components/admin/ui";

export default async function LogPage() {
  await requireArea("log");
  const entries = readDb().log;
  return (
    <>
      <PageHeader eyebrow="System" title="Activity log" description="A record of who changed what: staff, agents, public forms and the system itself. The latest 400 entries are kept." />
      <LogTable entries={entries} />
    </>
  );
}
