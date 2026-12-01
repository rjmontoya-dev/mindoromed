import { fail, readBody } from "@/lib/api";
import { can } from "@/lib/auth";
import { approveRun, draftDischargePacket } from "@/lib/agents";
import { addNote, cancelOrder, getChart, getOrder, giveMedicine, orderAdmit, orderDischarge, orderLab, recordVitals, savePacketDraft, signPacket, type PacketDraft } from "@/lib/hospital/clinical";
import { HospitalError } from "@/lib/hospital/actions";
import { run, staffFor } from "@/lib/hospital/api";
import { sql } from "@/lib/sqlite";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/** The clinical chart of one visit: vital signs, notes, medicines given, orders and results, discharge packet. */
export async function GET(_request: Request, { params }: Ctx) {
  const auth = await staffFor(["chart", "orders", "admissions", "billing"]);
  if ("response" in auth) return auth.response;
  const { id } = await params;
  if (!sql().prepare("SELECT 1 AS ok FROM encounters WHERE id = ?").get(id)) return fail("Visit not found.", 404);
  return run(() => ({ chart: getChart(id) }));
}

/** Which area each chart action needs. Medicines also need "charges", since giving one posts its charge. */
const AREA: Record<string, string[]> = {
  vitals: ["chart"],
  note: ["chart"],
  med: ["chart"],
  orderLab: ["orders"],
  orderAdmit: ["orders"],
  orderDischarge: ["orders"],
  cancelOrder: ["orders"],
  draftPacket: ["orders"],
  savePacket: ["orders"],
  signPacket: ["orders"],
};

export async function POST(request: Request, { params }: Ctx) {
  const { id } = await params;
  const b = (await readBody<Record<string, unknown>>(request)) ?? {};
  const action = String(b.action ?? "");
  if (!AREA[action]) return fail("Unknown action.");
  const auth = await staffFor(AREA[action]);
  if ("response" in auth) return auth.response;
  const user = auth.user;
  const actor = user.name;
  const s = (key: string) => (typeof b[key] === "string" ? (b[key] as string) : "");
  if (action === "med" && !can(user, "charges")) return fail("Your role cannot post charges, so it cannot record medicines given.", 403);
  if (!sql().prepare("SELECT 1 AS ok FROM encounters WHERE id = ?").get(id)) return fail("Visit not found.", 404);

  return run(async () => {
    switch (action) {
      case "vitals":
        return { vitals: recordVitals(id, b, actor) };
      case "note": {
        // Doctors write assessments and progress notes; everyone else on the chart writes nursing notes.
        const kind = can(user, "orders") ? (s("kind") === "progress" ? "progress" : "assessment") : "nursing";
        return { note: addNote(id, kind, s("text"), actor) };
      }
      case "med":
        return { med: giveMedicine(id, { itemId: s("itemId"), qty: Number(b.qty ?? 1), dose: s("dose"), route: s("route") }, actor) };
      case "orderLab":
        return { order: orderLab(id, { itemId: s("itemId"), priority: s("priority"), notes: s("notes") }, actor, user.doctorId ?? "") };
      case "orderAdmit":
        return { order: orderAdmit(id, { diagnosis: s("diagnosis"), doctorId: s("doctorId") || user.doctorId || "", roomType: s("roomType"), notes: s("notes") }, actor) };
      case "orderDischarge":
        return { order: orderDischarge(id, { condition: s("condition"), diagnosis: s("diagnosis"), notes: s("notes") }, actor, user.doctorId ?? "") };
      case "cancelOrder": {
        const o = getOrder(s("orderId"));
        if (!o || o.encounterId !== id) throw new HospitalError("Order not found.", 404);
        cancelOrder(o.id, s("reason"), actor);
        return { ok: true };
      }
      case "draftPacket":
        return { packet: await draftDischargePacket(id, s("lang") === "fil" ? "fil" : "en", actor) };
      case "savePacket": {
        const cur = getChart(id).packet;
        return { packet: savePacketDraft(id, { ...(cur ?? {}), ...((b.packet as Partial<PacketDraft>) ?? {}) }, cur?.engine ?? "rules", actor, cur?.runId ?? "") };
      }
      case "signPacket": {
        const packet = signPacket(id, (b.packet as Partial<PacketDraft>) ?? {}, actor, "rules");
        approveRun(packet.runId);
        return { packet };
      }
    }
  });
}
