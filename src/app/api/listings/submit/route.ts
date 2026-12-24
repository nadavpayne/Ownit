import { startCheckout, type StartCheckoutResult } from "@/actions/checkout";
import { auth } from "@/lib/auth";

/**
 * Where the add-business wizard sends a new listing (lib/submitListing). A plain address and not the
 * startCheckout server action itself: every deploy changes the actions' ids, so a seller whose tab was
 * open from before a deploy got a 409 and lost the listing (24.12.2026).
 */
export async function POST(request: Request): Promise<Response> {
  if (!isSameOrigin(request)) return reply({ success: false, error: "הבקשה לא תקינה" }, 403);

  try {
    const session = await auth();
    // Google / Apple sign-ups that haven't accepted the terms: proxy.ts stops them on pages, not on /api
    if (session?.user?.needsConsent) return reply({ success: false, error: "יש להשלים את ההרשמה לפני פרסום מודעה" }, 403);
    return reply(await startCheckout(await request.formData()));
  } catch (error) {
    // startCheckout handles whatever fails after the listing is created, so here nothing was saved
    console.error("[submit-listing] failed", error);
    return reply({ success: false, error: "המודעה לא נשמרה בגלל תקלה אצלנו. הפרטים והתמונות עדיין כאן, אפשר לנסות שוב." }, 500);
  }
}

function reply(result: StartCheckoutResult, status = 200): Response {
  return Response.json(result, { status, headers: { "Cache-Control": "private, no-store" } });
}

/** Server actions check this by themselves; a route has to do it: only our own pages may submit. */
function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  return !!origin && URL.canParse(origin) && new URL(origin).host === request.headers.get("host");
}
