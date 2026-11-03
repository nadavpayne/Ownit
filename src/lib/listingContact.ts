import { CONTACT } from "@/lib/seo/site";

/** A WhatsApp chat with Ownit's line, with a message that names the listing. */
export function ownitWhatsAppHref(listing: { title: string; listingNumber: number; url: string }): string {
  const text = `היי, אני מתעניין/ת בעסק "${listing.title}" (מודעה ${listing.listingNumber}) ב-Ownit: ${listing.url}`;
  return `https://wa.me/${CONTACT.whatsappNumber}?text=${encodeURIComponent(text)}`;
}

/** The anchor of the inquiry form on a listing page. */
export const INQUIRY_ANCHOR = "inquiry";
