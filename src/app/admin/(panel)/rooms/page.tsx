import { requireArea } from "@/lib/admin/server";
import { RoomBoard } from "@/components/admin/RoomBoard";

export default async function RoomsPage() {
  const user = await requireArea("rooms");
  return <RoomBoard userName={user.name} />;
}
