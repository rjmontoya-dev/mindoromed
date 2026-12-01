import { can } from "@/lib/auth";
import { requireArea } from "@/lib/admin/server";
import { PatientProfile } from "@/components/admin/hospital/front/PatientProfile";

const NEXT = ["er", "opd", "admit", "edit"] as const;

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function PatientPage({ params, searchParams }: Props) {
  const user = await requireArea("patients");
  const { id } = await params;
  const sp = await searchParams;
  const next = NEXT.find((n) => n === sp.next) ?? null;
  return <PatientProfile key={id} id={id} initialNext={next} can={{ register: can(user, "patients"), er: can(user, "er"), admit: can(user, "admissions") }} />;
}
