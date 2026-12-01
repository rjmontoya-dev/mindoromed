import { frontDeskReply, type ChatMessage } from "@/lib/agents";
import { fail, json, rateLimit, readBody } from "@/lib/api";

export async function POST(request: Request) {
  if (!rateLimit(request, "chat", 30, 60_000)) return fail("Too many messages. Please wait a minute or call us.", 429);
  const body = await readBody<{ messages?: unknown; lang?: unknown }>(request);
  if (!body || !Array.isArray(body.messages)) return fail("Missing messages.");

  const messages: ChatMessage[] = body.messages
    .filter((m): m is ChatMessage => !!m && typeof m === "object" && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .map((m) => ({ role: m.role, content: m.content.trim().slice(0, 800) }))
    .filter((m) => m.content.length > 0)
    .slice(-14);
  // The conversation must start with the visitor.
  while (messages.length && messages[0].role !== "user") messages.shift();
  if (!messages.length || messages[messages.length - 1].role !== "user") return fail("The last message must be from the visitor.");

  const lang = body.lang === "fil" ? "fil" : "en";
  try {
    return json(await frontDeskReply(messages, lang));
  } catch (err) {
    console.error("[chat]", err);
    return fail("The assistant is unavailable right now.", 500);
  }
}
