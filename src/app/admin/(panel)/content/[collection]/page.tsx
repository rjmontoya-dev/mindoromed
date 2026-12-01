import { notFound } from "next/navigation";
import { getSchema } from "@/lib/admin/schemas";
import { requireArea } from "@/lib/admin/server";
import { CollectionEditor } from "@/components/admin/CollectionEditor";

export default async function CollectionPage({ params }: { params: Promise<{ collection: string }> }) {
  await requireArea("content");
  const { collection } = await params;
  if (!getSchema(collection)) notFound();
  return <CollectionEditor collection={collection} />;
}
