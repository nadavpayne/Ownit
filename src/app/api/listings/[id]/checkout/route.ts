import { resumeCheckout, type StartCheckoutResult } from "@/actions/checkout";
import { isSameOrigin } from "@/lib/sameOrigin";

/** Payment for a listing that is already saved, from /checkout/pay. A route for the same reason as listings/submit. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  if (!isSameOrigin(request)) return reply({ success: false, error: "הבקשה לא תקינה" }, 403);
  try {
    return reply(await resumeCheckout((await params).id, await request.formData()));
  } catch (error) {
    console.error("[resume-checkout] failed", error);
    return reply({ success: false, error: "לא הצלחנו לפתוח את התשלום. המודעה שמורה, אפשר לנסות שוב." }, 500);
  }
}

function reply(result: StartCheckoutResult, status = 200): Response {
  return Response.json(result, { status, headers: { "Cache-Control": "private, no-store" } });
}
