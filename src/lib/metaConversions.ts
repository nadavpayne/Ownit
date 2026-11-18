// Server code only. Meta's Conversions API: the one event the browser can't see, a listing's package
// being paid (the payment happens off the site, and the admin marks it paid). Sent only when
// META_CAPI_TOKEN and the pixel ID are set, and only for a seller whose browser ids were saved with
// the order, which happens only when they had accepted cookies (lib/metaPixel's metaBrowserIds).
// Nothing personal is sent: no name, email or phone, hashed or not.

import { SITE_URL } from "@/lib/seo/site";

const GRAPH_VERSION = "v21.0";

// Meta's formats: "fb.1.<time>.<random>" for _fbp, "fb.1.<time>.<fbclid>" for _fbc
const FBP = /^fb\.\d\.\d+\.\d+$/;
const FBC = /^fb\.\d\.\d+\.[\w-]+$/;

/** The _fbp / _fbc values a form sent, if they look real; anything else is dropped. */
export function metaIdsFromForm(formData: FormData): { metaFbp: string | null; metaFbc: string | null } {
  const fbp = String(formData.get("meta_fbp") ?? "").slice(0, 100);
  const fbc = String(formData.get("meta_fbc") ?? "").slice(0, 500);
  return { metaFbp: FBP.test(fbp) ? fbp : null, metaFbc: FBC.test(fbc) ? fbc : null };
}

type PaidListing = { id: string; planAmount: number | null; metaFbp: string | null; metaFbc: string | null };

/** Sends Purchase for a paid listing. Never throws: a failure is logged and the payment still counts. */
export async function sendPurchaseToMeta(listing: PaidListing, paidAt: Date): Promise<void> {
  const pixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID;
  const token = process.env.META_CAPI_TOKEN;
  if (!pixelId || !token || !listing.metaFbp) return;

  const event = {
    event_name: "Purchase",
    event_time: Math.floor(paidAt.getTime() / 1000),
    // One Purchase per listing, even if the admin marks it paid twice
    event_id: `purchase-${listing.id}`,
    action_source: "website",
    event_source_url: `${SITE_URL}/add-business`,
    user_data: { fbp: listing.metaFbp, ...(listing.metaFbc ? { fbc: listing.metaFbc } : {}) },
    custom_data: {
      currency: "ILS",
      value: listing.planAmount ?? 0,
      content_ids: [listing.id],
      content_type: "product",
    },
  };

  try {
    const response = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${pixelId}/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: [event], access_token: token }),
    });
    if (!response.ok) console.error("Meta Conversions API refused Purchase for listing", listing.id, response.status, await response.text());
  } catch (error) {
    console.error("Could not send Purchase to Meta for listing", listing.id, error);
  }
}
