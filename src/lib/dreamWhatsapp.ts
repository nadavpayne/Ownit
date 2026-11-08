import { formatPrice, whatsappUrl, type ListingPrice } from "@/lib/format";
import { siteUrl } from "@/lib/leadEmails";
import { getListingPath, type ListingPathData } from "@/lib/seo/slugs";

/** A wa.me chat to the buyer with the picked listings, or null when the number can't take WhatsApp. */
export function dreamMatchesWhatsapp({
  phone,
  buyerName,
  listings,
}: {
  phone: string;
  buyerName: string;
  listings: (ListingPathData & { title: string; price: ListingPrice })[];
}): string | null {
  const url = whatsappUrl(phone);
  if (!url || listings.length === 0) return null;
  const firstName = buyerName.trim().split(/\s+/)[0];
  const lines = [
    `שלום ${firstName}, כאן צוות Ownit.`,
    `מצאנו ${listings.length === 1 ? "עסק שמתאים" : "עסקים שמתאימים"} לעסק החלומות ששמרת אצלנו:`,
    "",
    ...listings.flatMap((l) => [`• ${l.title} – ${l.city.name} · ${formatPrice(l.price)}`, `${siteUrl()}${getListingPath(l)}`, ""]),
    "אפשר להשאיר פנייה ישירות מעמוד העסק, או לענות לי כאן ונחבר אתכם.",
  ];
  return `${url}?text=${encodeURIComponent(lines.join("\n"))}`;
}
