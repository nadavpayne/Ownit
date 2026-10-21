import { formatNumber, PRICE_ON_REQUEST, type ListingPrice } from "@/lib/format";
import { REVENUE_RANGE_LABELS, type RevenueRangeValue } from "@/lib/financials";
import { absoluteUrl } from "@/lib/seo/site";
import { getListingPath, type ListingPathData } from "@/lib/seo/slugs";

// Titles, descriptions and URLs for sharing a listing: page metadata, the OG
// image and the share buttons all build from these.

type ListingSummary = {
  title: string;
  description: string;
  type: string;
  status: string;
  price: ListingPrice;
  category: { name: string };
  city: { name: string };
  financials?: { revenueRange: RevenueRangeValue | null } | null;
};

const DESCRIPTION_MAX = 155;

/** Canonical absolute listing URL (production host), never with UTM tags. */
export function listingUrl(listing: ListingPathData): string {
  return absoluteUrl(getListingPath(listing));
}

/** Listings that anyone may see, share and find in search engines (sold ones included). */
export function isPublicListing(status: string): boolean {
  return status === "PUBLISHED" || status === "SOLD";
}

const TYPE_PHRASE: Record<string, string> = {
  SALE: "למכירה",
  PARTNERSHIP: "לשותפות",
  FRANCHISE: "זכיינות",
  RENT: "להשכרה",
};

/** Cuts `text` to at most `max` characters at a word boundary, adding "…" when it was cut. */
export function truncateWords(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const atSpace = cut.lastIndexOf(" ");
  return `${(atSpace > max / 2 ? cut.slice(0, atSpace) : cut).trimEnd()}…`;
}

/** Seller-written text as one plain line: no markdown marks, emojis or line breaks. */
export function toPlainText(text: string): string {
  return text
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1") // [label](url) → label
    .replace(/[*_#>`~|]+/g, " ")
    .replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{FE0F}\u{200D}\u{20E3}]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** "{title} ב{city}" (no city when the title already names it), with "נמכר: " in front once sold. */
export function listingMetaTitle(b: ListingSummary): string {
  const title = b.title.trim();
  // "תל אביב-יפו" also counts as named when the title says just "תל אביב"
  const named = title.includes(b.city.name) || title.includes(b.city.name.split("-")[0]);
  const withCity = named ? title : `${title} ב${b.city.name}`;
  return `${b.status === "SOLD" ? "נמכר: " : ""}${withCity}`;
}

/**
 * "{category} למכירה ב{city} · מחיר: … · מחזור שנתי: …", then the start of the
 * seller's description, cut at a word boundary to ~155 characters in all.
 */
export function listingMetaDescription(b: ListingSummary): string {
  const facts = [
    `${b.category.name} ${TYPE_PHRASE[b.type] ?? "למכירה"} ב${b.city.name}`,
    b.price == null ? PRICE_ON_REQUEST : `מחיר: ${formatNumber(b.price.toString())} ₪`,
    b.financials?.revenueRange ? `מחזור שנתי: ${REVENUE_RANGE_LABELS[b.financials.revenueRange]}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const room = DESCRIPTION_MAX - facts.length - 2;
  const text = toPlainText(b.description);
  // Too little room left for a meaningful snippet: the facts line alone
  return text && room >= 30 ? `${facts}. ${truncateWords(text, room)}` : facts;
}
