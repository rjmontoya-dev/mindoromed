import { aiEnabled } from "@/lib/agents";
import { can } from "@/lib/auth";
import { requireArea } from "@/lib/admin/server";
import { AgentsConsole } from "@/components/admin/AgentsConsole";

export default async function AgentsPage() {
  const user = await requireArea("agents");
  return <AgentsConsole live={aiEnabled()} canContent={can(user, "content")} canRooms={can(user, "rooms") || can(user, "ops")} />;
}
