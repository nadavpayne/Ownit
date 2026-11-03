import { PRICE_ON_REQUEST } from "@/lib/format";

export type ShareChannel = "whatsapp" | "copy_link" | "web_share";

/** The listing URL tagged with where it was shared from, so a resulting lead shows that source. */
export function sharedUrl(url: string, channel: ShareChannel): string {
  const u = new URL(url);
  u.searchParams.set("utm_source", channel);
  u.searchParams.set("utm_medium", "share");
  return u.toString();
}

/** "{title} | {city} | {price}": the line a shared listing opens with. `priceText` is the number without ₪. */
export function shareSummary(listing: { title: string; city: string; priceText: string | null }): string {
  // U+200F (RLM) keeps the number and ₪ in the right order inside the Hebrew line
  return `${listing.title} | ${listing.city} | ${listing.priceText == null ? PRICE_ON_REQUEST : `‏${listing.priceText} ₪`}`;
}

/** WhatsApp with the listing ready to send to anyone the visitor picks. */
export function whatsappShareHref(listing: { url: string; title: string; city: string; priceText: string | null }): string {
  return `https://wa.me/?text=${encodeURIComponent(`${shareSummary(listing)} – ראיתי את העסק הזה ב-Ownit: ${sharedUrl(listing.url, "whatsapp")}`)}`;
}

/** The anchor of the inquiry form on a listing page. */
export const INQUIRY_ANCHOR = "inquiry";
