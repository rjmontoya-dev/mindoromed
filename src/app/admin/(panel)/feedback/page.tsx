import { aiEnabled } from "@/lib/agents";
import { requireArea } from "@/lib/admin/server";
import { FeedbackInbox } from "@/components/admin/FeedbackInbox";

export default async function FeedbackPage() {
  await requireArea("feedback");
  return <FeedbackInbox engineLabel={aiEnabled() ? "running on Claude" : "running on built-in rules"} />;
}
