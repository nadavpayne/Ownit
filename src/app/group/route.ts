import { groupLinkSource } from "@/lib/facebookGroup";
import { CONTACT } from "@/lib/seo/site";

/** /group?from=<place>: counts the click in the Worker logs ("[group-click]") and opens the Facebook group. */
export function GET(request: Request) {
  console.log("[group-click]", groupLinkSource(new URL(request.url).searchParams.get("from")));
  return new Response(null, {
    status: 302,
    // no-store: a cached redirect would skip the count
    headers: { Location: CONTACT.facebookGroupUrl, "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
  });
}
