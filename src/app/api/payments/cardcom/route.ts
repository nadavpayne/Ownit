import { revalidatePath } from "next/cache";
import { settleCardcomPayment } from "@/lib/payments/checkout";

/** Reads the LowProfileId from Cardcom's webhook, sent as JSON or as a form post. */
async function lowProfileIdOf(req: Request): Promise<string | null> {
  const text = await req.text();
  try {
    const json = JSON.parse(text) as Record<string, unknown>;
    const id = json.LowProfileId ?? json.lowprofileid ?? json.LowProfileCode;
    if (typeof id === "string") return id;
  } catch {
    // not JSON: a form post
  }
  const form = new URLSearchParams(text);
  return form.get("LowProfileId") ?? form.get("lowprofilecode") ?? form.get("LowProfileCode");
}

/**
 * Cardcom's webhook after a payment page is used. Only the LowProfileId is taken from the request:
 * settleCardcomPayment asks Cardcom what really happened before anything is marked paid.
 */
export async function POST(req: Request) {
  const id = await lowProfileIdOf(req);
  if (!id || !/^[\w-]{8,64}$/.test(id)) return new Response("missing LowProfileId", { status: 400 });
  try {
    const outcome = await settleCardcomPayment(id);
    if (outcome === "paid") revalidatePath("/businesses/[id]", "page");
    return Response.json({ ok: true, outcome });
  } catch (error) {
    // A 500 makes Cardcom retry later
    console.error("Cardcom webhook failed", id, error);
    return new Response("error", { status: 500 });
  }
}
