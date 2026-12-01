import { notFound } from "next/navigation";
import { AccountHub } from "@/components/admin/hospital/billing/AccountHub";
import { permsFor, requireAnyArea } from "@/components/admin/hospital/billing/perms";
import { sql } from "@/lib/sqlite";

export const dynamic = "force-dynamic";
export const metadata = { title: "Visit account" };

export default async function EncounterPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAnyArea();
  const { id } = await params;
  if (!sql().prepare("SELECT 1 AS ok FROM encounters WHERE id = ?").get(id)) notFound();
  return <AccountHub encounterId={id} perms={permsFor(user)} />;
}
